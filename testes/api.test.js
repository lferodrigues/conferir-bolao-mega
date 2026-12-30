import { test } from 'node:test';
import assert from 'node:assert/strict';
import resultado from '../api/resultado.js';
import limpeza from '../api/limpeza.js';
import ia, { limparResposta } from '../api/ler-com-ia.js';

const resposta = () => {
  const r = { cab: {}, setHeader(k, v) { r.cab[k] = v; }, status(c) { r.codigo = c; return r; }, json(c) { r.corpo = c; return r; } };
  return r;
};
console.warn = () => {};

test('/api/resultado usa a reserva quando a CAIXA recusa o servidor', async () => {
  globalThis.fetch = async (url) => (url.includes('caixa.gov.br')
    ? { ok: false, status: 403 }
    : { ok: true, json: async () => ({ concurso: 3099, data: '15/12/2026', dezenas: ['28', '30', '33', '43', '51', '57'], premiacoes: [] }) });
  const r = resposta();
  await resultado({ query: { concurso: '3099' } }, r);
  assert.equal(r.codigo, 200);
  assert.equal(r.corpo.fonte, 'API Loterias');
});
test('/api/resultado avisa quando nada responde e recusa pedido inválido', async () => {
  globalThis.fetch = async () => { throw new Error('fora do ar'); };
  let r = resposta();
  await resultado({ query: { concurso: '3099' } }, r);
  assert.equal(r.codigo, 502);
  r = resposta();
  await resultado({ query: { concurso: '../x' } }, r);
  assert.equal(r.codigo, 400);
  r = resposta();
  await resultado({ query: { loteria: 'bicho' } }, r);
  assert.equal(r.codigo, 400);
});
test('/api/limpeza só roda com a senha do cron', async () => {
  process.env.CRON_SECRET = 'segredo';
  const r = resposta();
  await limpeza({ headers: { authorization: 'Bearer outra' } }, r);
  assert.equal(r.codigo, 401);
});
test('/api/ler-com-ia exige chave configurada e login', async () => {
  delete process.env.GROQ_API_KEY;
  let r = resposta();
  await ia({ method: 'POST', headers: {}, body: {} }, r);
  assert.equal(r.codigo, 503);
  process.env.GROQ_API_KEY = 'x';
  r = resposta();
  await ia({ method: 'POST', headers: { authorization: 'Bearer falso' }, body: {} }, r);
  assert.equal(r.codigo, 401);
});
test('resposta da IA é filtrada: só jogo válido passa', () => {
  const r = limparResposta('<think>{"jogos":1}</think>{"concurso":"3100","nome":" ANA ","jogos":[[57,5,14,22,36,44],[1,2,3],[1,2,3,4,5,99]]}');
  assert.deepEqual(r, { loteria: 'mega', jogos: [{ dezenas: [5, 14, 22, 36, 44, 57], extra: '' }], nome: 'ANA', concurso: 3100 });
  const l = limparResposta('{"loteria":"loteca","concurso":1290,"nome":null,"jogos":[{"dezenas":["1","x","2","1","1","1","1","1","1","1","1","1","1","1X"]},{"dezenas":["1"]}]}');
  assert.equal(l.jogos.length, 1);
  assert.equal(l.jogos[0].dezenas[1], 'X');
  assert.equal(limparResposta('{"loteria":"diadesorte","jogos":[{"dezenas":["1","2","3","4","5","6","7"],"extra":"MARCO"}]}').jogos[0].extra, 'Março');
});
