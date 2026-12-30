// Regras da conferência de todas as loterias. Puro cálculo, coberto por testes.
//
// Um jogo é { dezenas, extra }:
//   numeros   dezenas = [5, 14, 22, ...]            extra = trevos "1-6", mês "Março" ou time
//   colunas   dezenas = ['8', '70', ...] (7)        Super Sete, um ou mais dígitos por coluna
//   palpites  dezenas = ['1', 'X', '12', ...] (14)  Loteca
//   bilhete   dezenas = ['033701']                  Loteria Federal
import { comb, loteria, semAcento } from './loterias.js';

export const DIAS = 90;
export const PRAZO = DIAS * 24 * 60 * 60 * 1000;

export const dd = (n) => (typeof n === 'number' ? String(n).padStart(2, '0') : n);
export const paraTexto = (dezenas) => dezenas.map(dd).join('-');
export const deTexto = (t, lot = 'mega') => String(t).split('-').map((x) => (loteria(lot).tipo === 'numeros' ? Number(x) : x));
export const trevos = (extra) => (String(extra || '').match(/[1-6]/g) || []).map(Number);

/** Menor e maior número que se pode marcar. */
export const limites = (l) => (l.zero ? [0, l.N - 1] : [1, l.N]);
const semRepetir = (d) => new Set(d).size === d.length;

export function dezenasValidas(d, lot = 'mega') {
  const l = loteria(lot);
  if (!Array.isArray(d)) return false;
  if (l.tipo === 'numeros') {
    const [a, b] = limites(l);
    return d.length >= l.min && d.length <= l.max && semRepetir(d) && d.every((n) => Number.isInteger(n) && n >= a && n <= b);
  }
  if (l.tipo === 'colunas') return d.length === 7 && d.every((c) => /^\d{1,3}$/.test(c) && semRepetir([...c]));
  if (l.tipo === 'palpites') return d.length === 14 && d.every((c) => /^(1|X|2|1X|12|X2|1X2)$/.test(c));
  return d.length === 1 && /^\d{5,6}$/.test(d[0]);
}

export const jogoValido = (j, lot = 'mega') => dezenasValidas(j.dezenas, lot);

/** O que falta para conferir tudo: trevos, mês ou time. O jogo pode ser salvo sem isso. */
export function faltaExtra(j, lot) {
  const { campo } = loteria(lot);
  if (campo === 'trevos') return trevos(j.extra).length < 2;
  return Boolean(campo) && !j.extra;
}

/** Quanto custa um jogo, em reais. */
export function precoDoJogo(j, lot = 'mega') {
  const l = loteria(lot), d = j.dezenas;
  if (l.id === 'milionaria') return comb(d.length, 6) * comb(Math.max(2, trevos(j.extra).length), 2) * l.preco;
  if (l.tipo === 'numeros') return comb(d.length, l.min) * l.preco;
  if (l.tipo === 'colunas') return d.reduce((p, c) => p * c.length, 1) * l.preco;
  if (l.tipo === 'palpites') return Math.max(l.preco, d.reduce((p, c) => p * c.length, 1) * 2);
  return l.preco;
}

// --- faixas de prêmio ----------------------------------------------------------
// f = "p1", "p2"...: a ordem em que a CAIXA publica o rateio de cada loteria.

const NOMES = {
  mega: { 6: ['sena', 'senas', 'Sena completa'], 5: ['quina', 'quinas', 'Quina'], 4: ['quadra', 'quadras', 'Quadra'] },
  quina: { 5: ['quina', 'quinas', 'Quina'], 4: ['quadra', 'quadras', 'Quadra'], 3: ['terno', 'ternos', 'Terno'], 2: ['duque', 'duques', 'Duque'] },
  dupla: { 6: ['sena', 'senas', 'Sena'], 5: ['quina', 'quinas', 'Quina'], 4: ['quadra', 'quadras', 'Quadra'], 3: ['terno', 'ternos', 'Terno'] },
};
const nomear = (lot, h) => {
  const n = NOMES[lot]?.[h];
  if (n) return { nome: n[2], um: `1 ${n[0]}`, varios: (q) => `${q} ${n[1]}` };
  return { nome: `${h} acertos`, um: `1 jogo com ${h} acertos`, varios: (q) => `${q} jogos com ${h} acertos` };
};
const simples = (nome, plural = nome) => ({ nome, um: `1 ${nome.toLowerCase()}`, varios: (q) => `${q} ${plural.toLowerCase()}` });

