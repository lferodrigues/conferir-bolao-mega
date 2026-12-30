// Regras da conferência. Puro cálculo, coberto por testes.

export const DIAS = 90;
export const PRAZO = DIAS * 24 * 60 * 60 * 1000;

export const dd = (n) => String(n).padStart(2, '0');
export const paraTexto = (dezenas) => dezenas.map(dd).join('-');
export const deTexto = (t) => String(t).split('-').map(Number);

export const jogoValido = (d) => Array.isArray(d) && d.length >= 6 && d.length <= 20 && new Set(d).size === d.length && d.every((n) => Number.isInteger(n) && n >= 1 && n <= 60);

export const FAIXAS = {
  6: { nome: 'Sena completa', curto: 'Sena', plural: 'senas' },
  5: { nome: 'Quina', curto: 'Quina', plural: 'quinas' },
  4: { nome: 'Quadra', curto: 'Quadra', plural: 'quadras' },
};

const comb = (n, k) => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
};

/** Quantas quadras, quinas e senas um jogo de n dezenas ganha com h acertos. */
export function premiosDoJogo(n, h) {
  return { f6: comb(h, 6), f5: comb(h, 5) * comb(n - h, 1), f4: comb(h, 4) * comb(n - h, 2) };
}

export function conferirJogo(dezenas, sorteadas) {
  const s = new Set(sorteadas);
  const certas = dezenas.filter((n) => s.has(n));
  return { certas, acertos: certas.length, faixa: FAIXAS[certas.length] || null };
}

/** Confere todos os jogos e soma os prêmios por aposta, se os valores forem conhecidos. */
export function conferirTudo(jogos, sorteadas, valores) {
  const lista = jogos.map((j) => ({ ...j, ...conferirJogo(j.dezenas, sorteadas) }));
  const conta = { 4: 0, 5: 0, 6: 0 };
  let valor = 0;
  for (const j of lista) {
    if (!j.faixa) continue;
    conta[j.acertos]++;
    const q = premiosDoJogo(j.dezenas.length, j.acertos);
    if (valores) for (const f of ['f4', 'f5', 'f6']) valor += q[f] * (valores[f] || 0);
  }
  return { lista, conta, premiados: conta[4] + conta[5] + conta[6], valor: valores ? valor : null, maior: Math.max(0, ...lista.map((j) => j.acertos)) };
}
