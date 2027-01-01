// O que o Vandinho sabe sobre o próprio Confere-Mega. Mudou uma tela ou o nome de
// um botão? Atualize aqui: a IA e as respostas sem IA leem deste arquivo.
import { semAcento } from './loterias.js';
import { CONTATO } from './privacidade.js';

/** quando: cada expressão que aparece na pergunta (sem acento, minúscula) vale um ponto; [expressão, pontos] vale mais. */
export const AJUDA_SITE = [
  {
    id: 'o-que-e', titulo: 'O que é o Confere-Mega',
    quando: [[/confere.?mega/, 1], [/(o que|oque|como|pra que|para que) (e|faz|funciona|serve)\b.*(site|sistema|app|aplicativo|confere|isso|aqui)/, 3], [/como (funciona|usar|uso|mexer|comeco|comecar)( aqui| isso| tudo)?\W*$/, 3], [/como (usar|uso|mexer|comecar|comeco).*(site|sistema|app|aplicativo|aqui)/, 3]],
    texto: 'O Confere-Mega confere seus jogos das loterias da CAIXA. São quatro passos:\n1. Crie a conta e toque em Enviar jogos.\n2. Envie o PDF ou tire foto dos recibos.\n3. Compare os números lidos com o recibo e toque em Salvar jogos.\n4. No bolão, toque em Buscar resultado oficial. Os acertos aparecem jogo por jogo.\nO site não vende apostas.',
    ir: ['Enviar jogos', '/novo'],
  },
  {
    id: 'preco', titulo: 'O site é grátis e de código aberto',
    quando: [[/(site|sistema|app|aplicativo|servico|usar|conta|cadastro|aqui|confere.?mega).*(gratis|gratuit|pag[oa]\b|pagar|custa|cobra|mensalidade|assinatura)/, 3], [/(gratis|gratuit|pag[oa]\b|pagar|custa|cobra|mensalidade).*(site|sistema|app|aplicativo|servico|usar|conta|cadastro|confere.?mega)/, 3], [/^\W*(e|isso e|aqui e)? ?(gratis|gratuito|de graca)\W*$/, 3], [/open.?source|codigo (aberto|fonte)|github/, 3], [/quem (fez|criou|desenvolveu|e o dono)/, 3]],
    texto: 'O Confere-Mega é grátis, sem assinatura e sem anúncio. Foi criado por Felipe Rodrigues e tem código aberto no GitHub, sob licença MIT. É um projeto independente, sem ligação com a CAIXA.',
  },
  {
    id: 'apostar', titulo: 'Não dá para apostar pelo site',
    quando: [[/(apostar|aposto|fazer (a |uma )?aposta|comprar|compro|registrar|pagar).*(aqui|site|sistema|app|aplicativo|por voces|confere.?mega)/, 3], [/onde (eu )?(aposto|apostar|faco a aposta|compro|comprar)/, 3], [/(site|sistema|app|aplicativo|voces).*(vende|registra|faz(em)? (a )?aposta)/, 3], [/(e|sao|voces sao) (da|a) caixa\b/, 3]],
    texto: 'Aqui não dá para apostar nem receber prêmio. O Confere-Mega só confere jogos já feitos. Para apostar, vá a uma lotérica ou use o site e o app oficiais Loterias CAIXA. É só para maiores de 18 anos.',
  },
  {
    id: 'conta', titulo: 'Criar conta',
    quando: [[/(criar|crio|fazer|faco|abrir|abro|preciso( de| ter)?) (uma |a |minha )?(conta|cadastro)/, 3], [/cadastr|me registr/, 2], [/precisa.*(conta|cadastro|login)/, 3]],
    texto: 'Toque em Conferir meus jogos, na página inicial, ou em Criar conta, na tela de entrada. Preencha nome, e-mail e uma senha de pelo menos 8 caracteres, marque as duas caixas (idade e termos) e toque em Criar conta. Também dá para usar Continuar com o Google.',
    ir: ['Criar conta', '/cadastro'],
  },
  {
    id: 'login', titulo: 'Problemas para entrar e senha',
    quando: [[/senha/, 3], [/(nao|sem) (consigo|consegui|estou conseguindo|da para|da pra) (entrar|logar|acessar)/, 3], [/\b(login|logar)\b/, 2], [/entrar (com|pelo|na|no) (o )?(google|conta|sistema|site)/, 3]],
    texto: 'Na tela de entrada, digite seu e-mail e toque em Esqueci a senha: chega um link para criar outra. Olhe também o spam. O mesmo caminho serve para trocar a senha. Se você criou a conta pelo Google, use Continuar com o Google. Se a janela do Google não abrir, libere os pop-ups para este site.',
    ir: ['Ir para a entrada', '/entrar'],
  },
  {
    id: 'enviar', titulo: 'Enviar jogos por PDF ou foto',
    quando: [[/(envi|mand|sub(ir|o)|coloc|carreg|import|anex|upload|adicion|cadastr|inclu|salv|regist)\w*.*(jogo|recibo|pdf|foto|arquivo|bilhete|comprovante|aposta|cartela|bolao)/, 3], [/\bpdf\b/, 1], [/(tirar|tiro|usar|abrir|bater).*(foto|camera)/, 3], [/\bcamera\b/, 2], [/fotograf/, 2], [/(criar|crio|montar|monto|novo) .*bolao/, 2], [/(fazer|faco|abrir) .*bolao.*(site|sistema|aqui|app)/, 2], [/aceita\w* (foto|pdf|imagem|print)/, 3], [/formato|\bjpg\b|\bpng\b/, 2]],
    texto: 'Abra Enviar jogos e escolha um caminho: Escolher PDF ou fotos, Tirar foto agora ou Digitar um jogo. Pode mandar vários de uma vez. O sistema lê os números e mostra ao lado do recibo para você comparar. Depois é só dar um nome ao bolão e tocar em Salvar jogos. Se houver loterias diferentes, cada uma vira um bolão.',
    ir: ['Enviar jogos', '/novo'],
  },
  {
    id: 'leitura', titulo: 'Leitura errada, foto ruim ou jogo faltando',
    quando: [[/(leu|leitura|lendo|reconhec|identific|le )\w*.*(errad|errou|nao|mal|falt|certo)/, 3], [/(nao|errad).*(leu|lendo|leitura|reconhec|le (o|a|os|as|meu|minha))/, 3], [/falt\w* (um |algum |uns )?(jogo|numero|dezena)/, 3], [/(corri[gj]|consert|arrum|edit|mudar|alter|troc)\w*.*(jogo|numero|dezena|leitura)/, 3], [/foto.*(ruim|borrad|escur|tremid|torta)/, 3], [/reler/, 3]],
    texto: 'Para corrigir, toque no lápis ao lado do jogo e marque os números certos no volante. Se faltou um, use Adicionar jogo desta página. Para a foto sair boa: recibo esticado, boa luz, sem sombra e um recibo por foto. O sistema avisa quando o valor pago não bate com os jogos lidos. Se aparecer o botão Reler com IA, ele ajuda nas fotos difíceis.',
    ir: ['Enviar jogos', '/novo'],
  },
  {
    id: 'loterias-aceitas', titulo: 'Loterias que o sistema aceita',
    quando: [[/(quais|que|todas as|qual) (as )?(loterias?|jogos).*(aceit|confere|funciona|suport|serve|le\b|da para|da pra)/, 3], [/(aceita|confere|funciona com|serve para|le) .*(loteria|mega|lotofacil|quina|lotomania|dupla|timemania|dia de sorte|super sete|milionaria|loteca|federal)/, 3]],
    texto: 'O sistema confere as 11 loterias da CAIXA. Mega-Sena, Lotofácil, Quina, Lotomania e Dupla Sena são lidas direto do recibo. Na +Milionária, Dia de Sorte e Timemania ele lê os números e você informa os trevos, o mês ou o time. Super Sete, Loteca e Loteria Federal são digitadas em Digitar um jogo.',
    ir: ['Enviar jogos', '/novo'],
  },
  {
    id: 'conferir', titulo: 'Conferir e buscar o resultado',
    quando: [[/(conf[ei]r|chec|verific)\w*.*(jogo|bolao|aposta|recibo|resultado|bilhete|ganhei|acert)/, 3], [/(busc|peg|digit|coloc|lanc|inform|troc|mud|ver)\w* (o |um |meu |os )?(resultado|numeros sorteados)/, 3], [/(saber|ver|sei) se (eu )?(ganhei|ganhamos|acertei)/, 3], [/resultado.*(nao aparece|nao saiu|errad|atras|aguard|nao busca|nao veio)/, 3]],
    texto: 'Abra o bolão em Meus jogos. Toque em Buscar resultado oficial ou digite os números sorteados e toque em Conferir. Os jogos premiados sobem para o topo, com os acertos circulados. Se o resultado ainda não foi publicado, o sistema avisa; quem já tem os números pode digitar. Para refazer, use Trocar resultado. Antes de comemorar, confirme o prêmio na lotérica ou na CAIXA.',
    ir: ['Meus jogos', '/painel'],
  },
  {
    id: 'meus-jogos', titulo: 'Onde ficam os jogos e por quanto tempo',
    quando: [[/(onde|cade|sumi|achar|acho|encontr|ver).*(meus jogos|jogos salvos|meu bolao|meus boloes|jogos)/, 3], [/(quanto tempo|quantos dias|ate quando|90 dias|expira|vence).*(jogo|salv|fica|guard|bolao|recibo|sistema|site)/, 3], [/(jogo|salv|fica|guard|bolao|sistema)\w*.*(quanto tempo|quantos dias|ate quando|90 dias)/, 3], [/jogos? (sumi|desaparec)/, 3], [/meus jogos/, 1]],
    texto: 'Tudo fica na aba Meus jogos, por 90 dias. Ali você filtra: Todos, Feitos por mim, Compartilhados comigo e Compartilhei. Depois de 90 dias o bolão sai do sistema, junto com os recibos. Se um jogo sumiu, veja se passou desse prazo, se você entrou com outra conta ou se quem compartilhou retirou o acesso.',
    ir: ['Meus jogos', '/painel'],
  },
  {
    id: 'compartilhar', titulo: 'Compartilhar um bolão e permissões',
    quando: [[/compartilh/, 4], [/(divid|mand|envi|mostr|pass)\w*.*bolao.*(amig|coleg|pesso|alguem|outr|grupo|famil)/, 4], [/permiss|apenas visualizar|quem pode (ver|editar|adicionar|remover)/, 4], [/(convid|chamar|adicionar|colocar) .*(amig|coleg|pesso|alguem|participante|gente)/, 4], [/whats|enviar resumo/, 3]],
    texto: 'Abra um bolão seu e toque em Compartilhar. Digite o @ da pessoa, toque em Buscar e escolha o que ela pode fazer: apenas visualizar, adicionar, editar, remover jogos ou baixar os recibos. Dá para mudar ou retirar o acesso depois. A pessoa precisa ter conta. Para mandar só o placar no WhatsApp, use Enviar resumo depois de conferir.',
    ir: ['Meus jogos', '/painel'],
  },
  {
    id: 'perfil', titulo: 'Seu @, nome e foto',
    quando: [[/\barroba\b|(^|\s)@/, 2], [/(meu|seu|mudar|trocar|editar|achar) (o )?(meu )?(@|arroba|perfil|nome)/, 3], [/(foto|imagem) (de |do |no )?(perfil|avatar|conta)|avatar|minha foto/, 4], [/\bperfil\b/, 2]],
    texto: 'Toque na sua foto (ou nas iniciais), no canto de cima, e em Editar perfil. Ali você muda o nome, o @ e a foto. O @ é criado no cadastro e serve para outras pessoas compartilharem bolões com você. Quem digita o seu @ vê o seu nome e a sua foto. O e-mail da conta não pode ser trocado.',
    ir: ['Meus jogos', '/painel'],
  },
  {
    id: 'relatorio', titulo: 'Relatório da conferência em PDF',
    quando: [[/relatorio/, 6], [/(imprim|impress)\w*.*(jogo|bolao|resultado|acerto|conferencia)/, 5], [/(resultado|acertos|conferencia).*\bpdf\b/, 5]],
    texto: 'Abra o bolão e coloque o resultado, buscando o oficial ou digitando. O botão Baixar relatório em PDF aparece na lista Meus jogos e dentro do bolão, logo abaixo do resultado. Ele só libera quando há resultado. Ele traz os números sorteados, todos os jogos com os acertos marcados e quantos acertos cada um fez. Serve para imprimir ou mandar ao grupo, mas não vale como comprovante. O PDF pode levar um botão que abre o bolão pela internet, sem login.',
    ir: ['Meus jogos', '/painel'],
  },
  {
    id: 'visitante', titulo: 'Abrir um bolão sem login, como visitante',
    quando: [[/visitante/, 6], [/sem (login|logar|conta|entrar|cadastro|se cadastrar)/, 5], [/(desligar|ligar|copiar|tirar|cancelar) (o )?link/, 6], [/link.*(nao funciona|parou|expir)/, 6]],
    texto: 'Ao baixar o relatório em PDF, o dono do bolão pode colocar um botão. Quem tocar nele entra como visitante, sem login: vê os jogos, os nomes e o resultado, e não muda nada. O link funciona até o bolão completar 90 dias. Para copiar ou desligar, o dono abre o bolão e toca em Copiar ou desligar. Desligado, o botão dos PDFs já enviados para de funcionar.',
  },
  {
    id: 'recibos', titulo: 'Baixar os recibos enviados',
    quando: [[/baix\w*.*(recibo|pdf|foto|arquivo|comprovante)/, 4], [/(recibo|pdf|arquivo|comprovante|foto)s?.*(guardad|salv|fica|de volta|recuper)/, 3], [/(tamanho|limite|12 mb|\bmb\b).*(arquivo|pdf|foto)?/, 2]],
    texto: 'Abra o bolão e desça até Recibos enviados: cada arquivo tem o botão Baixar, por 90 dias. O limite é de 12 MB por arquivo. Só você baixa, a não ser que libere Baixar recibos ao compartilhar. Se preferir não guardar, desmarque a opção Guardar os recibos antes de salvar. O recibo de papel continua sendo o único comprovante.',
    ir: ['Meus jogos', '/painel'],
  },
  {
    id: 'apagar', titulo: 'Apagar jogo, bolão ou sair de um bolão',
    quando: [[/(apag|exclu|delet|remov|tirar|sair)\w*.*(jogo|bolao|recibo|arquivo)/, 3], [/(recuper|desfaz|voltar)\w*.*(apag|exclu|delet)/, 3], [/(apag|exclu|delet)\w*.*(sem querer|recuper|desfaz)/, 3]],
    texto: 'Abra o bolão. A lixeira ao lado de um jogo remove só aquele jogo; a lixeira do topo apaga o bolão inteiro, também para quem recebeu. Em bolão de outra pessoa, use Sair do bolão. O que foi apagado não volta. Se você ainda tem o recibo, envie de novo.',
    ir: ['Meus jogos', '/painel'],
  },
  {
    id: 'dados', titulo: 'Privacidade, cookies e excluir a conta',
    quando: [[/(apag|exclu|delet|encerr|cancel)\w*.*(conta|cadastro|meus dados|dados)/, 5], [/privacidade|lgpd|cookie|dados pessoais|meus dados|\bcpf\b/, 4], [/(e|sao|site|sistema) (segur|confiave)|confiavel|golpe|seguranca/, 3], [/quem (ve|pode ver|consegue ver).*(jogo|dado|bolao)/, 3]],
    texto: 'Em Meus dados você vê, baixa ou exclui o que está guardado: só os jogos ou a conta inteira. Excluir não tem volta. Seus bolões só são vistos por quem você escolher. O recibo pode mostrar CPF e conta bancária, então cubra esses dados se não quiser guardá-los. Os detalhes estão na Política de Privacidade, no rodapé.',
    ir: ['Meus dados', '/meus-dados'],
  },
  {
    id: 'instalar', titulo: 'Instalar o aplicativo',
    quando: [[/instal/, 4], [/(tem|existe|baixar|baixo) (o |um |algum )?(app|aplicativo)/, 4], [/play ?store|app ?store|tela (inicial|de inicio)/, 4], [/(celular|iphone|android).*(app|aplicativo|funciona)/, 3], [/(funciona|abre|usar).*(celular|iphone|android|sem internet|offline)/, 3]],
    texto: 'Toque em Instalar app, no rodapé da página inicial ou no menu da sua foto. No iPhone, abra o site no navegador, toque em Compartilhar e em Adicionar à Tela de Início. Não passa por loja de aplicativos. Sem internet o app abre, mas para entrar, salvar e buscar resultado precisa de conexão.',
  },
  {
    id: 'contato', titulo: 'Falar com o responsável ou relatar um erro',
    quando: [[/(falar|contato|suporte|atend|reclam|sugest|e-?mail de)\w*/, 2], [/(deu|da|dando|mostra|aparece|relatar|achei) (um |uma )?(erro|bug|problema|falha)/, 3], [/nao (esta |ta )?funciona(ndo)?/, 2], [/banco recusou/, 4]],
    texto: `Primeiro confira a internet e recarregue a página. Se o erro continuar, escreva para ${CONTATO}, conte em qual tela aconteceu e copie a mensagem que apareceu. Não mande senha, CPF nem foto do recibo.`,
  },
];

