// Leitor de recibos impressos no terminal da lotérica.
//
// As dezenas do recibo usam uma fonte larga que os leitores de texto comuns
// confundem (o zero cortado vira 8, @, €...). Este módulo procura as linhas
// de dezenas pela geometria (pares de dígitos igualmente espaçados) e lê cada
// dígito com uma rede neural pequena, treinada para essa fonte.
//
// Só depende de pixels: funciona no navegador, no celular e no Node.

import modelo from './modelo-digitos.js';
import { crescente, descobrir } from './interpretar.js';

export const LADO = 16;

// ---------------------------------------------------------------------------
// Imagem -> preto e branco
// ---------------------------------------------------------------------------

/** O maior canal de cor apaga o azul-claro do papel e o laranja do volante. */
export function paraCinza({ data, width, height }) {
  const g = new Uint8Array(width * height);
  for (let i = 0, p = 0; p < g.length; i += 4, p++) {
    const r = data[i], v = data[i + 1], b = data[i + 2];
    g[p] = r > v ? (r > b ? r : b) : v > b ? v : b;
  }
  return { g, w: width, h: height };
}

/** Dobra o tamanho (bilinear): em imagem pequena os dígitos grudam. */
export function dobrar({ g, w, h }) {
  const W = w * 2, H = h * 2, s = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = Math.min(h - 1, Math.max(0, y / 2 - 0.25)), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < W; x++) {
      const fx = Math.min(w - 1, Math.max(0, x / 2 - 0.25)), x0 = fx | 0, x1 = Math.min(w - 1, x0 + 1), tx = fx - x0;
      s[y * W + x] =
        (g[y0 * w + x0] * (1 - tx) + g[y0 * w + x1] * tx) * (1 - ty) + (g[y1 * w + x0] * (1 - tx) + g[y1 * w + x1] * tx) * ty;
    }
  }
  return { g: s, w: W, h: H };
}

export function girar180({ g, w, h }) {
  const s = new Uint8Array(g.length);
  for (let i = 0, j = g.length - 1; j >= 0; i++, j--) s[i] = g[j];
  return { g: s, w, h };
}

export function girar90({ g, w, h }) {
  const s = new Uint8Array(g.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s[x * h + (h - 1 - y)] = g[y * w + x];
  return { g: s, w: h, h: w };
}

/** Limiar adaptativo: compara cada ponto com a média da vizinhança (aguenta sombra). */
export function binarizar({ g, w, h }, raio = Math.round(Math.max(w, h) / 70), corte = 0.80) {
  const W = w + 1;
  const soma = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let linha = 0;
    for (let x = 0; x < w; x++) {
      linha += g[y * w + x];
      soma[(y + 1) * W + x + 1] = soma[y * W + x + 1] + linha;
    }
  }
  const b = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - raio), y1 = Math.min(h, y + raio + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - raio), x1 = Math.min(w, x + raio + 1);
      const m = (soma[y1 * W + x1] - soma[y0 * W + x1] - soma[y1 * W + x0] + soma[y0 * W + x0]) / ((y1 - y0) * (x1 - x0));
      if (g[y * w + x] < m * corte) b[y * w + x] = 1;
    }
  }
  return b;
}

// ---------------------------------------------------------------------------
// Componentes (manchas de tinta)
// ---------------------------------------------------------------------------

export function componentes(b, w, h, junta = 1) {
  // Engorda na horizontal para religar falhas da cabeça de impressão.
  let d = b;
  if (junta) {
    d = new Uint8Array(b.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!b[y * w + x]) continue;
      for (let k = -junta; k <= junta; k++) if (x + k >= 0 && x + k < w) d[y * w + x + k] = 1;
    }
  }
  const visto = new Uint8Array(w * h);
  const pilha = new Int32Array(w * h);
  const lista = [];
  for (let i = 0; i < d.length; i++) {
    if (!d[i] || visto[i]) continue;
    let topo = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0;
    pilha[topo++] = i; visto[i] = 1;
    while (topo) {
      const p = pilha[--topo], x = p % w, y = (p / w) | 0;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (d[q] && !visto[q]) { visto[q] = 1; pilha[topo++] = q; }
      }
    }
    const cw = x1 - x0 + 1 - 2 * junta, ch = y1 - y0 + 1;
    lista.push({ x: x0 + junta, y: y0, w: Math.max(1, cw), h: ch, n });
  }
  return lista;
}

// ---------------------------------------------------------------------------
// Linhas de dezenas
// ---------------------------------------------------------------------------

/** Dois dígitos encostados viram uma mancha só, com o dobro da largura: divide ao meio. */
function partirPar(k) {
  const r = k.w / k.h;
  if (r < 1.62 || r > 2.5) return [k];
  const l = Math.round(k.w * 0.475);
  return [
    { ...k, w: l, n: k.n / 2 },
    { ...k, x: k.x + k.w - l, w: l, n: k.n / 2 },
  ];
}

