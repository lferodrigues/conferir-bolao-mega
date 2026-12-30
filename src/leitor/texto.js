// Encontra números de jogos em texto corrido: PDF digital, comprovante do
// app da CAIXA, planilha impressa, lista digitada.
import { MESES, LOTERIAS, semAcento } from '../comum/loterias.js';
import { interpretar } from './interpretar.js';

/** Linha impressa do volante em branco: 01 02 03 ... 10. */
const linhaDoVolante = (d) => d.length === 10 && d[0] % 10 === 1 && d.every((n, i) => n === d[0] + i);
const SEPARA = '(?:\\s*[-–—,;.|•·]\\s*|\\s+)';
const TRECHO = new RegExp(`(?<![\\d/.:,])\\d{1,2}(?:${SEPARA}\\d{1,2}(?![\\d/:])){2,}(?!\\d)`, 'g');

export function linhasDoTexto(texto) {
  const linhas = [];
  for (const linha of String(texto).split(/\r?\n/)) {
    for (const t of linha.match(TRECHO) || []) {
      const dezenas = t.match(/\d{1,2}/g).map(Number);
      if (!linhaDoVolante(dezenas)) linhas.push({ dezenas, confianca: 1 });
    }
  }
  return linhas;
}

export function concursosDoTexto(texto) {
  const t = String(texto);
  if (!/conc/i.test(t)) return [];
  const perto = [...t.matchAll(/conc(?:urso)?[^\d]{0,30}(\d{3,5})(?![\d/])/gi)].map((m) => +m[1]);
  const soltos = [...t.matchAll(/^\s*(\d{3,5})\b(?![/.,]\d)/gm)].map((m) => +m[1]);
  return [...perto, ...soltos];
}

export function nomesNoTexto(texto) {
  const t = semAcento(texto);
  const exatos = { mega: /mega[\s-]?sena/, dupla: /dupla[\s-]?sena/, quina: /\bquina\b/, federal: /loteria\s+federal|extracao/ };
  const nomes = LOTERIAS.filter((l) => (exatos[l.id] || l.busca).test(t)).map((l) => l.id);
  // "Quina" também é faixa de prêmio: só vale sozinha.
  return nomes.length > 1 ? nomes.filter((n) => n !== 'quina') : nomes;
}

/** Trevos, Mês da Sorte e Time do Coração, quando estão escritos. */
export function extraDoTexto(texto, lot) {
  const t = String(texto);
  if (lot === 'milionaria') { const m = t.match(/trevos?\D{0,25}([1-6])\D{1,5}([1-6])(?!\d)/i); return m && m[1] !== m[2] ? [m[1], m[2]].sort().join('-') : ''; }
  if (lot === 'diadesorte') { const s = semAcento(t).replace(/caixa.*/g, ''); return MESES.find((x) => new RegExp(`\\b${semAcento(x)}\\b`).test(s)) || ''; }
  if (lot === 'timemania') { const m = t.match(/time[^:\n]{0,25}[:\s]\s*([A-ZÀ-Ú][A-ZÀ-Ú0-9 .-]{2,28}\/\s?[A-Z]{2})/); return m ? m[1].trim() : ''; }
  return '';
}

/** Números de bilhete da Loteria Federal. */
export const bilhetesDoTexto = (texto) => [...new Set([...String(texto).matchAll(/bilhete\D{0,20}(\d{5,6})(?!\d)/gi)].map((m) => m[1]))];

export function brutoDoTexto(texto) {
  return { linhas: linhasDoTexto(texto), total: null, concursos: concursosDoTexto(texto), nomes: nomesNoTexto(texto), bilhetes: bilhetesDoTexto(texto), texto: String(texto) };
}

/** Atalho usado nos testes. */
export const jogosDoTexto = (texto, lot = 'mega') => interpretar(brutoDoTexto(texto), lot).filter((j) => j.valido).map((j) => j.dezenas);
