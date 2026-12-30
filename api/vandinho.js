// POST /api/vandinho  { mensagens: [{ role: 'user' | 'assistant', content }], tela }
// Conversa aberta em todas as telas, com ou sem login, por isso com limites contra abuso.
import { consultar } from '../src/comum/resultado.js';
import { dd } from '../src/comum/conferencia.js';
import { TELAS } from '../src/comum/ajuda.js';
import { entender, loteria, semAcento } from '../src/comum/loterias.js';
import { instrucoes, limparTexto, responderLocal } from '../src/comum/vandinho.js';

const JANELA = 5 * 60 * 1000;
const MAXIMO = 15; // perguntas por endereço em cada janela, por instância
const visitas = new Map();
function passouDoLimite(ip, agora = Date.now()) {
  if (visitas.size > 5000) visitas.clear();
  const v = (visitas.get(ip) || []).filter((t) => agora - t < JANELA);
  v.push(agora);
  visitas.set(ip, v);
  return v.length > MAXIMO;
}

function doProprioSite(req) {
  try { return new URL(req.headers.origin).host === (req.headers['x-forwarded-host'] || req.headers.host); } catch { return false; }
}

/** Só busca o sorteio quando a pergunta é sobre resultado. */
async function ultimoSorteio(pergunta) {
  if (!/resultado|ultim|saiu|sairam|sorteado|acumul|proximo|virada/.test(semAcento(pergunta))) return null;
  const l = entender(pergunta).achadas[0] || loteria('mega');
  for (const fonte of ['caixa', 'espelho']) {
    try {
      const r = await consultar(fonte, l.id, null, 3000);
      return `Último resultado da ${l.nome} que você conhece: concurso ${r.concurso}, de ${r.data}: ${r.dezenas.map(dd).join(', ')}${r.dezenas2 ? `; segundo sorteio: ${r.dezenas2.map(dd).join(', ')}` : ''}${r.extra ? `; ${r.extra}` : ''}.${r.proximo.data ? ` O próximo é o ${r.proximo.concurso}, em ${r.proximo.data}.` : ''}`;
    } catch { /* tenta a reserva */ }
  }
  return null;
}

async function perguntar(modelo, mensagens) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(14000),
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelo, messages: mensagens, temperature: 0.3, max_completion_tokens: 1200,
      ...(modelo.includes('gpt-oss') ? { reasoning_effort: 'low', include_reasoning: false } : {}),
    }),
  });
  if (!r.ok) throw new Error(`groq ${r.status} ${(await r.text()).slice(0, 200)}`);
  const texto = limparTexto((await r.json()).choices?.[0]?.message?.content ?? '');
  if (!texto) throw new Error('resposta vazia');
  return texto;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não aceito.' });
  if (!doProprioSite(req)) return res.status(403).json({ erro: 'Origem não aceita.' });

  const lista = req.body?.mensagens;
  const valida = Array.isArray(lista) && lista.length && lista.length <= 40
    && lista.every((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string');
  if (!valida || lista.at(-1).role !== 'user') return res.status(400).json({ erro: 'Conversa inválida.' });
  const pergunta = lista.at(-1).content.trim();
  if (!pergunta || pergunta.length > 400) return res.status(400).json({ erro: 'Escreva uma pergunta de até 400 letras.' });

  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'sem-ip';
  if (passouDoLimite(ip)) return res.status(429).json({ erro: 'Muitas perguntas seguidas. Espere uns minutos e volte.' });

  const tela = Object.hasOwn(TELAS, req.body.tela) ? req.body.tela : 'inicio';
  const recentes = lista.slice(-7).map((m) => ({ role: m.role, content: m.content.slice(0, m.role === 'user' ? 400 : 900) }));
  const anterior = lista.filter((m) => m.role === 'user').slice(-4, -1).map((m) => m.content).join(' ');

  if (process.env.GROQ_API_KEY) {
    const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const mensagens = [{ role: 'system', content: instrucoes(recentes, { hoje, tela, resultado: await ultimoSorteio(pergunta) }) }, ...recentes];
    for (const modelo of [process.env.GROQ_MODELO_VANDINHO || 'openai/gpt-oss-120b', 'openai/gpt-oss-20b']) {
      try { return res.status(200).json({ texto: await perguntar(modelo, mensagens), origem: 'ia' }); } catch (e) { console.error('vandinho', modelo, e.message); }
    }
  }
  return res.status(200).json({ texto: responderLocal(pergunta, anterior, tela), origem: 'calculo' });
}
