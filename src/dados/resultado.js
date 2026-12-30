// Busca o resultado oficial. Primeiro direto na CAIXA, pelo navegador;
// depois pelo nosso servidor, que tem uma fonte reserva.
import { consultar, daCaixa, URL_CAIXA } from '../comum/resultado.js';

export async function buscarResultado(concurso) {
  try {
    return await consultar(URL_CAIXA, daCaixa, concurso, 6000);
  } catch { /* segue para a reserva */ }
  let r;
  try {
    r = await fetch(`/api/resultado?concurso=${concurso}`, { signal: AbortSignal.timeout(15000) });
  } catch {
    throw new Error(navigator.onLine ? 'A busca demorou demais. Tente de novo ou digite as dezenas.' : 'Você está sem internet. Digite as dezenas para conferir.');
  }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error(j?.erro || 'Não consegui buscar o resultado agora. Tente de novo ou digite as dezenas.');
  return j;
}