/** Assuntos do site que combinam com a pergunta, do mais ao menos provável. */
export function acharAjuda(pergunta) {
  const t = semAcento(pergunta).replace(/\s+/g, ' ').trim();
  return AJUDA_SITE
    .map((a) => ({ a, n: a.quando.reduce((s, [r, p]) => s + (r.test(t) ? p : 0), 0) }))
    .filter((x) => x.n >= 2).sort((x, y) => y.n - x.n).map((x) => x.a);
}

/** Telas do site: o que são e o que costuma gerar dúvida em cada uma. */
export const TELAS = {
  inicio: { nome: 'página inicial', sugestoes: ['Como funciona o site?', 'O site é grátis?', 'Quais loterias o sistema aceita?', 'Qual a chance da Mega-Sena com 8 números?'], ajuda: ['o-que-e'] },
  entrar: { nome: 'tela de entrada', sugestoes: ['Esqueci a senha, e agora?', 'Preciso criar conta?', 'O site é seguro?'], ajuda: ['login', 'conta'] },
  cadastro: { nome: 'tela de criar conta', sugestoes: ['O site é grátis?', 'Quem vê os meus jogos?', 'Posso entrar com o Google?'], ajuda: ['conta', 'dados'] },
  painel: { nome: 'aba Meus jogos', sugestoes: ['Como envio meus jogos?', 'Como compartilho um bolão?', 'Por quanto tempo os jogos ficam salvos?'], ajuda: ['meus-jogos', 'enviar'] },
  novo: { nome: 'aba Enviar jogos', sugestoes: ['Como tirar uma foto boa do recibo?', 'O sistema leu um número errado, e agora?', 'Quais loterias o sistema aceita?'], ajuda: ['enviar', 'leitura'] },
  bolao: { nome: 'página de um bolão', sugestoes: ['Como confiro o resultado?', 'Como compartilho este bolão?', 'Como baixo o relatório em PDF?', 'O prêmio paga imposto?'], ajuda: ['conferir', 'compartilhar'] },
  visita: { nome: 'página de visitante, aberta por um link, com um bolão só para ver', sugestoes: ['O que é o Confere-Mega?', 'O que o visitante pode fazer?', 'Preciso criar conta?'], ajuda: ['visitante', 'o-que-e'] },
  dados: { nome: 'aba Meus dados', sugestoes: ['Como mudo meu @ ou minha foto?', 'O que acontece se eu excluir a conta?', 'Quem vê os meus jogos?'], ajuda: ['dados', 'perfil'] },
  documentos: { nome: 'página de privacidade, termos ou cookies', sugestoes: ['Como excluo meus dados?', 'Quem vê os meus jogos?', 'O site é da CAIXA?'], ajuda: ['dados'] },
};
export function telaDe(caminho) {
  const p = caminho.split('/')[1] || 'inicio';
  if (p === 'meus-dados') return 'dados';
  if (p === 'v') return 'visita';
  if (['privacidade', 'termos', 'cookies'].includes(p)) return 'documentos';
  return Object.hasOwn(TELAS, p) ? p : 'inicio';
}
/** "O que eu faço aqui?": a resposta depende da tela. */
export const perguntaDaTela = (t) => /(o que|oque|como).{0,20}(nesta|nessa|desta|dessa) (tela|pagina|aba)|o que (eu )?(faco|fazer|posso fazer) (agora|aqui)/.test(semAcento(t));
export const porId = (id) => AJUDA_SITE.find((a) => a.id === id);
