// Transforma linhas de números em jogos e descobre de qual loteria são.
//
// Uma linha é { dezenas: [..], confianca, caixa? }, na ordem em que foi impressa.
// Jogos grandes (Lotofácil, Lotomania) ocupam mais de uma linha.
import { LOTERIAS, concursosPossiveis, loteria } from '../comum/loterias.js';
import { dezenasValidas, precoDoJogo } from '../comum/conferencia.js';

export const crescente = (d) => d.every((n, i) => i === 0 || n > d[i - 1]);
const iguais = (a, b) => Math.abs(a - b) < 0.005;
const somar = (jogos, lot) => jogos.reduce((s, j) => s + precoDoJogo(j, lot), 0);

/** Corta "05 14 22 36 44 57 02 15 ..." onde a sequência recomeça. */
function fatiar(linha) {
  const partes = [];
  let atual = [];
  for (const n of linha.dezenas) {
    if (atual.length && n <= atual.at(-1)) { partes.push(atual); atual = []; }
    atual.push(n);
  }
  if (atual.length) partes.push(atual);
  return partes.map((dezenas) => ({ ...linha, dezenas }));
}

const fechar = (linhas, lot) => {
  const dezenas = linhas.flatMap((l) => l.dezenas);
  const valido = dezenasValidas(dezenas, lot) && linhas.every((l) => l.confianca > 0);
  return { dezenas, valido, confianca: valido ? Math.min(...linhas.map((l) => l.confianca)) : 0, caixas: linhas.map((l) => l.caixa).filter(Boolean) };
};

/** juntar = false: linha completa é um jogo. true: continua enquanto os números crescem. */
function agrupar(linhas, l, juntar) {
  const jogos = [];
  let buf = [];
  const tam = () => buf.reduce((s, x) => s + x.dezenas.length, 0);
  const solta = () => { if (buf.length) jogos.push(fechar(buf, l.id)); buf = []; };
  for (const x of linhas) {
    const continua = buf.length && x.dezenas[0] > buf.at(-1).dezenas.at(-1) && tam() + x.dezenas.length <= l.max;
    if (buf.length && (!continua || (!juntar && tam() >= l.min))) solta();
    buf.push(x);
  }
  solta();
  return jogos;
}

/** Lê as linhas como jogos de uma loteria. */
export function interpretar({ linhas, total }, lot) {
  const l = loteria(lot);
  if (l.tipo === 'colunas') {
    return linhas.filter((x) => x.dezenas.length === 7 && x.dezenas.every((n) => n <= 9))
      .map((x) => ({ dezenas: x.dezenas.map(String), valido: x.confianca > 0, confianca: x.confianca, caixas: x.caixa ? [x.caixa] : [] }));
  }
  if (l.tipo !== 'numeros') return [];
  const fatias = linhas.flatMap((x) => {
    const f = fatiar(x);
    // Lista digitada fora de ordem: "60, 01, 33, 12, 45, 27".
    if (f.length > 1 && f.some((p) => p.dezenas.length < l.min) && dezenasValidas(x.dezenas, lot)) return [{ ...x, dezenas: [...x.dezenas].sort((a, b) => a - b) }];
    return f;
  });
  if (!fatias.length) return [];
  const a = agrupar(fatias, l, false), b = agrupar(fatias, l, true);
  if (total) {
    if (a.every((j) => j.valido) && iguais(somar(a, lot), total)) return a;
    if (b.every((j) => j.valido) && iguais(somar(b, lot), total)) return b;
  }
  const bons = (js) => js.filter((j) => j.valido).length / js.length;
  return bons(b) > bons(a) ? b : a;
}

/** O número do concurso impresso, se combinar com a loteria. */
export const concursoDe = (bruto, lot) => {
  const [a, b] = concursosPossiveis(loteria(lot));
  return (bruto.concursos || []).find((n) => n >= a && n <= b) ?? null;
};

export const totalConfere = (jogos, total, lot) => Boolean(total) && jogos.length > 0 && jogos.every((j) => j.valido) && iguais(somar(jogos, lot), total);
export const somaDosJogos = (jogos, lot) => somar(jogos.filter((j) => j.valido), lot);

/**
 * Descobre a loteria: conta quantos números viram jogos válidos e confirma
 * pelo valor pago, pelo concurso e pelo nome, quando ele foi lido.
 */
export function descobrir(bruto, so = null) {
  let melhor = null;
  for (const l of LOTERIAS) {
    if (so && l.id !== so) continue;
    const jogos = interpretar(bruto, l.id);
    const validos = jogos.filter((j) => j.valido);
    const lidos = bruto.linhas.reduce((s, x) => s + x.dezenas.length, 0) || 1;
    if (!so && !validos.length && !(bruto.nomes || []).includes(l.id)) continue;
    const concurso = concursoDe(bruto, l.id);
    const confere = totalConfere(jogos, bruto.total, l.id);
    const nota = (validos.reduce((s, j) => s + j.dezenas.length * (0.5 + j.confianca / 2), 0) / lidos) * 10
      + (confere ? 20 : bruto.total ? -4 : 0) + (concurso ? 4 : 0)
      + ((bruto.nomes || []).includes(l.id) ? 12 : 0) + (l.id === 'mega' ? 0.5 : 0);
    if (!melhor || nota > melhor.nota) melhor = { loteria: l.id, jogos, concurso, confere, nota };
  }
  return melhor || { loteria: so || null, jogos: [], concurso: null, confere: false, nota: 0 };
}
