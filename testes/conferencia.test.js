import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirJogo, conferirTudo, deTexto, dezenasValidas, faltaExtra, paraTexto, precoDoJogo, resumo } from '../src/comum/conferencia.js';
import { consultar, enderecoCaixa, enderecoEspelho } from '../src/comum/resultado.js';

const S = [5, 14, 22, 36, 44, 57];
const c = (lot, dezenas, r, extra = '') => conferirJogo({ dezenas, extra }, Array.isArray(r) ? { dezenas: r } : r, lot);
const ganhos = (x) => Object.fromEntries(x.premios.map((p) => [p.f, p.qtd]));

test('Mega-Sena: 4 acertos é quadra, 5 é quina, 6 é sena completa', () => {
  assert.equal(c('mega', [5, 14, 22, 36, 45, 58], S).faixa.nome, 'Quadra');
  assert.equal(c('mega', [5, 14, 22, 36, 44, 58], S).faixa.nome, 'Quina');
  assert.equal(c('mega', S, S).faixa.nome, 'Sena completa');
  assert.equal(c('mega', [5, 14, 22, 37, 45, 58], S).faixa, null);
});
test('aposta com mais números ganha prêmios múltiplos', () => {
  assert.deepEqual(ganhos(c('mega', [...S, 60], S)), { p1: 1, p2: 6 });
  assert.deepEqual(ganhos(c('mega', [5, 14, 22, 36, 44, 58, 59, 60], S)), { p2: 3, p3: 15 });
});
test('Lotofácil, Quina e Lotomania', () => {
  const q = Array.from({ length: 15 }, (_, i) => i + 1);
  assert.equal(c('lotofacil', q, [...q.slice(0, 11), 20, 21, 22, 23]).faixa.nome, '11 acertos');
  assert.equal(c('lotofacil', q, [...q.slice(0, 10), 20, 21, 22, 23, 24]).faixa, null);
  assert.equal(c('quina', [1, 2, 3, 4, 5], [1, 2, 70, 71, 72]).faixa.nome, 'Duque');
  const m = Array.from({ length: 50 }, (_, i) => i);
  assert.equal(c('lotomania', m, Array.from({ length: 20 }, (_, i) => i + 60)).faixa.f, 'p7'); // nenhum acerto também ganha
  assert.equal(c('lotomania', m, Array.from({ length: 20 }, (_, i) => i)).faixa.f, 'p1');
});
test('Dupla Sena confere os dois sorteios', () => {
  const x = c('dupla', [3, 12, 17, 25, 41, 42], { dezenas: [15, 19, 28, 41, 42, 48], dezenas2: [3, 12, 17, 25, 41, 48] });
  assert.equal(x.faixa.nome, 'Quina no 2º sorteio');
  assert.equal(x.faixa.f, 'p6');
});
test('+Milionária, Dia de Sorte e Timemania usam o extra', () => {
  const r = { dezenas: [17, 21, 26, 34, 37, 41], extra: '1-6' };
  assert.deepEqual(ganhos(c('milionaria', [17, 21, 26, 34, 37, 42], r, '1-6')), { p3: 1 });
  assert.deepEqual(ganhos(c('milionaria', [17, 21, 26, 34, 37, 42], r, '2-3')), { p4: 1 });
  assert.deepEqual(ganhos(c('milionaria', [17, 21, 3, 4, 5, 7], r, '1-3')), { p10: 1 });
  assert.equal(c('milionaria', [17, 21, 3, 4, 5, 7], r, '2-3').faixa, null);
  assert.deepEqual(ganhos(c('diadesorte', [1, 2, 3, 4, 5, 6, 7], { dezenas: [1, 2, 3, 4, 20, 21, 22], extra: 'MARÇO' }, 'Março')), { p4: 1, p5: 1 });
  assert.deepEqual(ganhos(c('timemania', [1, 2, 3, 4, 5, 6, 8, 9, 10, 11], { dezenas: [60, 61, 62, 63, 64, 65, 66], extra: 'BARRA FC /SC' }, 'Barra FC/SC')), { p6: 1 });
  assert.equal(faltaExtra({ extra: '1' }, 'milionaria'), true);
});
test('Super Sete vale a posição da coluna', () => {
  const r = [...'8787204'];
  assert.equal(c('supersete', [...'8787204'], r).faixa.nome, '7 acertos');
  assert.equal(c('supersete', [...'7878402'], r).faixa, null);
  assert.deepEqual(ganhos(c('supersete', ['89', '7', '8', '7', '2', '0', '1'], r)), { p2: 1, p3: 1 });
});
test('Loteca com duplo', () => {
  const r = Array(14).fill('1');
  assert.deepEqual(ganhos(c('loteca', ['1X', ...Array(13).fill('1')], r)), { p1: 1, p2: 1 });
  assert.deepEqual(ganhos(c('loteca', ['1X', ...Array(12).fill('1'), '2'], r)), { p2: 1 });
});
test('Loteria Federal: principais e derivados', () => {
  const r = ['033701', '079844', '007417', '080704', '069054'];
  const nome = (n) => c('federal', [n], r).faixa?.nome;
  assert.equal(nome('079844'), '2º prêmio');
  assert.equal(nome('093701'), 'Milhar do 1º prêmio');
  assert.equal(nome('012844'), 'Centena do 2º prêmio');
  assert.equal(nome('033702'), 'Aproximação do 1º prêmio');
  assert.equal(nome('012354'), 'Dezena do 5º prêmio');
  assert.equal(nome('012398'), 'Dezena vizinha do 1º prêmio');
  assert.equal(nome('012391'), 'Unidade do 1º prêmio');
  assert.equal(nome('012395'), undefined);
});
test('soma quantidades, valores e resumo', () => {
  const r = conferirTudo([{ dezenas: S }, { dezenas: [5, 14, 22, 36, 45, 58] }, { dezenas: [5, 14, 22, 36, 46, 59] }, { dezenas: [1, 2, 3, 4, 6, 7] }], { dezenas: S, premios: { p1: 1000, p2: 100, p3: 10 } });
  assert.equal(resumo(r.grupos), '1 sena e 2 quadras');
  assert.equal(r.premiados, 3);
  assert.equal(r.valor, 1020);
});
test('formato salvo, validade e preço', () => {
  assert.equal(paraTexto(S), '05-14-22-36-44-57');
  assert.deepEqual(deTexto('05-14-22-36-44-57'), S);
  assert.deepEqual(deTexto('1X-2-1', 'loteca'), ['1X', '2', '1']);
  assert.equal(dezenasValidas([1, 2, 3, 4, 5, 5]), false);
  assert.equal(dezenasValidas([1, 2, 3, 4, 5, 61]), false);
  assert.equal(dezenasValidas(Array.from({ length: 50 }, (_, i) => i), 'lotomania'), true);
  assert.equal(precoDoJogo({ dezenas: Array.from({ length: 16 }, (_, i) => i + 1) }, 'lotofacil'), 56);
  assert.equal(precoDoJogo({ dezenas: [1, 2, 3, 4, 5, 6], extra: '1-2-3' }, 'milionaria'), 18);
  assert.equal(precoDoJogo({ dezenas: ['1X', ...Array(13).fill('1')] }, 'loteca'), 4);
});

