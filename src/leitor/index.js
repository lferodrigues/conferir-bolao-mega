// Porta de entrada do leitor: recebe arquivos (PDF ou foto) e devolve jogos.
// Tudo acontece no aparelho da pessoa. Nenhum arquivo é enviado ao servidor.
import { jogosDoTexto, concursoDoTexto } from './texto.js';
import { custo } from './recibo.js';

const LADO_MAX = 2600;

// --- trabalhador ----------------------------------------------------------
let trab, seq = 0;
const espera = new Map();
function lerNoTrabalhador(canvas, deitada = false) {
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
    trab.postMessage({ id, pixels: data.buffer, width, height, deitada }, [data.buffer]);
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

/** Recorta a linha do jogo, já na posição de leitura, para a pessoa conferir. */
function recorteDaLinha(canvas, r, caixa) {
  const e = r.escala || 1;
  const W = r.w / e, H = r.h / e; // tamanho já girado
  const m = caixa.h / e;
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

export async function lerCanvas(canvas) {
  let r = await lerNoTrabalhador(canvas);
  if (!r.jogos.some((j) => j.valido)) {
    const d = await lerNoTrabalhador(canvas, true);
    if (d.nota > r.nota) r = d;
  }
  if (r.jogos.length) {
    const pago = custo(r.jogos);
    let aviso = null;
    if (r.total && r.total !== pago) {
      aviso = `O recibo mostra R$ ${r.total},00 pagos, mas os jogos lidos somam R$ ${pago},00. Pode faltar um jogo nesta página.`;
    } else if (!r.total) {
      aviso = 'Não consegui confirmar o valor total do recibo. Confira se todos os jogos desta página estão na lista.';
    }
    return {
      concurso: r.concurso, aviso,
      jogos: r.jogos.map((j) => ({ dezenas: j.dezenas, revisar: !j.valido || j.confianca < 0.9, recorte: recorteDaLinha(canvas, r, j.caixa) })),
    };
  }
  const texto = await lerTexto(canvas);
  const jogos = jogosDoTexto(texto).map((dezenas) => ({ dezenas, revisar: true, recorte: null }));
  return {
    concurso: concursoDoTexto(texto), jogos,
    aviso: jogos.length ? 'Lido como texto comum. Compare as dezenas com o comprovante.' : 'Não encontrei nenhum jogo nesta página.',
  };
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
export async function lerArquivos(arquivos, { aoLer, aoAndar, cancelado = () => false }) {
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
        const texto = await textoDaPagina(pagina);
        const digitais = jogosDoTexto(texto);
        const v1 = pagina.getViewport({ scale: 1 });
        const view = pagina.getViewport({ scale: LADO_MAX / Math.max(v1.width, v1.height) });
        const canvas = novoCanvas(view.width, view.height);
        await pagina.render({ canvas, viewport: view, canvasContext: canvas.getContext('2d', { willReadFrequently: true }) }).promise;
        const lido = digitais.length
          ? { jogos: digitais.map((dezenas) => ({ dezenas, revisar: false, recorte: null })), concurso: concursoDoTexto(texto), aviso: null }
          : await lerCanvas(canvas);
        aoLer({ ...base, ...lido, imagem: miniatura(canvas) });
        canvas.width = canvas.height = 0;
        pagina.cleanup();
      } else {
        const canvas = await abrirFoto(f.a);
        aoLer({ ...base, ...(await lerCanvas(canvas)), imagem: miniatura(canvas) });
        canvas.width = canvas.height = 0;
      }
    } catch (e) {
      aoLer({ ...base, jogos: [], concurso: null, aviso: e.message || 'Não consegui ler esta página.', imagem: null });
    }
    feitas++;
    aoAndar({ feitas, total: fila.length, nome: f.a.name });
  }
}
