// Porta de entrada do leitor: recebe arquivos (PDF ou foto) e devolve jogos.
// Tudo acontece no aparelho da pessoa. Nenhum arquivo é enviado ao servidor.
import { brutoDoTexto, extraDoTexto } from './texto.js';
import { concursoDe, descobrir, interpretar, somaDosJogos, totalConfere } from './interpretar.js';
import { loteria, reais } from '../comum/loterias.js';
import { precoDoJogo } from '../comum/conferencia.js';

const LADO_MAX = 2600;

// --- trabalhador ----------------------------------------------------------
let trab, seq = 0;
const espera = new Map();
function lerNoTrabalhador(canvas, deitada, so) {
  if (!trab) {
    trab = new Worker(new URL('./trabalhador.js', import.meta.url), { type: 'module' });
    trab.onmessage = ({ data }) => {
      const p = espera.get(data.id); espera.delete(data.id);
      if (p) data.erro ? p.falha(new Error(data.erro)) : p.ok(data.r);
    };
    trab.onerror = () => { for (const p of espera.values()) p.falha(new Error('leitor parou')); espera.clear(); trab = null; };
  }
  const { data, width, height } = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height);
  const id = ++seq;
  return new Promise((ok, falha) => {
    espera.set(id, { ok, falha });
    trab.postMessage({ id, pixels: data.buffer, width, height, deitada, so }, [data.buffer]);
  });
}

// --- leitor de texto comum (comprovante digital, lista impressa) ------------
let ocr;
async function lerTexto(canvas) {
  if (!ocr) {
    ocr = import('tesseract.js').then(({ createWorker }) =>
      createWorker('eng', 1, { workerPath: '/ocr/worker.min.js', corePath: '/ocr', langPath: '/ocr', gzip: true }));
    ocr.catch(() => { ocr = null; });
  }
  const w = await ocr;
  await w.setParameters({ tessedit_pageseg_mode: '6' });
  const { data } = await w.recognize(canvas);
  return data.text;
}

// --- imagens ----------------------------------------------------------------
export function novoCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  return c;
}

async function abrirFoto(arquivo) {
  let bmp;
  try {
    bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Não consegui abrir esta imagem. Use JPG, PNG ou WebP.');
  }
  const e = Math.min(1, LADO_MAX / Math.max(bmp.width, bmp.height));
  const c = novoCanvas(bmp.width * e, bmp.height * e);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return c;
}

/** Recorta as linhas do jogo, já na posição de leitura, para a pessoa conferir. */
function recorteDoJogo(canvas, r, caixas) {
  if (!caixas.length) return null;
  const x0 = Math.min(...caixas.map((c) => c.x)), y0 = Math.min(...caixas.map((c) => c.y));
  const alto = caixas[0].h;
  const caixa = { x: x0, y: y0, w: Math.max(...caixas.map((c) => c.x + c.w)) - x0, h: Math.max(...caixas.map((c) => c.y + c.h)) - y0 };
  const e = r.escala || 1;
  const W = r.w / e, H = r.h / e; // tamanho já girado
  const m = alto / e;
  const x = Math.max(0, caixa.x / e - m * 2.5), y = Math.max(0, caixa.y / e - m * 0.7);
  const w = Math.min(W - x, caixa.w / e + m * 3.9), h = Math.min(H - y, caixa.h / e + m * 1.4);
  const alvo = Math.min(1, 520 / w);
  const c = novoCanvas(w * alvo, h * alvo);
  const g = c.getContext('2d');
  g.scale(alvo, alvo);
  g.translate(-x, -y);
  if (r.giro === 180) { g.translate(W, H); g.rotate(Math.PI); }
  if (r.deitada) { g.translate(W, 0); g.rotate(Math.PI / 2); }
  g.drawImage(canvas, 0, 0);
  return c.toDataURL('image/jpeg', 0.8);
}

