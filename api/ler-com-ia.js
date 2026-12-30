// POST /api/ler-com-ia  { imagem: "data:image/jpeg;base64,..." }
// Reforço opcional: lê fotos difíceis e nomes escritos à mão no volante.
// A chave do Groq fica só no servidor e a rota exige login.
import { createRemoteJWKSet, jwtVerify } from 'jose';

const PROJETO = process.env.FIREBASE_PROJECT_ID || 'confere-mega-sena';
const CHAVES = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));

const PEDIDO = `A imagem mostra um comprovante de aposta da Mega-Sena e, às vezes, o volante de papel ao lado.
Leia SOMENTE os jogos impressos no comprovante (linhas A, B, C...). Se não houver comprovante, leia as marcações de caneta no volante.
O zero do comprovante é cortado por um traço. Cada jogo tem de 6 a 20 dezenas diferentes, de 1 a 60, em ordem crescente.
Se houver um nome escrito à mão na borda do volante, informe em "nome". Se não houver, use null.
Não invente: se uma dezena estiver ilegível, deixe o jogo de fora.
Responda só com JSON: {"concurso": 3100, "nome": "MARIA", "jogos": [[1,2,3,4,5,6]]}`;

async function perguntar(imagem, extra) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.GROQ_MODELO || 'qwen/qwen3.8-27b',
      temperature: 0,
      max_completion_tokens: 2048,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: [{ type: 'text', text: PEDIDO }, { type: 'image_url', image_url: { url: imagem } }] }],
      ...extra,
    }),
  });
  return r;
}

export function limparResposta(texto) {
  const semPensar = String(texto).replace(/<think>[\s\S]*?<\/think>/g, '');
  const j = JSON.parse(semPensar.slice(semPensar.indexOf('{'), semPensar.lastIndexOf('}') + 1));
  const jogos = (Array.isArray(j.jogos) ? j.jogos : [])
    .map((d) => (Array.isArray(d) ? [...new Set(d.map(Number))].sort((a, b) => a - b) : []))
    .filter((d) => d.length >= 6 && d.length <= 20 && d.every((n) => Number.isInteger(n) && n >= 1 && n <= 60))
    .slice(0, 30);
  const nome = typeof j.nome === 'string' ? j.nome.trim().slice(0, 60) : '';
  const concurso = Number.isInteger(Number(j.concurso)) && Number(j.concurso) >= 2500 && Number(j.concurso) <= 5999 ? Number(j.concurso) : null;
  return { jogos, nome, concurso };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ ligada: Boolean(process.env.GROQ_API_KEY) });
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não aceito.' });
  if (!process.env.GROQ_API_KEY) return res.status(503).json({ erro: 'A leitura com IA não está ligada neste site.' });

  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    await jwtVerify(token, CHAVES, { issuer: `https://securetoken.google.com/${PROJETO}`, audience: PROJETO });
  } catch {
    return res.status(401).json({ erro: 'Entre na sua conta para usar a leitura com IA.' });
  }

  const imagem = req.body?.imagem;
  if (typeof imagem !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(imagem) || imagem.length > 4_000_000) {
    return res.status(400).json({ erro: 'Imagem inválida ou grande demais.' });
  }

  try {
    let r = await perguntar(imagem, { reasoning_effort: 'none' });
    if (r.status === 400) r = await perguntar(imagem, {}); // modelo sem esse ajuste
    if (r.status === 429) return res.status(429).json({ erro: 'Limite da IA atingido. Espere um minuto e tente de novo.' });
    if (!r.ok) {
      console.error('groq', r.status, (await r.text()).slice(0, 300));
      return res.status(502).json({ erro: 'A IA não respondeu. Tente de novo ou digite as dezenas.' });
    }
    const j = await r.json();
    return res.status(200).json(limparResposta(j.choices?.[0]?.message?.content ?? ''));
  } catch (e) {
    console.error('ia', e.message);
    return res.status(502).json({ erro: 'A IA não conseguiu ler esta imagem. Digite as dezenas.' });
  }
}
