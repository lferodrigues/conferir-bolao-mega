import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conferirTudo } from '../src/comum/conferencia.js';
import { montarRelatorio, nomeDoRelatorio } from '../src/relatorio.js';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

async function ler(b, r) {
  const c = conferirTudo(b.jogos.map((j, i) => ({ ...j, ordem: i + 1 })), r, b.loteria);
  const bytes = await montarRelatorio({ b, r, c, logo: readFileSync(new URL('../public/logo-relatorio.png', import.meta.url)), marca: readFileSync(new URL('../public/marca-relatorio.png', import.meta.url)), agora: new Date(2027, 0, 1, 11, 30) });
  const doc = await getDocument({ data: bytes, verbosity: 0 }).promise;
  const paginas = [];
  for (let i = 1; i <= doc.numPages; i++) paginas.push((await (await doc.getPage(i)).getTextContent()).items.map((x) => ({ t: x.str, x: x.transform[4], y: x.transform[5], w: x.width })));
  return { paginas, texto: paginas.flat().map((x) => x.t).join(' ').replace(/\s+/g, ' ') };
}
const fora = (paginas) => paginas.flat().filter((i) => i.t.trim() && (i.x < 39 || i.x + i.w > 556.5 || i.y < 15 || i.y > 830));

test('Mega-Sena: traz o sorteio, todos os jogos e os acertos de cada um', async () => {
  const jogos = [[1, 2, 3, 4, 5, 6], [5, 14, 22, 36, 44, 57], [5, 14, 22, 36, 50, 51], [7, 8, 9, 10, 11, 57]].map((dezenas, i) => ({ id: `j${i}`, dezenas, nome: ['Ana', '', 'João Conceição 🍀', 'Zé'][i] }));
  const r = { dezenas: [5, 14, 22, 36, 44, 57], concurso: 3100, data: '01/01/2027', fonte: 'CAIXA' };
  const { texto, paginas } = await ler({ nome: 'Bolão da Virada', loteria: 'mega', jogos }, r);
  for (const t of ['Bolão da Virada', 'Mega-Sena, concurso 3100, sorteio de 01/01/2027', '© 2027 Felipe Rodrigues. Sistema desenvolvido por Felipe Rodrigues.', 'feliperodrigues.net', 'Números sorteados', '05 14 22 36 44 57', 'Deu 1 sena e 1 quadra.', '4 jogos conferidos, 2 premiados.', 'Ana', 'Jogo 2', 'João Conceição', 'Zé', 'Sena completa', '6 acertos', 'Quadra', '4 acertos', '1 acerto', '1 acerto: 2 jogos', 'Página 1 de 1']) assert.ok(texto.includes(t), t);
  assert.deepEqual(fora(paginas), []);
});
test('bolão grande: nenhum jogo se perde na troca de página', async () => {
  const jogos = Array.from({ length: 180 }, (_, i) => ({ id: `j${i}`, nome: `Pessoa ${String(i + 1).padStart(3, '0')}`, dezenas: [1, 2, 3, 4, 5, 6].map((n) => n + (i % 50)) }));
  const { texto, paginas } = await ler({ nome: 'Grande', loteria: 'mega', jogos }, { dezenas: [1, 2, 3, 20, 30, 40], fonte: 'digitado' });
  for (const j of jogos) assert.ok(texto.includes(j.nome), j.nome);
  assert.ok(paginas.length > 4);
  for (const pg of paginas) assert.ok(pg.some((x) => x.t === 'Acertos'), 'cabeçalho repetido');
  for (const pg of paginas) assert.ok(pg.some((x) => x.t.startsWith('© ')), 'copyright em toda página');
  assert.doesNotMatch(texto, /digitado|Fonte:/);
  assert.deepEqual(fora(paginas), []);
});
test('todas as loterias cabem na página', async () => {
  const seq = (n, a = 1) => Array.from({ length: n }, (_, i) => a + i);
  const longo = 'Maria Aparecida dos Santos Albuquerque Cavalcanti de Vasconcelos';
  const casos = {
    mega: [[seq(20)], { dezenas: seq(6) }], lotofacil: [[seq(15), seq(20)], { dezenas: seq(15) }], quina: [[seq(15)], { dezenas: seq(5) }], lotomania: [[seq(50, 0)], { dezenas: seq(20, 0) }],
    dupla: [[seq(15)], { dezenas: seq(6), dezenas2: seq(6, 20) }], timemania: [[seq(10)], { dezenas: seq(7), extra: 'Atlético Mineiro/MG' }, 'Atlético Mineiro/MG'], diadesorte: [[seq(15)], { dezenas: seq(7), extra: 'Março' }, 'Março'],
    supersete: [[['012', '1', '2', '345', '4', '5', '6']], { dezenas: ['0', '1', '2', '3', '4', '5', '6'] }], milionaria: [[seq(12)], { dezenas: seq(6), extra: '1-6' }, '1-2-3-4-5-6'],
    loteca: [[Array(14).fill('1X2')], { dezenas: Array(14).fill('X') }], federal: [[['033701'], ['000001']], { dezenas: ['033701', '045123', '011222', '098765', '054321'] }],
  };
  for (const [lot, [ds, r, extra]] of Object.entries(casos)) {
    const { texto, paginas } = await ler({ nome: longo, loteria: lot, jogos: ds.map((dezenas, i) => ({ id: `j${i}`, dezenas, nome: longo, extra })) }, { ...r, fonte: 'CAIXA' });
    assert.deepEqual(fora(paginas), [], lot);
    assert.doesNotMatch(texto, /undefined|NaN|null|\[object/, lot);
  }
});
test('botão do visitante: o PDF leva o link, e só quando pedido', async () => {
  const b = { nome: 'B', loteria: 'mega', expiraEm: Date.UTC(2027, 2, 31, 15), jogos: [{ id: 'j', dezenas: [1, 2, 3, 4, 5, 6], ordem: 1 }] }, r = { dezenas: [1, 2, 3, 4, 50, 60], fonte: 'CAIXA' };
  const link = `https://exemplo.test/v/${'a'.repeat(22)}`, c = conferirTudo(b.jogos, r, 'mega');
  const abrir = async (x) => { const pg = await (await getDocument({ data: await montarRelatorio({ b, r, c, link: x }), verbosity: 0 }).promise).getPage(1); return [(await pg.getAnnotations()).map((a) => a.url), (await pg.getTextContent()).items.map((i) => i.str).join(' ')]; };
  const [urls, texto] = await abrir(link);
  assert.deepEqual(urls, [link, 'https://feliperodrigues.net/']);
  assert.match(texto, /Ver este bolão na internet.*até 31\/03\/2027.*exemplo\.test/s);
  assert.deepEqual((await abrir(''))[0], ['https://feliperodrigues.net/']);
});
test('nome do arquivo é seguro', () => {
  assert.equal(nomeDoRelatorio({ nome: 'Bolão / da "Firma" nº 1' }, { concurso: 3100 }), 'relatorio-bolao-da-firma-n-1-concurso-3100.pdf');
  assert.equal(nomeDoRelatorio({ nome: '🍀' }, {}), 'relatorio-bolao.pdf');
});
