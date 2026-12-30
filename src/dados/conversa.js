// Conversa com o Vandinho. Fica só na memória: some ao recarregar ou ao sair da conta.
import { useSyncExternalStore } from 'react';
import { assuntoDoSite, responderLocal } from '../comum/vandinho.js';

let foto = { falas: [], pensando: false };
let vez = 0; // sair da conta no meio de uma pergunta descarta a resposta atrasada
const ouvintes = new Set();
const mudar = (novo) => { foto = { ...foto, ...novo }; ouvintes.forEach((f) => f()); };
export const useConversa = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => foto);

export function limparConversa() { vez++; mudar({ falas: [], pensando: false }); }

export async function perguntar(pergunta, tela) {
  const q = pergunta.trim();
  if (!q || foto.pensando) return;
  const minha = vez;
  const conversa = [...foto.falas.filter((f) => !f.falha), { role: 'user', content: q }];
  mudar({ falas: [...foto.falas, { role: 'user', content: q }], pensando: true });
  let nova;
  try {
    const r = await fetch('/api/vandinho', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ tela, mensagens: conversa.slice(-9).map(({ role, content }) => ({ role, content })) }),
    });
    const j = await r.json();
    if (r.status === 429 || r.status === 400) nova = { role: 'assistant', content: j.erro, falha: true };
    else if (!r.ok || !j.texto) throw new Error(j.erro);
    else nova = { role: 'assistant', content: j.texto };
  } catch {
    // Sem servidor ou sem internet: responde com o que está no próprio site.
    nova = { role: 'assistant', content: responderLocal(q, conversa.filter((f) => f.role === 'user').slice(-4, -1).map((f) => f.content).join(' '), tela) };
  }
  if (minha !== vez) return;
  // O atalho vem do nosso texto de ajuda, nunca da IA.
  const ir = !nova.falha && assuntoDoSite(q, tela)?.ir;
  mudar({ falas: [...foto.falas, ir ? { ...nova, ir } : nova], pensando: false });
}
