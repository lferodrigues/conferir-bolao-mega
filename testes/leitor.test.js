import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { lerRecibo, custo } from '../src/leitor/recibo.js';
import { jogosDoTexto, concursoDoTexto } from '../src/leitor/texto.js';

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
  assert.equal(custo(r.jogos), 18);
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
  assert.equal(concursoDoTexto('Número do Concurso\n3100 01/01/2027'), 3100);
  assert.equal(concursoDoTexto('Concurso em 01/01/2027'), null);
});