const MILIONARIA = [[6, [2]], [6, [1, 0]], [5, [2]], [5, [1, 0]], [4, [2]], [4, [1, 0]], [3, [2]], [3, [1]], [2, [2]], [2, [1]]];
const textoTrevos = (t) => (t[0] === 2 ? ' + 2 trevos' : t.length === 1 ? ' + 1 trevo' : '');

/** Em jogos por coluna: quantas apostas simples acertam exatamente k colunas. */
function porColuna(certas, tamanhos) {
  let p = [1];
  tamanhos.forEach((m, i) => {
    const novo = Array(p.length + 1).fill(0);
    p.forEach((v, k) => { novo[k] += v * (certas[i] ? m - 1 : m); if (certas[i]) novo[k + 1] += v; });
    p = novo;
  });
  return p;
}

const mesmo = (a, b) => Boolean(a && b) && semAcento(a).replace(/[^a-z0-9]/g, '') === semAcento(b).replace(/[^a-z0-9]/g, '');

function doSorteio(l, dezenas, sorteadas) {
  const s = new Set(sorteadas), certas = [];
  dezenas.forEach((n, i) => { if (s.has(n)) certas.push(i); });
  return certas;
}

/**
 * Confere um jogo. Devolve:
 *   certas   posições de "dezenas" que acertaram (para circular)
 *   acertos  quantidade de acertos
 *   premios  [{ f, qtd, nome, um, varios }], do maior para o menor
 *   faixa    o maior prêmio, ou null
 */
export function conferirJogo(jogo, r, lot = 'mega') {
  const l = loteria(lot), d = jogo.dezenas;
  const premios = [];
  const dar = (i, qtd, rotulo) => { if (qtd > 0) premios.push({ f: `p${i}`, qtd, ...rotulo }); };
  let certas = [], acertos = 0, nota = '', extraCerto = false;

  if (l.id === 'milionaria') {
    certas = doSorteio(l, d, r.dezenas); acertos = certas.length;
    const meus = trevos(jogo.extra), saiu = trevos(r.extra), ht = meus.filter((t) => saiu.includes(t)).length;
    const T = Math.max(2, meus.length);
    MILIONARIA.forEach(([h, ts], i) => {
      const q = comb(acertos, h) * comb(d.length - acertos, 6 - h) * ts.reduce((s, t) => s + comb(ht, t) * comb(T - ht, 2 - t), 0);
      const n = `${h} acertos${textoTrevos(ts)}`;
      dar(i + 1, q, { nome: n, um: `1 jogo com ${n}`, varios: (x) => `${x} jogos com ${n}` });
    });
    if (meus.length) nota = `${ht} ${ht === 1 ? 'trevo' : 'trevos'}`;
    extraCerto = ht > 0;
  } else if (l.id === 'dupla') {
    const a = doSorteio(l, d, r.dezenas), b = doSorteio(l, d, r.dezenas2 || []);
    [a, b].forEach((c, s) => l.faixas.forEach((h, i) => {
      const n = nomear('dupla', h), onde = ` no ${s + 1}º sorteio`;
      dar(1 + i + s * 4, comb(c.length, h) * comb(d.length - c.length, l.min - h), { nome: n.nome + onde, um: n.um + onde, varios: (q) => n.varios(q) + onde, ordem: i });
    }));
    premios.sort((x, y) => x.ordem - y.ordem);
    certas = b.length > a.length ? b : a; acertos = certas.length;
    nota = `1º sorteio: ${a.length}, 2º sorteio: ${b.length}`;
  } else if (l.tipo === 'numeros') {
    certas = doSorteio(l, d, r.dezenas); acertos = certas.length;
    l.faixas.forEach((h, i) => dar(i + 1, comb(acertos, h) * comb(d.length - acertos, l.min - h), nomear(l.id, h)));
    if (l.campo && mesmo(jogo.extra, r.extra)) {
      extraCerto = true;
      dar(l.faixas.length + 1, 1, l.campo === 'mes' ? simples('Mês da Sorte', 'Meses da Sorte') : simples('Time do Coração', 'Times do Coração'));
    }
  } else if (l.tipo === 'colunas' || l.tipo === 'palpites') {
    certas = d.map((c, i) => (r.dezenas[i] && c.includes(r.dezenas[i]) ? i : -1)).filter((i) => i >= 0);
    acertos = certas.length;
    const p = porColuna(d.map((_, i) => certas.includes(i)), d.map((c) => c.length));
    (l.tipo === 'colunas' ? [7, 6, 5, 4, 3] : [14, 13]).forEach((h, i) => dar(i + 1, p[h] || 0, nomear(l.id, h)));
  } else {
    const n = d[0], fim = (k) => (x) => x.slice(-k) === n.slice(-k);
    const igual = (x) => x.replace(/^0+/, '') === n.replace(/^0+/, '');
    const i = r.dezenas.findIndex(igual);
    if (i >= 0) dar(i + 1, 1, { nome: `${i + 1}º prêmio`, um: `1 bilhete com o ${i + 1}º prêmio`, varios: (q) => `${q} bilhetes com o ${i + 1}º prêmio` });
    else {
      const qual = (k) => r.dezenas.findIndex(fim(k));
      const [m, c, z] = [qual(4), qual(3), qual(2)];
      const primeiro = Number(r.dezenas[0]), dist = Math.abs(Number(n) - primeiro);
      const vizinha = Math.abs((Number(n.slice(-2)) - (primeiro % 100) + 150) % 100 - 50);
      if (m >= 0) dar(6, 1, { ...simples('Milhar', 'Milhares'), nome: `Milhar do ${m + 1}º prêmio` });
      else if (c >= 0) dar(7, 1, { ...simples('Centena', 'Centenas'), nome: `Centena do ${c + 1}º prêmio` });
      else if (dist === 1) dar(8, 1, { ...simples('Aproximação', 'Aproximações'), nome: 'Aproximação do 1º prêmio' });
      else if (z >= 0) dar(9, 1, { ...simples('Dezena', 'Dezenas'), nome: `Dezena do ${z + 1}º prêmio` });
      else if (vizinha >= 1 && vizinha <= 3) dar(10, 1, { ...simples('Dezena vizinha', 'Dezenas vizinhas'), nome: 'Dezena vizinha do 1º prêmio' });
      else if (n.slice(-1) === r.dezenas[0].slice(-1)) dar(11, 1, { ...simples('Unidade', 'Unidades'), nome: 'Unidade do 1º prêmio' });
    }
    certas = premios.length ? [0] : [];
    acertos = premios.length;
  }
  return { certas, acertos, premios, faixa: premios[0] || null, nota, extraCerto };
}