/** Junta manchas alinhadas em cadeias, da esquerda para a direita. */
export function cadeias(comps, alturaMin = 9) {
  const c = comps
    .flatMap(partirPar)
    .filter((k) => k.h >= alturaMin && k.h <= 260 && k.w / k.h > 0.3 && k.w / k.h < 1.9 && k.n > k.w * k.h * 0.12)
    .map((k) => ({ ...k, cx: k.x + k.w / 2, cy: k.y + k.h / 2 }))
    .sort((a, b) => a.cx - b.cx);
  const prox = new Int32Array(c.length).fill(-1);
  const ant = new Int32Array(c.length).fill(-1);
  for (let i = 0; i < c.length; i++) {
    const a = c[i];
    let melhor = -1, custoM = 1e9;
    for (let j = i + 1; j < c.length; j++) {
      const b = c[j], dx = b.cx - a.cx;
      if (dx > 3 * a.h) break;
      if (dx < 0.6 * a.h) continue;
      const dy = Math.abs(b.cy - a.cy), dh = Math.abs(b.h - a.h) / a.h;
      if (dh > 0.3 || dy > 0.12 * dx + 0.12 * a.h) continue;
      const custo = dx + 4 * dy + a.h * dh;
      if (custo < custoM) { custoM = custo; melhor = j; }
    }
    if (melhor >= 0 && ant[melhor] < 0) { prox[i] = melhor; ant[melhor] = i; }
  }
  const saida = [];
  for (let i = 0; i < c.length; i++) {
    if (ant[i] >= 0) continue;
    const cad = [];
    for (let k = i; k >= 0; k = prox[k]) cad.push(c[k]);
    if (cad.length >= 2) saida.push(cad);
  }
  return saida;
}

/** Recorte normalizado de um dígito (LADO x LADO, 0 = papel, 1 = tinta). */
export function recorte(img, bin, c, inclinacao = 0) {
  const { g, w, h } = img;
  const v = new Float32Array(LADO * LADO);
  let claro = 0, escuro = 255;
  for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) {
    const p = g[y * w + x]; if (p > claro) claro = p; if (p < escuro) escuro = p;
  }
  const faixa = Math.max(20, claro - escuro);
  const cx = c.x + c.w / 2, sub = 3;
  for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++) {
    let s = 0;
    for (let a = 0; a < sub; a++) for (let b = 0; b < sub; b++) {
      const fx = c.x + ((i + (b + 0.5) / sub) / LADO) * c.w;
      const fy = c.y + ((j + (a + 0.5) / sub) / LADO) * c.h + (fx - cx) * inclinacao;
      const px = Math.min(w - 1, Math.max(0, fx | 0)), py = Math.min(h - 1, Math.max(0, fy | 0));
      s += Math.min(1, Math.max(0, (claro - g[py * w + px]) / faixa));
    }
    v[j * LADO + i] = s / (sub * sub);
  }
  return v;
}

// ---------------------------------------------------------------------------
// Rede: 1 camada oculta. Classe 10 = "não é dígito".
// ---------------------------------------------------------------------------

let pesos = null;
function carregarPesos() {
  if (pesos) return pesos;
  const abrir = ({ b64, escala }) => {
    const bruto = atob(b64), f = new Float32Array(bruto.length);
    for (let i = 0; i < bruto.length; i++) {
      const v = bruto.charCodeAt(i);
      f[i] = (v > 127 ? v - 256 : v) * escala;
    }
    return f;
  };
  pesos = { oculta: modelo.oculta, a: abrir(modelo.a), ab: Float32Array.from(modelo.ab), b: abrir(modelo.b), bb: Float32Array.from(modelo.bb) };
  return pesos;
}

export function classificar(v) {
  const { oculta: H, a, ab, b, bb } = carregarPesos();
  const N = v.length, K = bb.length;
  const z = new Float32Array(H);
  for (let j = 0; j < H; j++) {
    let s = ab[j];
    for (let i = 0; i < N; i++) s += v[i] * a[i * H + j];
    z[j] = s > 0 ? s : 0;
  }
  const o = new Float32Array(K);
  let max = -1e9;
  for (let k = 0; k < K; k++) {
    let s = bb[k];
    for (let j = 0; j < H; j++) s += z[j] * b[j * K + k];
    o[k] = s; if (s > max) max = s;
  }
  // Probabilidade entre os dez dígitos; "fora" diz se parece outra coisa.
  let t = 0, m = 0, todos = 0;
  for (let k = 0; k < K; k++) {
    o[k] = Math.exp(o[k] - max); todos += o[k];
    if (k < 10) { t += o[k]; if (o[k] > o[m]) m = k; }
  }
  return { digito: m, p: t ? o[m] / t : 0, fora: o[10] / todos };
}

