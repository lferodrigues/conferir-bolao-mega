// Leitura com IA (Groq), opcional. Só envia a imagem quando a pessoa pede.
import { token } from './firebase.js';

let ligada;
export function iaLigada() {
  ligada ??= fetch('/api/ler-com-ia').then((r) => r.json()).then((j) => j.ligada === true).catch(() => false);
  return ligada;
}

export async function lerComIa(imagem) {
  const r = await fetch('/api/ler-com-ia', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` },
    body: JSON.stringify({ imagem }),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error(j?.erro || 'A IA não respondeu. Tente de novo.');
  return j;
}
