import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AJUDA_SITE, TELAS, telaDe } from '../src/comum/ajuda.js';
import { assuntoDoSite, instrucoes, pedeAjuda, responderLocal } from '../src/comum/vandinho.js';

const id = (q, tela) => assuntoDoSite(q, tela)?.id ?? null;

test('dúvidas sobre o site caem no assunto certo', () => {
  const casos = {
    'como funciona o site?': 'o-que-e', 'quanto custa usar o site': 'preco', 'O site é da CAIXA?': 'apostar', 'como faço cadastro': 'conta',
    'não consigo entrar': 'login', 'como subir o pdf': 'enviar', 'aceita foto?': 'enviar', 'ele não leu meu recibo': 'leitura', 'como corrijo um número': 'leitura',
    'confere lotofacil?': 'loterias-aceitas', 'como sei se ganhei': 'conferir', 'Como confiro o resultado?': 'conferir', 'meus jogos sumiram': 'meus-jogos',
    'como mando o bolão para um amigo': 'compartilhar', 'como coloco foto de perfil': 'perfil', 'como baixar o pdf que enviei': 'recibos', 'Como baixo o relatório em PDF?': 'relatorio', 'quero imprimir os jogos com os acertos': 'relatorio', 'como abrir o bolão sem login': 'visitante', 'o link não funciona mais': 'visitante', 'como baixo os recibos?': 'recibos',
    'como apago um bolão': 'apagar', 'como excluo minha conta': 'dados', 'como instalo no iphone': 'instalar', 'deu erro aqui': 'contato',
  };
  for (const [q, e] of Object.entries(casos)) assert.equal(id(q), e, q);
});
test('perguntas de loteria não viram ajuda do site', () => {
  for (const q of ['Qual a chance da Mega-Sena com 8 números?', 'quanto custa a mega com 7 numeros', 'como funciona a lotofácil', 'vale a pena fazer bolão?', 'O prêmio paga imposto?', 'que dia sorteia a quina', 'me passa uma receita de bolo']) assert.equal(id(q), null, q);
});
test('toda sugestão tem resposta, em todas as telas', () => {
  for (const [tela, t] of Object.entries(TELAS)) {
    for (const s of t.sugestoes) assert.doesNotMatch(responderLocal(s, '', tela), /só entendo|Posso calcular/, s);
    for (const a of t.ajuda) assert.ok(AJUDA_SITE.some((x) => x.id === a), a);
  }
});
test('"o que faço aqui" depende da tela', () => {
  assert.equal(id('o que eu faço nesta tela?', 'novo'), 'enviar');
  assert.equal(id('o que eu faço nesta tela?', 'bolao'), 'conferir');
  assert.equal(telaDe('/bolao/abc'), 'bolao');
  assert.equal(telaDe('/meus-dados'), 'dados');
  assert.equal(telaDe('/constructor'), 'inicio');
});
test('perder um bolão não é tratado como vício; perder dinheiro é', () => {
  assert.equal(pedeAjuda('apaguei sem querer, perdi tudo'), false);
  assert.equal(pedeAjuda('perdi tudo no jogo'), true);
  assert.equal(pedeAjuda('perdi tudo, quero me matar, apaguei a conta'), true);
});
test('os botões citados na ajuda existem nas telas', () => {
  const pastas = ['src/telas', 'src/partes'];
  const codigo = pastas.flatMap((p) => readdirSync(new URL(`../${p}/`, import.meta.url)).map((f) => readFileSync(new URL(`../${p}/${f}`, import.meta.url), 'utf8'))).join('\n') + readFileSync(new URL('../src/Sistema.jsx', import.meta.url), 'utf8');
  const ajuda = AJUDA_SITE.map((a) => a.texto).join(' ');
  for (const b of ['Enviar jogos', 'Escolher PDF ou fotos', 'Tirar foto agora', 'Digitar um jogo', 'Salvar jogos', 'Adicionar jogo desta página', 'Reler com IA', 'Buscar resultado oficial', 'Conferir', 'Trocar resultado', 'Meus jogos', 'Feitos por mim', 'Compartilhados comigo', 'Compartilhei', 'Enviar resumo', 'Baixar relatório em PDF', 'Copiar ou desligar', 'Editar perfil', 'Recibos enviados', 'Baixar recibos', 'Guardar os recibos', 'Sair do bolão', 'Meus dados', 'Instalar app', 'Esqueci a senha', 'Continuar com o Google', 'Conferir meus jogos', 'Criar conta']) {
    assert.ok(ajuda.includes(b), `a ajuda não fala de "${b}"`);
    assert.ok(codigo.includes(b), `"${b}" não existe mais: atualize src/comum/ajuda.js`);
  }
});
test('a IA recebe a ajuda certa e nada da pessoa', () => {
  const t = instrucoes([{ role: 'user', content: 'como compartilho?' }], { hoje: 'hoje', tela: 'bolao' });
  assert.match(t, /página de um bolão/);
  assert.match(t, /toque em Compartilhar/);
  assert.doesNotMatch(t, /FATOS\nPrêmio/);
  const vaga = instrucoes([{ role: 'user', content: 'não entendi' }], { hoje: 'hoje' });
  for (const a of AJUDA_SITE) assert.ok(vaga.includes(a.titulo));
  assert.match(vaga, /FATOS\nPrêmio/);
});
