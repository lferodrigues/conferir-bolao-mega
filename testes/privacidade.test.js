import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COOKIES, DADOS, VERSAO } from '../src/comum/privacidade.js';

const ler = (c) => readFileSync(new URL(`../${c}`, import.meta.url), 'utf8');

test('a política cita o cache que o app usa de verdade', () => {
  const cache = ler('public/sw.js').match(/CACHE = '([^']+)'/)[1];
  assert.ok(COOKIES.some((c) => c.nome === cache), `atualize COOKIES: o cache agora é ${cache}`);
});
test('todo dado tem finalidade, base legal e prazo', () => {
  for (const d of DADOS) for (const k of ['o', 'para', 'base', 'prazo']) assert.ok(d[k], `${d.o}: falta ${k}`);
  assert.match(VERSAO, /^\d{4}-\d{2}-\d{2}(\.\d+)?$/);
});
test('estatísticas nunca são tratadas como necessárias', () => {
  for (const c of COOKIES.filter((x) => /_ga|Analytics/.test(x.nome + x.quem))) assert.equal(c.necessario, false);
  assert.equal(DADOS.find((d) => /Estatísticas/.test(d.o)).necessario, false);
});
test('regras: convidado só mexe com a permissão certa', () => {
  const b = JSON.parse(ler('database.rules.json')).rules.boloes.$uid.$bolao;
  for (const p of ['adicionar', 'editar', 'remover']) assert.ok(b.jogos.$jogo['.write'].includes(`child('${p}').val() === true`));
  assert.ok(b.resultado['.write'].includes("child('editar').val() === true"));
});
