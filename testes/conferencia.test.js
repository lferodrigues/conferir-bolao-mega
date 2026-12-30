import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirJogo, conferirTudo, premiosDoJogo, paraTexto, deTexto, jogoValido } from '../src/comum/conferencia.js';
import { consultar, daCaixa, doEspelho, URL_CAIXA, URL_ESPELHO } from '../src/comum/resultado.js';

const S = [5, 14, 22, 36, 44, 57];

test('4 acertos é quadra, 5 é quina, 6 é sena completa', () => {
  assert.equal(conferirJogo([5, 14, 22, 36, 45, 58], S).faixa.nome, 'Quadra');
  assert.equal(conferirJogo([5, 14, 22, 36, 44, 58], S).faixa.nome, 'Quina');
  assert.equal(conferirJogo(S, S).faixa.nome, 'Sena completa');
  assert.equal(conferirJogo([5, 14, 22, 37, 45, 58], S).faixa, null);
});
test('aposta com mais dezenas ganha prêmios múltiplos', () => {
  assert.deepEqual(premiosDoJogo(7, 6), { f6: 1, f5: 6, f4: 0 });
  assert.deepEqual(premiosDoJogo(8, 5), { f6: 0, f5: 3, f4: 15 });
  assert.deepEqual(premiosDoJogo(6, 4), { f6: 0, f5: 0, f4: 1 });
});
test('soma quantidades e valores', () => {
  const r = conferirTudo([{ dezenas: S }, { dezenas: [5, 14, 22, 36, 45, 58] }, { dezenas: [1, 2, 3, 4, 6, 7] }], S, { f6: 1000, f5: 100, f4: 10 });
  assert.deepEqual(r.conta, { 4: 1, 5: 0, 6: 1 });
  assert.equal(r.premiados, 2);
  assert.equal(r.valor, 1010);
});
test('ida e volta do formato salvo', () => {
  assert.equal(paraTexto(S), '05-14-22-36-44-57');
  assert.deepEqual(deTexto('05-14-22-36-44-57'), S);
  assert.equal(jogoValido([1, 2, 3, 4, 5, 5]), false);
  assert.equal(jogoValido([1, 2, 3, 4, 5, 61]), false);
});

const caixa = (numero) => ({
  numero, dataApuracao: '15/12/2026', listaDezenas: ['28', '30', '33', '43', '51', '57'], dataProximoConcurso: '01/01/2027', numeroConcursoProximo: numero + 1,
  listaRateioPremio: [{ faixa: 1, valorPremio: 15317036.35 }, { faixa: 2, valorPremio: 58231.21 }, { faixa: 3, valorPremio: 795.2 }],
});
function simular(rotas) {
  globalThis.fetch = async (url) => {
    const v = rotas[url];
    return v ? { ok: true, json: async () => v } : { ok: false, status: 404, json: async () => ({}) };
  };
}
test('traduz a resposta da CAIXA', async () => {
  simular({ [`${URL_CAIXA}/3099`]: caixa(3099) });
  const r = await consultar(URL_CAIXA, daCaixa, 3099);
  assert.equal(r.situacao, 'sorteado');
  assert.deepEqual(r.dezenas, [28, 30, 33, 43, 51, 57]);
  assert.deepEqual(r.premios, { f6: 15317036.35, f5: 58231.21, f4: 795.2 });
});
test('concurso ainda não sorteado nunca usa o resultado anterior', async () => {
  simular({ [URL_CAIXA]: caixa(3099) });
  const r = await consultar(URL_CAIXA, daCaixa, 3100);
  assert.equal(r.situacao, 'aguardando');
  assert.equal(r.data, '01/01/2027');
  assert.equal(r.dezenas, undefined);
  // fonte que devolve o último sorteio mesmo quando se pede outro
  simular({ [`${URL_CAIXA}/3100`]: caixa(3099), [URL_CAIXA]: caixa(3099) });
  assert.equal((await consultar(URL_CAIXA, daCaixa, 3100)).situacao, 'aguardando');
});
test('traduz a fonte reserva', async () => {
  simular({ [`${URL_ESPELHO}/latest`]: { concurso: 3099, data: '15/12/2026', dezenas: ['28', '30', '33', '43', '51', '57'], premiacoes: [{ faixa: 3, valorPremio: 795.2 }], proximoConcurso: 3100, dataProximoConcurso: '01/01/2027' } });
  assert.equal((await consultar(URL_ESPELHO, doEspelho, null)).premios.f4, 795.2);
  assert.equal((await consultar(URL_ESPELHO, doEspelho, 3100)).situacao, 'aguardando');
});
