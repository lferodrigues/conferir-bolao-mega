// Relatório da conferência em PDF: todos os jogos, os números sorteados e os acertos.
// Montado no aparelho da pessoa; nada é enviado. Este arquivo só é baixado quando
// alguém pede o relatório.
import { PDFDocument, PDFHexString, PDFString, StandardFonts, rgb } from 'pdf-lib';
import { dd, resumo, trevos } from './comum/conferencia.js';
import { loteria, reais, semAcento } from './comum/loterias.js';

const A4 = [595.28, 841.89];
const M = 40; // margem
const FIM = 78; // espaço do rodapé
const COL = { n: M, quem: M + 30, numeros: M + 158, acertos: M + 420 };
const DIR = A4[0] - M;
const AZUL = rgb(0.02, 0.17, 0.66), TEXTO = rgb(0.04, 0.07, 0.2), SUAVE = rgb(0.32, 0.37, 0.5), LINHA = rgb(0.82, 0.85, 0.92), FUNDO = rgb(0.95, 0.965, 1), BRANCO = rgb(1, 1, 1);

const ROTULO = { trevos: 'Trevos', mes: 'Mês da Sorte', time: 'Time do Coração' };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export function nomeDoRelatorio(b, r) {
  const nome = semAcento(b.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'bolao';
  return `relatorio-${nome}${r.concurso ? `-concurso-${r.concurso}` : ''}.pdf`;
}

/** Tamanho de cada número, conforme a loteria e quantos cabem na coluna. */
function medida(l, qtd) {
  if (l.tipo === 'bilhete') return { w: 52, h: 18, t: 11 };
  if (l.tipo === 'palpites') return { w: 34, h: 25, t: 9.5 };
  if (l.tipo === 'colunas') return { w: 32, h: 18, t: 10 };
  return qtd > 12 ? { w: 16.6, h: 16, t: 8.5 } : { w: 21, h: 19, t: 10.5 };
}

/**
 * b: o bolão; r: o resultado; c: conferirTudo(jogos com "ordem", r, loteria);
 * logo e marca: PNG em bytes, opcionais; link: endereço do visitante, opcional; agora: data de emissão.
 */
export async function montarRelatorio({ b, r, c, logo, marca, link = '', agora = new Date() }) {
  const l = loteria(b.loteria);
  const doc = await PDFDocument.create();
  const normal = await doc.embedFont(StandardFonts.Helvetica), forte = await doc.embedFont(StandardFonts.HelveticaBold);
  const imagem = logo ? await doc.embedPng(logo).catch(() => null) : null;

  const assinatura = marca ? await doc.embedPng(marca).catch(() => null) : null;

  // As fontes padrão do PDF não têm emoji nem outros alfabetos: o que não existe sai.
  const conhecidas = new Set(normal.getCharacterSet());
  const limpo = (t) => [...String(t ?? '').normalize('NFC')].filter((x) => conhecidas.has(x.codePointAt(0))).join('').replace(/\s+/g, ' ').trim();
  const titulo = limpo(b.nome) || 'Bolão';
  doc.setTitle(`Relatório de conferência: ${titulo}`); doc.setLanguage('pt-BR'); doc.setCreator('Confere-Mega'); doc.setProducer('Confere-Mega'); doc.setCreationDate(agora);

  let p, y; // página atual e posição, de cima para baixo
  const escrever = (t, x, yy, { f = normal, s = 10, cor = TEXTO } = {}) => p.drawText(t, { x, y: yy, size: s, font: f, color: cor });
  const largura = (t, f, s) => f.widthOfTextAtSize(t, s);

  function quebrar(t, f, s, max, linhas = 99) {
    const saida = [];
    let atual = '';
    for (let palavra of limpo(t).split(' ')) {
      while (largura(palavra, f, s) > max) { // palavra maior que a coluna: corta
        let k = palavra.length - 1;
        while (k > 1 && largura(palavra.slice(0, k), f, s) > max) k--;
        if (atual) { saida.push(atual); atual = ''; }
        saida.push(palavra.slice(0, k)); palavra = palavra.slice(k);
      }
      const junto = atual ? `${atual} ${palavra}` : palavra;
      if (largura(junto, f, s) <= max) atual = junto; else { saida.push(atual); atual = palavra; }
    }
    if (atual) saida.push(atual);
    if (saida.length <= linhas) return saida;
    const ultima = saida.slice(0, linhas);
    let fim = ultima[linhas - 1];
    while (fim && largura(`${fim}…`, f, s) > max) fim = fim.slice(0, -1);
    ultima[linhas - 1] = `${fim.trimEnd()}…`;
    return ultima;
  }

  /** Área clicável da página atual. */
  const endereco = (url, nome, area) => p.node.addAnnot(doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: area, Border: [0, 0, 0], Contents: PDFHexString.fromText(nome), A: { S: 'URI', URI: PDFString.of(url) } })));

  function novaPagina() {
    p = doc.addPage(A4);
    y = A4[1] - M;
  }
  function cabecalhoTabela() {
    p.drawRectangle({ x: M, y: y - 20, width: DIR - M, height: 20, color: AZUL });
    for (const [t, x] of [['Nº', COL.n + 7], ['Nome', COL.quem], [l.tipo === 'bilhete' ? 'Bilhete' : l.tipo === 'palpites' ? 'Palpites' : 'Números', COL.numeros], [l.tipo === 'bilhete' ? 'Resultado' : 'Acertos', COL.acertos]]) escrever(t, x, y - 14, { f: forte, s: 9.5, cor: BRANCO });
    y -= 20;
  }

  /** Números em linha, quebrando na largura. Acerto sai em fundo cheio, para ler também em preto e branco. */
  function numeros(lista, certas, x0, max, m) {
    const por = Math.max(1, Math.floor(max / m.w)), s = new Set(certas);
    lista.forEach((n, i) => {
      const x = x0 + (i % por) * m.w, base = y - Math.floor(i / por) * m.h - m.t - 3, t = String(dd(n)), certo = s.has(i);
      const alto = l.tipo === 'palpites' ? 9 : 0;
      if (alto) escrever(String(i + 1), x, base + 2, { s: 6.5, cor: SUAVE });
      const w = largura(t, forte, m.t), meio = x + (m.w - 4) / 2;
      if (certo) {
        const r0 = m.t * 0.76, larg = Math.max(0, w - r0 * 1.2) / 2, cy = base - alto + m.t * 0.36;
        if (larg) p.drawRectangle({ x: meio - larg, y: cy - r0, width: larg * 2, height: r0 * 2, color: AZUL });
        for (const k of larg ? [-larg, larg] : [0]) p.drawCircle({ x: meio + k, y: cy, size: r0, color: AZUL });
      }
      escrever(t, meio - w / 2, base - alto, { f: certo ? forte : normal, s: m.t, cor: certo ? BRANCO : TEXTO });
    });
    return Math.ceil(lista.length / por) * m.h;
  }

  function sorteio(rotulo, lista) {
    if (rotulo) { escrever(rotulo, M + 16, y - 10, { s: 9.5, cor: SUAVE }); y -= 16; }
    const bilhete = l.tipo === 'bilhete', palpite = l.tipo === 'palpites';
    const w = bilhete ? 96 : palpite ? 34 : 31, por = Math.floor((DIR - M - 32) / w);
    lista.forEach((n, i) => {
      const x = M + 16 + (i % por) * w, cy = y - 15 - Math.floor(i / por) * (palpite ? 40 : 32), t = String(dd(n));
      if (bilhete) { escrever(`${i + 1}º prêmio`, x, cy + 5, { s: 8, cor: SUAVE }); escrever(t, x, cy - 10, { f: forte, s: 14, cor: AZUL }); return; }
      p.drawCircle({ x: x + 13, y: cy, size: 13, color: AZUL });
      escrever(t, x + 13 - largura(t, forte, 12) / 2, cy - 4.3, { f: forte, s: 12, cor: BRANCO });
      if (palpite) escrever(`Jogo ${i + 1}`, x + 13 - largura(`Jogo ${i + 1}`, normal, 6.5) / 2, cy - 21, { s: 6.5, cor: SUAVE });
    });
    y -= Math.ceil(lista.length / por) * (palpite ? 40 : 32) + 4;
  }

  // --- primeira página: título, sorteio e resumo
  novaPagina();
  let larguraTitulo = DIR - M;
  if (imagem) {
    const w = 104, h = (imagem.height / imagem.width) * w;
    p.drawImage(imagem, { x: DIR - w, y: y - h + 6, width: w, height: h });
    larguraTitulo -= w + 20;
  }
  escrever('Relatório de conferência', M, y - 10, { s: 11, cor: SUAVE });
  y -= 34;
  for (const t of quebrar(titulo, forte, 19, larguraTitulo, 2)) { escrever(t, M, y, { f: forte, s: 19, cor: AZUL }); y -= 23; }
  escrever(limpo(`${l.nome}${r.concurso ? `, concurso ${r.concurso}` : ''}${r.data ? `, sorteio de ${r.data}` : ''}`), M, y + 2, { s: 11.5 });
  y -= 24;

  const linhasCaixa = (lista) => Math.ceil(lista.length / Math.floor((DIR - M - 32) / (l.tipo === 'bilhete' ? 96 : l.tipo === 'palpites' ? 34 : 31)));
  const altoLinha = l.tipo === 'palpites' ? 40 : 32;
  const altura = 38 + linhasCaixa(r.dezenas) * altoLinha + (r.dezenas2 ? 36 + linhasCaixa(r.dezenas2) * altoLinha : 0) + (r.extra ? 20 : 0);
  p.drawRectangle({ x: M, y: y - altura, width: DIR - M, height: altura, color: FUNDO, borderColor: LINHA, borderWidth: 1 });
  escrever(l.tipo === 'bilhete' ? 'Bilhetes sorteados' : l.tipo === 'palpites' ? 'Resultado dos jogos' : 'Números sorteados', M + 16, y - 18, { f: forte, s: 12 });
  const baseCaixa = y - altura;
  y -= 30;
  sorteio(r.dezenas2 ? '1º sorteio' : '', r.dezenas);
  if (r.dezenas2) sorteio('2º sorteio', r.dezenas2);
  if (r.extra) escrever(limpo(`${ROTULO[l.campo] || 'Extra'}: ${l.campo === 'trevos' ? trevos(r.extra).join(' e ') : r.extra}`), M + 16, y - 8, { f: forte, s: 11 });
  y = baseCaixa - 26;

  const total = c.lista.length;
  escrever(c.premiados ? `Deu ${resumo(c.grupos)}.` : 'Nenhum jogo premiado.', M, y, { f: forte, s: 13 });
  y -= 17;
  const frases = [`${plural(total, 'jogo conferido', 'jogos conferidos')}${c.premiados ? `, ${plural(c.premiados, 'premiado', 'premiados')}` : ''}.`];
  if (c.premiados && c.valor) frases.push(`Pelos valores divulgados, ${reais(c.valor)} no total. Confirme na lotérica.`);
  for (const t of quebrar(frases.join(' '), normal, 10, DIR - M)) { escrever(t, M, y, { s: 10 }); y -= 14; }
  if (l.tipo !== 'bilhete') {
    const conta = new Map();
    for (const j of c.lista) conta.set(j.acertos, (conta.get(j.acertos) || 0) + 1);
    const t = [...conta].sort((x, z) => z[0] - x[0]).map(([a, n]) => `${plural(a, 'acerto', 'acertos')}: ${plural(n, 'jogo', 'jogos')}`).join('   |   ');
    for (const x of quebrar(t, normal, 10, DIR - M)) { escrever(x, M, y, { s: 10, cor: SUAVE }); y -= 14; }
  }
  if (l.id === 'dupla') { escrever('Nos jogos abaixo, estão marcados os acertos do sorteio em que o jogo foi melhor.', M, y, { s: 9, cor: SUAVE }); y -= 14; }
  if (link) {
    // Botão de verdade: o PDF abre o endereço no navegador.
    const t = 'Ver este bolão na internet', w = largura(t, forte, 11) + 32, h = 28, x = M;
    y -= 30;
    for (const k of [0, w - h]) p.drawCircle({ x: x + h / 2 + k, y: y + h / 2, size: h / 2, color: AZUL });
    p.drawRectangle({ x: x + h / 2, y, width: w - h, height: h, color: AZUL });
    escrever(t, x + 16, y + 10, { f: forte, s: 11, cor: BRANCO });
    const validade = b.expiraEm ? ` até ${new Date(b.expiraEm).toLocaleDateString('pt-BR')}` : '';
    escrever(`Abre sem login, como visitante${validade && `,${validade}`}.`, x + w + 12, y + 16, { s: 9, cor: SUAVE });
    let s = 9;
    while (s > 5 && largura(link, normal, s) > DIR - (x + w + 12)) s -= 0.5;
    escrever(limpo(link), x + w + 12, y + 4, { s, cor: AZUL });
    endereco(link, t, [x, y, DIR, y + h]);
    y -= 12;
  }
  y -= 8;

  // --- todos os jogos
  cabecalhoTabela();
  const ordenados = [...c.lista].sort((a, z) => a.posicao - z.posicao || z.acertos - a.acertos || a.ordem - z.ordem);
  const larguraNumeros = COL.acertos - COL.numeros - 8, larguraAcertos = DIR - COL.acertos - 6;
  for (const j of ordenados) {
    const m = medida(l, j.dezenas.length), por = Math.max(1, Math.floor(larguraNumeros / m.w));
    const nome = quebrar(limpo(j.nome) || `Jogo ${j.ordem}`, normal, 10, COL.numeros - COL.quem - 10, 3);
    const extras = j.extra ? quebrar(l.campo === 'trevos'
      ? `Trevos: ${trevos(j.extra).join(', ')}${j.nota ? ` (${j.nota.replace(/^(\d+) (trevos?)$/, (_, n) => plural(Number(n), 'certo', 'certos'))})` : ''}`
      : `${l.campo === 'mes' ? 'Mês' : 'Time'}: ${j.extra}${j.extraCerto ? ' (acertou)' : ''}`, normal, 9, larguraNumeros) : [];
    const premios = j.premios.map((x, i) => ({ t: i ? `+ ${x.qtd}x ${x.nome}` : x.nome, f: i ? normal : forte, s: i ? 8.5 : 10 }));
    const conta = l.tipo === 'bilhete' ? (j.faixa ? '' : 'Sem prêmio') : plural(j.acertos, 'acerto', 'acertos');
    const textos = [
      ...(l.id === 'dupla' ? j.nota.split(', ').map((t) => ({ t, f: normal, s: 10 })) : conta && !premios.some((x) => x.t === conta) ? [{ t: conta, f: j.faixa ? forte : normal, s: 10 }] : []), ...premios,
    ].flatMap((x) => quebrar(x.t, x.f, x.s, larguraAcertos).map((t) => ({ ...x, t })));
    const alto = Math.max(Math.ceil(j.dezenas.length / por) * m.h + extras.length * 12, nome.length * 12.5, textos.length * 12.5) + 10;

    if (y - alto < FIM) { novaPagina(); cabecalhoTabela(); }
    if (j.faixa) p.drawRectangle({ x: M, y: y - alto, width: DIR - M, height: alto - 0.8, color: FUNDO });
    y -= 4;
    escrever(String(j.ordem), COL.n + 7, y - 12, { s: 10, cor: SUAVE });
    nome.forEach((t, i) => escrever(t, COL.quem, y - 12 - i * 12.5, { s: 10, f: j.faixa ? forte : normal }));
    const usado = numeros(j.dezenas, j.certas, COL.numeros, larguraNumeros, m);
    extras.forEach((t, i) => escrever(t, COL.numeros + 2, y - usado - 9 - i * 12, { s: 9, cor: SUAVE }));
    textos.forEach((x, i) => escrever(x.t, COL.acertos, y - 12 - i * 12.5, { f: x.f, s: x.s }));
    y -= alto - 4;
    p.drawLine({ start: { x: M, y }, end: { x: DIR, y }, thickness: 0.7, color: LINHA });
  }

  // --- rodapé em todas as páginas
  const paginas = doc.getPages();
  const quando = agora.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).replace(',', ' às');
  paginas.forEach((pg, i) => {
    p = pg;
    p.drawLine({ start: { x: M, y: 66 }, end: { x: DIR, y: 66 }, thickness: 0.7, color: LINHA });
    let x = M;
    if (assinatura) {
      const w = 74, h = (assinatura.height / assinatura.width) * w;
      p.drawImage(assinatura, { x, y: 59 - h, width: w, height: h });
      x += w + 14;
    }
    escrever(`© ${agora.getFullYear()} Felipe Rodrigues. Sistema desenvolvido por Felipe Rodrigues.`, x, 50, { f: forte, s: 8.5 });
    const site = 'feliperodrigues.net', w = largura(site, forte, 8.5);
    escrever(site, x, 38, { f: forte, s: 8.5, cor: AZUL });
    p.drawLine({ start: { x, y: 36.4 }, end: { x: x + w, y: 36.4 }, thickness: 0.6, color: AZUL });
    endereco(`https://${site}`, 'Site de Felipe Rodrigues', [x - 2, 33, x + w + 2, 47]);
    escrever(limpo(`Gerado em ${quando}. Este relatório não é comprovante: só o recibo da aposta vale para receber o prêmio.`), x, 25, { s: 7.5, cor: SUAVE });
    const t = `Página ${i + 1} de ${paginas.length}`;
    escrever(t, DIR - largura(t, normal, 8.5), 50, { s: 8.5, cor: SUAVE });
  });
  return doc.save();
}

export async function baixarRelatorio(dados) {
  const [logo, marca] = await Promise.all(['/logo-relatorio.png', '/marca-relatorio.png'].map((x) => fetch(x).then((y) => (y.ok ? y.arrayBuffer() : null)).catch(() => null)));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([await montarRelatorio({ ...dados, logo, marca })], { type: 'application/pdf' }));
  a.download = nomeDoRelatorio(dados.b, dados.r);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