/**
 * Monta os jogos de uma página já lida. Serve também para trocar a loteria
 * na tela de revisão sem ler a imagem de novo.
 */
export function montarPagina(bruto, lot) {
  const l = loteria(lot);
  let aviso = null;
  let jogos;
  if (l.tipo === 'bilhete') {
    jogos = (bruto.bilhetes || []).map((n) => ({ dezenas: [n], extra: '', revisar: true, recorte: null }));
  } else {
    const lidos = interpretar(bruto, lot);
    const extra = bruto.texto && l.campo ? extraDoTexto(bruto.texto, lot) : '';
    jogos = lidos.map((j) => ({ dezenas: j.dezenas, extra, revisar: !j.valido || j.confianca < 0.9 || Boolean(bruto.fraco), recorte: bruto.recortar?.(j.caixas) ?? null }));
    if (!bruto.impresso) aviso = bruto.fraco && jogos.length ? 'Lido como texto comum. Compare com o comprovante.' : null;
    else if (jogos.length && bruto.total && !totalConfere(lidos, bruto.total, lot)) {
      // Trevos a mais mudam o preço e não são lidos: não acusa erro à toa.
      const trevosAMais = lot === 'milionaria' && Number.isInteger(bruto.total / precoDoJogo(lidos[0], lot));
      if (!trevosAMais) aviso = `O recibo mostra ${reais(bruto.total)} pagos, mas os jogos lidos somam ${reais(somaDosJogos(lidos, lot))} em ${l.nome}. Pode faltar um jogo ou a loteria pode ser outra.`;
    } else if (jogos.length && !bruto.total) aviso = 'Não consegui confirmar o valor total do recibo. Confira se todos os jogos desta página estão na lista.';
  }
  if (!jogos.length) {
    aviso = l.tipo === 'bilhete' ? 'Não achei o número do bilhete. Digite-o em "Adicionar jogo desta página".'
      : l.tipo === 'palpites' ? 'Os palpites da Loteca precisam ser marcados em "Adicionar jogo desta página".'
        : `Não encontrei jogos da ${l.nome} nesta página. Troque a loteria acima ou adicione o jogo à mão.`;
  }
  return { loteria: lot, jogos, concurso: concursoDe(bruto, lot), aviso };
}

/** Lê uma imagem. "so" limita a leitura a uma loteria. */
export async function lerCanvas(canvas, so = null) {
  let r = await lerNoTrabalhador(canvas, false, so);
  if (!r.jogos.some((j) => j.valido)) {
    const d = await lerNoTrabalhador(canvas, true, so);
    if (d.nota > r.nota) r = d;
  }
  if (r.jogos.some((j) => j.valido)) {
    const copia = novoCanvas(canvas.width, canvas.height);
    copia.getContext('2d').drawImage(canvas, 0, 0);
    // Recorta uma vez cada linha e guarda, para poder soltar a imagem grande.
    const bruto = { linhas: r.linhas, total: r.total, concursos: r.concursos, impresso: true };
    const prontos = new Map();
    const chave = (cs) => cs.map((c) => c.y).join();
    for (const l of [r.loteria, 'mega', 'dupla', 'milionaria', 'lotofacil', 'quina', 'lotomania', 'timemania', 'diadesorte']) {
      for (const j of interpretar(bruto, l)) if (!prontos.has(chave(j.caixas))) prontos.set(chave(j.caixas), recorteDoJogo(copia, r, j.caixas));
    }
    copia.width = copia.height = 0;
    bruto.recortar = (cs) => prontos.get(chave(cs)) ?? null;
    return { bruto, loteria: so || r.loteria };
  }
  const bruto = { ...brutoDoTexto(await lerTexto(canvas)), fraco: true };
  return { bruto, loteria: so || escolher(bruto) };
}

function escolher(bruto) {
  if (bruto.bilhetes?.length && bruto.nomes?.includes('federal')) return 'federal';
  return descobrir(bruto).loteria;
}