/** Confere todos os jogos, conta os premiados e soma os valores divulgados. */
export function conferirTudo(jogos, r, lot = 'mega') {
  const lista = jogos.map((j) => ({ ...j, ...conferirJogo(j, r, lot) }));
  const grupos = new Map();
  let valor = 0;
  for (const j of lista) {
    if (!j.faixa) continue;
    const ordem = j.faixa.ordem ?? Number(j.faixa.f.slice(1));
    const g = grupos.get(j.faixa.um) || { ...j.faixa, ordem, total: 0 };
    g.total++;
    grupos.set(j.faixa.um, g);
    for (const p of j.premios) valor += p.qtd * (r.premios?.[p.f] || 0);
  }
  const ordenados = [...grupos.values()].sort((a, b) => a.ordem - b.ordem);
  // Na Federal o prêmio depende das frações compradas: não dá para somar.
  const temValor = r.premios && Object.keys(r.premios).length && lot !== 'federal';
  return {
    lista: lista.map((j) => ({ ...j, posicao: j.faixa ? (j.faixa.ordem ?? Number(j.faixa.f.slice(1))) : 99 })),
    grupos: ordenados, premiados: lista.filter((j) => j.faixa).length,
    valor: temValor ? valor : null, maior: Math.max(0, ...lista.map((j) => j.acertos)),
  };
}

/** "2 quinas e 1 quadra" */
export function resumo(grupos) {
  const p = grupos.map((g) => (g.total === 1 ? g.um : g.varios(g.total)));
  return p.length > 1 ? `${p.slice(0, -1).join(', ')} e ${p.at(-1)}` : p[0] || '';
}

// Nomes usados na página inicial.
export const FAIXAS_MEGA = { 6: 'Sena completa', 5: 'Quina', 4: 'Quadra' };
