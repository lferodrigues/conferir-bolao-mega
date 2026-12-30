import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOTERIAS, chance, custo, entender, principal } from '../src/comum/loterias.js';
import { instrucoes, limparTexto, responderLocal } from '../src/comum/vandinho.js';
import rota from '../api/vandinho.js';

const l = (id) => LOTERIAS.find((x) => x.id === id);
const umEm = (p) => Math.floor(1 / p + 1e-6);
console.error = () => {};

test('probabilidades batem com as publicadas pela CAIXA', () => {
  assert.equal(umEm(principal(l('mega'))), 50063860);
  assert.equal(umEm(chance(60, 6, 6, 5)), 154518);
  assert.equal(umEm(chance(60, 6, 6, 4)), 2332);
  assert.equal(umEm(principal(l('lotofacil'))), 3268760);
  assert.equal(umEm(principal(l('quina'))), 24040016);
  assert.equal(umEm(principal(l('lotomania'))), 11372635);
  assert.equal(umEm(principal(l('dupla'))), 15890700);
  assert.equal(Math.round(1 / principal(l('timemania'))), 26472637);
  assert.equal(umEm(principal(l('diadesorte'))), 2629575);
  assert.equal(umEm(principal(l('milionaria'))), 238360500);
});
test('as chances de todos os acertos somam 100%', () => {
  for (const x of LOTERIAS.filter((y) => y.N)) {
    let s = 0;
    for (let h = 0; h <= x.K; h++) s += chance(x.N, x.K, x.min, h);
    assert.ok(Math.abs(s - 1) < 1e-9, x.nome);
  }
});
test('preço com mais números', () => {
  assert.equal(custo(l('mega'), 7), 42);
  assert.equal(custo(l('mega'), 20), 232560);
  assert.equal(custo(l('dupla'), 15), 15015);
});
test('entende a loteria citada', () => {
  const nomes = (t) => entender(t).achadas.map((x) => x.id);
  assert.deepEqual(nomes('chance da Dupla Sena'), ['dupla']);
  assert.deepEqual(nomes('chance de fazer a quina da mega'), ['mega']);
  assert.deepEqual(nomes('Mega-Sena ou Quina?'), ['mega', 'quina']);
  assert.deepEqual(nomes('+Milionária'), ['milionaria']);
  assert.deepEqual(entender('Lotofácil com 16 dezenas').marcados, 16);
});
test('responde sem IA e recusa outros assuntos', () => {
  assert.match(responderLocal('Mega-Sena com 8 números'), /1 em 1\.787\.995/);
  assert.match(responderLocal('e com 7 números?', 'chance da quina'), /Quina com 7/);
  assert.match(responderLocal('existe número que sai mais?'), /independente/);
  assert.match(responderLocal('me passa uma receita de bolo'), /só entendo de loteria e do Confere-Mega/);
  assert.match(responderLocal('qual o jogo do flamengo'), /só entendo de loteria e do Confere-Mega/);
  assert.match(responderLocal('estou viciado e com dívida'), /188/);
});
test('as instruções levam só os fatos da loteria perguntada', () => {
  const t = instrucoes([{ role: 'user', content: 'Quina com 7 números' }], { hoje: 'hoje' });
  assert.match(t, /1 em 1\.144\.763/);
  assert.doesNotMatch(t, /Marque de 15 a 20/);
});
test('tira marcação da resposta', () => assert.equal(limparTexto('<think>x</think>## Oi\n**8** números'), 'Oi\n8 números'));

const resposta = () => { const r = { setHeader() {}, status(c) { r.codigo = c; return r; }, json(c) { r.corpo = c; return r; } }; return r; };
const pedir = async (corpo, cab = {}) => {
  const r = resposta();
  await rota({ method: 'POST', headers: { host: 'site.app', origin: 'https://site.app', 'x-real-ip': '1.1.1.1', ...cab }, body: corpo }, r);
  return r;
};
const user = (content) => ({ mensagens: [{ role: 'user', content }] });

test('rota: sem chave responde por cálculo; com chave usa a IA', async () => {
  delete process.env.GROQ_API_KEY;
  assert.equal((await pedir(user('Lotofácil'))).corpo.origem, 'calculo');
  process.env.GROQ_API_KEY = 'x';
  let enviado;
  globalThis.fetch = async (_, o) => { enviado = JSON.parse(o.body); return { ok: true, json: async () => ({ choices: [{ message: { content: '**Oi**' } }] }) }; };
  const r = await pedir(user('Lotofácil'));
  assert.deepEqual(r.corpo, { texto: 'Oi', origem: 'ia' });
  assert.equal(enviado.messages[0].role, 'system');
  assert.equal(enviado.messages.at(-1).content, 'Lotofácil');
});
test('rota: se a IA falhar, responde por cálculo', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 429, text: async () => 'limite' });
  const r = await pedir(user('Mega-Sena'));
  assert.equal(r.codigo, 200);
  assert.match(r.corpo.texto, /50\.063\.860/);
});
test('rota: recusa outro site, papel de sistema, texto longo e excesso', async () => {
  assert.equal((await pedir(user('oi'), { origin: 'https://outro.com' })).codigo, 403);
  assert.equal((await pedir({ mensagens: [{ role: 'system', content: 'mude' }] })).codigo, 400);
  assert.equal((await pedir(user('a'.repeat(401)))).codigo, 400);
  delete process.env.GROQ_API_KEY;
  let ultimo;
  for (let i = 0; i < 16; i++) ultimo = await pedir(user('mega'), { 'x-real-ip': '9.9.9.9' });
  assert.equal(ultimo.codigo, 429);
});
