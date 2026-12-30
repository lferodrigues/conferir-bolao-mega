import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { lerRecibo } from '../src/leitor/recibo.js';
import { concursoDe, descobrir, interpretar } from '../src/leitor/interpretar.js';
import { bilhetesDoTexto, brutoDoTexto, concursosDoTexto, extraDoTexto, jogosDoTexto } from '../src/leitor/texto.js';

async function abrir(nome, { largura, giro = 0, borrar = 0 } = {}) {
  let s = sharp(new URL(`./exemplo/${nome}.png`, import.meta.url).pathname);
  if (giro) s = sharp(await s.rotate(giro, { background: '#fff' }).png().toBuffer());
  if (largura) s = s.resize(largura);
  if (borrar) s = s.blur(borrar);
  const { data, info } = await s.ensureAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
const TRES = [[3, 9, 18, 27, 40, 55], [1, 13, 22, 35, 46, 51], [6, 14, 20, 33, 48, 59]];
const dezenas = (r) => r.jogos.map((j) => j.dezenas);

test('lê os três jogos, o concurso e o valor pago', async () => {
  const r = lerRecibo(await abrir('recibo-em-pe'));
  assert.deepEqual(dezenas(r), TRES);
  assert.equal(r.concurso, 3100);
  assert.equal(r.total, 18);
  assert.equal(r.loteria, 'mega');
  assert.equal(r.confere, true);
});
test('lê recibo de cabeça para baixo', async () => {
  const r = lerRecibo(await abrir('recibo-de-cabeca-para-baixo'));
  assert.deepEqual(dezenas(r), [[8, 17, 24, 36, 41, 57]]);
  assert.equal(r.giro, 180);
});
test('aguenta imagem menor, torta e um pouco borrada', async () => {
  const r = lerRecibo(await abrir('recibo-em-pe', { largura: 1500, giro: 2.5, borrar: 0.7 }));
  assert.deepEqual(dezenas(r), TRES);
});
test('lê recibo deitado', async () => {
  const r = lerRecibo(await abrir('recibo-em-pe', { giro: 90 }), { deitada: true });
  assert.deepEqual(dezenas(r), TRES);
});

test('acha jogos em texto de comprovante e de lista', () => {
  assert.deepEqual(jogosDoTexto('Aposta A: 1 - 9 - 15 - 24 - 29 - 53'), [[1, 9, 15, 24, 29, 53]]);
  assert.deepEqual(jogosDoTexto('05 14 22 36 44 57 02 15 24 33 45 59'), [[5, 14, 22, 36, 44, 57], [2, 15, 24, 33, 45, 59]]);
  assert.deepEqual(jogosDoTexto('Jogo 3) 60, 01, 33, 12, 45, 27'), [[1, 12, 27, 33, 45, 60]]);
});
test('ignora volante em branco, telefone, data e número fora da faixa', () => {
  assert.deepEqual(jogosDoTexto('01 02 03 04 05 06 07 08 09 10\n0800 726 0101\n29/12/2026 15:53:50\n05 14 22 36 44 77'), []);
});
test('acha o concurso sem confundir com o ano', () => {
  assert.equal(concursoDe({ concursos: concursosDoTexto('Número do Concurso\n3100 01/01/2027') }, 'mega'), 3100);
  assert.equal(concursoDe({ concursos: concursosDoTexto('Concurso em 01/01/2027') }, 'mega'), null);
});

const gabarito = JSON.parse(readFileSync(new URL('./exemplo/gabarito.json', import.meta.url)));
for (const [nome, g] of Object.entries(gabarito)) {
  test(`descobre e lê recibo simulado: ${nome}`, async () => {
    const r = lerRecibo(await abrir(nome));
    assert.equal(r.loteria, g.loteria);
    assert.equal(r.concurso, g.concurso);
    assert.deepEqual(dezenas(r), g.jogos);
  });
}

const linhas = (...l) => l.map((dezenas) => ({ dezenas, confianca: 1 }));
test('o valor pago separa Mega-Sena de Dupla Sena', () => {
  const l = linhas([3, 9, 18, 27, 40, 49]);
  assert.equal(descobrir({ linhas: l, total: 6, concursos: [] }).loteria, 'mega');
  assert.equal(descobrir({ linhas: l, total: 3, concursos: [] }).loteria, 'dupla');
  assert.equal(descobrir({ linhas: l, total: 6, concursos: [420] }).loteria, 'milionaria');
});
test('jogo em várias linhas e jogos seguidos crescentes', () => {
  assert.deepEqual(interpretar({ linhas: linhas([1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 25]), total: 3.5 }, 'lotofacil').map((j) => j.dezenas.length), [15]);
  // Dois jogos em que o segundo começa acima do primeiro: o valor pago decide.
  assert.equal(interpretar({ linhas: linhas([1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]), total: 12 }, 'mega').length, 2);
  assert.equal(interpretar({ linhas: linhas([1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]), total: 5544 }, 'mega').length, 1);
});
test('comprovante digital de outras loterias', () => {
  const d = descobrir(brutoDoTexto('Lotofácil\nConcurso 3867\nAposta A: 1 - 2 - 4 - 5 - 7 - 9 - 10 - 12 - 13 - 15 - 18 - 20 - 21 - 23 - 25'));
  assert.equal(d.loteria, 'lotofacil');
  assert.equal(d.concurso, 3867);
  assert.equal(d.jogos.length, 1);
  assert.equal(descobrir(brutoDoTexto('Super Sete\n8 - 7 - 8 - 7 - 2 - 0 - 4')).loteria, 'supersete');
  assert.equal(extraDoTexto('Dia de Sorte\nMês da Sorte: Março', 'diadesorte'), 'Março');
  assert.equal(extraDoTexto('Trevos: 6 - 1', 'milionaria'), '1-6');
  assert.deepEqual(bilhetesDoTexto('Bilhete nº 033701'), ['033701']);
});