// ---------------------------------------------------------------------------
// Leitura completa de uma imagem
// ---------------------------------------------------------------------------

/** Separa a cadeia em pares "dd dd dd" usando as distâncias entre os centros. */
export function emPares(cad) {
  const h = [...cad].map((c) => c.h).sort((a, b) => a - b)[cad.length >> 1];
  const gaps = cad.slice(1).map((c, i) => (c.cx - cad[i].cx) / h);
  let melhor = [];
  for (let ini = 0; ini < Math.min(3, cad.length); ini++) {
    const pares = [];
    let i = ini;
    while (i + 1 < cad.length && gaps[i] < 1.62) {
      pares.push([cad[i], cad[i + 1]]);
      if (i + 2 >= cad.length || gaps[i + 1] < 1.5) break;
      i += 2;
    }
    if (pares.length > melhor.length) melhor = pares;
  }
  return melhor;
}

function lerOrientacao(img, junta, corte) {
  const bin = binarizar(img, undefined, corte);
  const comps = componentes(bin, img.w, img.h, junta);
  const linhas = [];
  for (const cad of cadeias(comps)) {
    const pares = emPares(cad);
    const usa = pares.length >= 3 ? pares.flat() : cad;
    const a = usa[0], z = usa[usa.length - 1];
    const incl = (z.cy - a.cy) / Math.max(1, z.cx - a.cx);
    const lidos = usa.map((c) => classificar(recorte(img, bin, c, incl)));
    const x = Math.min(...usa.map((c) => c.x)), y = Math.min(...usa.map((c) => c.y));
    const x2 = Math.max(...usa.map((c) => c.x + c.w)), y2 = Math.max(...usa.map((c) => c.y + c.h));
    linhas.push({ pares: pares.length, lidos, caixa: { x, y, w: x2 - x, h: y2 - y }, altura: a.h, usa });
  }
  return linhas;
}

/**
 * Lê as linhas de dezenas de uma imagem { data, width, height } (RGBA).
 * Tenta a foto em pé e de cabeça para baixo e fica com a melhor leitura.
 * Se "so" vier preenchido, considera apenas aquela loteria.
 */
export function lerRecibo(imagem, { deitada = false, so = null } = {}) {
  let img = paraCinza(imagem);
  const reduz = Math.max(img.w, img.h) < 2200 ? 2 : 1;
  if (reduz === 2) img = dobrar(img);
  if (deitada) img = girar90(img);
  let melhor = { linhas: [], concursos: [], total: null, nota: -1, giro: 0, loteria: null, jogos: [] };
  for (const giro of [0, 180]) {
    const base = giro ? girar180(img) : img;
    let linhas = [], total = null, achado = null;
    const concursos = [];
    // Várias passadas com limiares diferentes; cada uma recupera o que a outra perdeu.
    for (const [junta, corte] of PASSADAS) {
      const cruas = lerOrientacao(base, junta, corte);
      linhas = juntar(linhas, linhasDeJogo(cruas));
      if (!linhas.length) continue;
      for (const n of acharConcursos(cruas, linhas)) if (!concursos.includes(n)) concursos.push(n);
      total = total ?? acharTotal(cruas, linhas);
      achado = descobrir({ linhas, total, concursos }, so);
      if (achado.confere && achado.concurso && achado.jogos.every((j) => j.confianca > 0.9)) break;
    }
    if (achado && achado.nota > melhor.nota) melhor = { linhas, concursos, total, giro, w: base.w, h: base.h, ...achado };
    if (achado?.confere) break;
  }
  return { ...melhor, deitada, escala: reduz };
}

const PASSADAS = [[1, 0.8], [0, 0.72], [2, 0.8], [1, 0.88], [0, 0.62], [2, 0.88]];

const lerPares = (l) => {
  const dezenas = [];
  for (let i = 0; i + 1 < l.lidos.length; i += 2) dezenas.push(l.lidos[i].digito * 10 + l.lidos[i + 1].digito);
  return dezenas;
};