function simular(rotas) {
  globalThis.fetch = async (url) => (rotas[url] ? { ok: true, json: async () => rotas[url] } : { ok: false, status: 404, json: async () => ({}) });
}
const caixa = (numero) => ({
  numero, dataApuracao: '15/12/2026', listaDezenas: ['28', '30', '33', '43', '51', '57'], dataProximoConcurso: '01/01/2027', numeroConcursoProximo: numero + 1,
  listaRateioPremio: [{ faixa: 1, valorPremio: 15317036.35 }, { faixa: 2, valorPremio: 58231.21 }, { faixa: 3, valorPremio: 795.2 }],
});
test('traduz a resposta da CAIXA', async () => {
  simular({ [`${enderecoCaixa('mega')}/3099`]: caixa(3099) });
  const r = await consultar('caixa', 'mega', 3099);
  assert.equal(r.situacao, 'sorteado');
  assert.deepEqual(r.dezenas, [28, 30, 33, 43, 51, 57]);
  assert.deepEqual(r.premios, { p1: 15317036.35, p2: 58231.21, p3: 795.2 });
});
test('concurso ainda não sorteado nunca usa o resultado anterior', async () => {
  simular({ [enderecoCaixa('mega')]: caixa(3099) });
  const r = await consultar('caixa', 'mega', 3100);
  assert.equal(r.situacao, 'aguardando');
  assert.equal(r.data, '01/01/2027');
  assert.equal(r.dezenas, undefined);
  simular({ [`${enderecoCaixa('mega')}/3100`]: caixa(3099), [enderecoCaixa('mega')]: caixa(3099) });
  assert.equal((await consultar('caixa', 'mega', 3100)).situacao, 'aguardando');
});
test('traduz a fonte reserva nos formatos que ela usa', async () => {
  const e = (lot, corpo) => simular({ [`${enderecoEspelho(lot)}/${corpo.concurso}`]: corpo });
  e('dupla', { concurso: 3049, dezenas: ['15', '19', '28', '41', '42', '48', '03', '12', '17', '25', '41', '48'], premiacoes: [{ faixa: 6, valorPremio: 3189.09 }] });
  const d = await consultar('espelho', 'dupla', 3049);
  assert.deepEqual(d.dezenas2, [3, 12, 17, 25, 41, 48]);
  assert.equal(d.premios.p6, 3189.09);
  e('milionaria', { concurso: 419, dezenas: ['17', '21', '26', '34', '37', '41'], trevos: ['1', '6'] });
  assert.equal((await consultar('espelho', 'milionaria', 419)).extra, '1-6');
  e('supersete', { concurso: 915, dezenas: ['8', '7', '8', '7', '2', '0', '4'] });
  assert.deepEqual((await consultar('espelho', 'supersete', 915)).dezenas, [...'8787204']);
  e('timemania', { concurso: 2486, dezenas: ['07', '17', '26', '31', '47', '51', '67'], timeCoracao: 'BARRA FC /SC' });
  assert.equal((await consultar('espelho', 'timemania', 2486)).extra, 'BARRA FC /SC');
  e('federal', { concurso: 6128, dezenas: ['033701', '079844', '007417', '080704', '069054'] });
  assert.equal((await consultar('espelho', 'federal', 6128)).dezenas[0], '033701');
  e('lotomania', { concurso: 3016, dezenas: ['00', '11', '12', '14', '18', '35', '36', '37', '39', '49', '53', '58', '63', '72', '76', '91', '93', '94', '95', '97'] });
  assert.equal((await consultar('espelho', 'lotomania', 3016)).dezenas[0], 0);
  await assert.rejects(consultar('espelho', 'loteca', 1290));
});
test('Loteca pela CAIXA vira 1, X e 2; placar que falta não é inventado', async () => {
  const jogos = Array.from({ length: 14 }, (_, i) => ({ nuSequencial: i + 1, nuGolEquipeUm: i % 3 === 0 ? 2 : 1, nuGolEquipeDois: i % 3 === 2 ? 3 : 1 }));
  simular({ [`${enderecoCaixa('loteca')}/1290`]: { numero: 1290, listaResultadoEquipeEsportiva: [...jogos].reverse() } });
  assert.equal((await consultar('caixa', 'loteca', 1290)).dezenas.join(''), '1X21X21X21X21X');
  jogos[3].nuGolEquipeUm = null;
  simular({ [`${enderecoCaixa('loteca')}/1290`]: { numero: 1290, listaResultadoEquipeEsportiva: jogos } });
  await assert.rejects(consultar('caixa', 'loteca', 1290));
});