function miniatura(canvas) {
  const e = Math.min(1, 1400 / Math.max(canvas.width, canvas.height));
  const c = novoCanvas(canvas.width * e, canvas.height * e);
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}

// --- PDF ----------------------------------------------------------------------
async function abrirPdf(arquivo) {
  const [pdfjs, { default: url }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = url;
  try {
    return await pdfjs.getDocument({ data: await arquivo.arrayBuffer() }).promise;
  } catch (e) {
    if (e?.name === 'PasswordException') throw new Error('Este PDF tem senha. Remova a senha e envie de novo.');
    throw new Error('Não consegui abrir este PDF. O arquivo pode estar corrompido.');
  }
}

async function textoDaPagina(pagina) {
  const { items } = await pagina.getTextContent();
  const linhas = [];
  for (const it of items) {
    if (!it.str?.trim()) continue;
    const y = it.transform[5], x = it.transform[4];
    let l = linhas.find((k) => Math.abs(k.y - y) < 4);
    if (!l) linhas.push((l = { y, t: [] }));
    l.t.push({ x, s: it.str });
  }
  return linhas.sort((a, b) => b.y - a.y).map((l) => l.t.sort((a, b) => a.x - b.x).map((k) => k.s).join(' ')).join('\n');
}

const ehPdf = (a) => a.type === 'application/pdf' || /\.pdf$/i.test(a.name || '');

/**
 * Lê uma lista de arquivos. Chama aoLer(pagina) a cada página pronta e
 * aoAndar({ feitas, total, nome }) para a barra de progresso.
 */
export async function lerArquivos(arquivos, { aoLer, aoAndar, so = null, cancelado = () => false }) {
  const entregar = (base, { bruto, loteria: lot }, imagem) => aoLer({ ...base, bruto, achou: lot, imagem, ...montarPagina(bruto, so || lot || 'mega') });
  const fila = [];
  for (const a of arquivos) {
    if (ehPdf(a)) {
      try {
        const doc = await abrirPdf(a);
        for (let n = 1; n <= doc.numPages; n++) fila.push({ a, doc, n, de: doc.numPages });
      } catch (e) { fila.push({ a, erro: e.message }); }
    } else fila.push({ a });
  }
  let feitas = 0;
  for (const f of fila) {
    if (cancelado()) return;
    aoAndar({ feitas, total: fila.length, nome: f.a.name });
    const base = { id: crypto.randomUUID(), titulo: f.n ? `Página ${f.n} de ${f.de}` : f.a.name || 'Foto', arquivo: f.a.name || 'Foto' };
    try {
      if (f.erro) throw new Error(f.erro);
      if (f.doc) {
        const pagina = await f.doc.getPage(f.n);
        const digital = brutoDoTexto(await textoDaPagina(pagina));
        const lot = so || escolher(digital);
        const v1 = pagina.getViewport({ scale: 1 });
        const view = pagina.getViewport({ scale: LADO_MAX / Math.max(v1.width, v1.height) });
        const canvas = novoCanvas(view.width, view.height);
        await pagina.render({ canvas, viewport: view, canvasContext: canvas.getContext('2d', { willReadFrequently: true }) }).promise;
        const temTexto = lot && montarPagina(digital, lot).jogos.length > 0;
        entregar(base, temTexto ? { bruto: digital, loteria: lot } : await lerCanvas(canvas, so), miniatura(canvas));
        canvas.width = canvas.height = 0;
        pagina.cleanup();
      } else {
        const canvas = await abrirFoto(f.a);
        entregar(base, await lerCanvas(canvas, so), miniatura(canvas));
        canvas.width = canvas.height = 0;
      }
    } catch (e) {
      aoLer({ ...base, bruto: null, loteria: so || 'mega', jogos: [], concurso: null, aviso: e.message || 'Não consegui ler esta página.', imagem: null });
    }
    feitas++;
    aoAndar({ feitas, total: fila.length, nome: f.a.name });
  }
}