function linhasDeJogo(cruas) {
  const boas = [];
  for (const l of cruas) {
    if (l.pares < 3 || l.pares > 25) continue;
    const estranhos = l.lidos.filter((d) => d.fora > 0.5).length;
    if (estranhos > l.lidos.length * 0.35) continue;
    const dezenas = lerPares(l), ok = crescente(dezenas);
    // Linha curta fora de ordem costuma ser telefone, código ou data.
    if (!ok && (estranhos > 1 || l.pares < 5)) continue;
    boas.push({ dezenas, confianca: ok ? Math.min(...l.lidos.map((d) => d.p)) : 0, caixa: l.caixa });
  }
  // Sobra de um jogo grande: linha com 1 ou 2 dezenas, colada e alinhada à de cima.
  for (const l of cruas) {
    if (l.pares < 1 || l.pares > 2 || l.lidos.length !== l.pares * 2 || l.lidos.some((d) => d.fora > 0.5)) continue;
    const c = l.caixa;
    const cima = boas.find((b) => Math.abs(b.caixa.x - c.x) < c.h * 0.8 && Math.abs(b.caixa.h - c.h) < c.h * 0.35 && c.y - b.caixa.y > c.h * 0.9 && c.y - b.caixa.y < c.h * 2.4);
    const dezenas = lerPares(l);
    if (cima && crescente(dezenas) && dezenas[0] > cima.dezenas.at(-1)) boas.push({ dezenas, confianca: Math.min(...l.lidos.map((d) => d.p)), caixa: c });
  }
  return boas;
}

/** Une leituras da mesma linha e guarda a mais confiável. */
function juntar(a, b) {
  const s = [...a];
  for (const j of b) {
    const cy = j.caixa.y + j.caixa.h / 2;
    const i = s.findIndex((k) => Math.abs(k.caixa.y + k.caixa.h / 2 - cy) < 0.7 * Math.max(k.caixa.h, j.caixa.h) && Math.abs(k.caixa.x - j.caixa.x) < Math.max(j.caixa.w, k.caixa.w) * 0.5);
    if (i < 0) { s.push(j); continue; }
    const k = s[i];
    if (j.dezenas.length !== k.dezenas.length) { if (j.confianca && j.dezenas.length > k.dezenas.length) s[i] = j; continue; }
    if (j.confianca && k.confianca && String(j.dezenas) !== String(k.dezenas)) {
      // Duas leituras possíveis e diferentes: fica a melhor, mas pede revisão.
      s[i] = { ...(j.confianca > k.confianca ? j : k), confianca: Math.min(j.confianca, k.confianca, 0.6) };
    } else if (j.confianca > k.confianca) s[i] = j;
  }
  return s.sort((x, y) => x.caixa.y - y.caixa.y);
}

/** O número do concurso (3 ou 4 dígitos largos) fica logo abaixo dos jogos. */
function acharConcursos(cruas, linhas) {
  const ult = linhas[linhas.length - 1].caixa;
  const achados = [];
  for (const l of cruas) {
    const { y, x } = l.caixa;
    if (y < ult.y + ult.h || y > ult.y + ult.h * 9 || x > ult.x + ult.w * 0.6) continue;
    const bom = (i) => l.lidos[i].fora <= 0.5 && l.lidos[i].p >= 0.8;
    const colado = (i) => { const g = (l.usa[i].cx - l.usa[i - 1].cx) / l.usa[i].h; return g >= 0.75 && g <= 1.62; };
    for (const k of [4, 3]) {
      for (let i = 0; i + k <= l.usa.length; i++) {
        let ok = bom(i);
        for (let q = i + 1; ok && q < i + k; q++) ok = bom(q) && colado(q);
        if (k === 3 && ok && ((i > 0 && bom(i - 1) && colado(i)) || (i + k < l.usa.length && bom(i + k) && colado(i + k)))) ok = false;
        if (!ok) continue;
        const n = Number(l.lidos.slice(i, i + k).map((d) => d.digito).join(''));
        if (n >= 300) achados.push(n);
      }
    }
  }
  return achados;
}

/** "TOTAL  R$ 18,00": lê os centavos e os reais, do fim para o começo. */
function acharTotal(cruas, linhas) {
  const ult = linhas[linhas.length - 1].caixa;
  for (const l of cruas) {
    const { y, x, w } = l.caixa;
    if (y < ult.y + ult.h * 2 || y > ult.y + ult.h * 9 || x + w < ult.x + ult.w * 0.9) continue;
    const u = l.usa, n = u.length;
    if (n < 3) continue;
    const passo = (i) => (u[i].cx - u[i - 1].cx) / u[i].h;
    const d = (i) => l.lidos[i].digito;
    // Todo preço de loteria termina em ,00 ou ,50.
    if (d(n - 1) !== 0 || (d(n - 2) !== 0 && d(n - 2) !== 5) || passo(n - 1) > 1.62 || passo(n - 2) < 1.5) continue;
    let reais = '';
    for (let i = n - 3; i >= 0; i--) {
      if (l.lidos[i].fora > 0.5) break;
      reais = d(i) + reais;
      if (i > 0 && passo(i) > 1.62) break;
    }
    const v = Number(reais) + d(n - 2) / 10;
    if (v >= 2.5) return v;
  }
  return null;
}
