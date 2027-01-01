// O que o site usa, em um só lugar: a política, o cadastro, o aviso de cookies e
// a tela "Meus dados" leem daqui. Mudou o tratamento de dados? Atualize os textos
// e a VERSAO: todo mundo vê o aviso e aceita de novo.
export const VERSAO = '2027-01-01';
export const VERSAO_TEXTO = '1º de janeiro de 2027';
export const RESPONSAVEL = 'Felipe Rodrigues';
export const CONTATO = 'contato@feliperodrigues.net';

/** necessario: sem isso o site não funciona. Os outros só são usados se a pessoa quiser. */
export const DADOS = [
  { o: 'Nome e e-mail', para: 'Criar a sua conta, deixar você entrar e mandar o link de nova senha.', base: 'Execução do serviço que você pediu (art. 7º, V)', prazo: 'Até você excluir a conta', necessario: true },
  { o: 'Senha', para: 'Proteger a conta. Fica com o Firebase, do Google, em formato cifrado; ninguém do site consegue ver. Quem entra com o Google não cria senha.', base: 'Execução do serviço (art. 7º, V)', prazo: 'Até você excluir a conta', necessario: true },
  { o: 'O seu @', para: 'Deixar outra pessoa encontrar você para compartilhar um bolão. Quem digita o seu @ vê o seu nome e a sua foto, se houver.', base: 'Execução do serviço (art. 7º, V)', prazo: 'Até você excluir a conta', necessario: true },
  { o: 'Jogos salvos', para: 'Conferir as apostas: loteria, números, concurso, resultado e o nome que você escrever em cada jogo.', base: 'Execução do serviço (art. 7º, V)', prazo: '90 dias, ou antes se você apagar', necessario: true },
  { o: 'Compartilhamentos', para: 'Saber quem vê cada bolão e o que essa pessoa pode fazer nele.', base: 'Execução do serviço (art. 7º, V)', prazo: 'Até você retirar o acesso ou o bolão vencer', necessario: true },
  { o: 'Registro do aceite', para: 'Provar quando você aceitou os Termos e qual versão estava valendo.', base: 'Exercício regular de direitos (art. 7º, VI)', prazo: 'Até você excluir a conta', necessario: true },
  { o: 'Endereço IP e tipo de navegador', para: 'Entregar as páginas, evitar abuso e resolver falhas. São registros automáticos dos servidores do Google e da Vercel.', base: 'Legítimo interesse em segurança (art. 7º, IX)', prazo: 'De dias a semanas, conforme o serviço', necessario: true },
  { o: 'Cópia dos recibos (PDF e fotos)', para: 'Deixar você baixar o recibo depois. O recibo pode mostrar nome, CPF e conta bancária. Ao salvar, desmarque “Guardar os recibos” se não quiser.', base: 'Execução do serviço que você pediu (art. 7º, V)', prazo: '90 dias, ou antes se você apagar', necessario: false },
  { o: 'Link de visitante', para: 'Deixar quem tem o PDF do relatório abrir o bolão sem login. Só existe se o dono ligar. Mostra os jogos, os nomes escritos neles e o resultado; não mostra recibos, e-mail nem @.', base: 'Execução do serviço (art. 7º, V)', prazo: 'Até o dono desligar ou o bolão completar 90 dias', necessario: false },
  { o: 'Foto de perfil', para: 'Mostrar quem é você nos bolões compartilhados. Só existe se você colocar uma.', base: 'Execução do serviço (art. 7º, V)', prazo: 'Até você remover a foto ou excluir a conta', necessario: false },
  { o: 'Imagem do recibo enviada à IA', para: 'Ler uma foto difícil. Só acontece quando você toca em “Reler com IA”. Sem esse toque, a Groq não recebe nada.', base: 'Atender ao seu pedido (art. 7º, V)', prazo: 'O site não guarda. A Groq pode reter por até 30 dias para investigar falhas e abuso', necessario: false },
  { o: 'Perguntas ao Vandinho', para: 'Responder à sua dúvida com inteligência artificial. Vão a pergunta, o trecho recente da conversa e o nome da tela em que você está, sem o seu nome, o seu e-mail ou os seus jogos.', base: 'Atender ao seu pedido (art. 7º, V)', prazo: 'O site não guarda. A Groq pode reter por até 30 dias para investigar falhas e abuso', necessario: false },
  { o: 'Estatísticas de uso', para: 'Saber quais telas são usadas e em que tipo de aparelho, com o Google Analytics.', base: 'Seu consentimento (art. 7º, I)', prazo: 'Até você desligar; os cookies duram até 2 anos', necessario: false },
];

export const COOKIES = [
  { nome: 'firebaseLocalStorageDb', tipo: 'Banco do navegador', quem: 'Confere-Mega (Firebase)', para: 'Manter você conectado.', prazo: 'Até sair da conta', necessario: true },
  { nome: 'firebase-heartbeat-database', tipo: 'Banco do navegador', quem: 'Confere-Mega (Firebase)', para: 'Controle técnico de versão do Firebase. Não identifica você.', prazo: 'Cerca de 30 dias', necessario: true },
  { nome: 'firebase:host e firebase:previous_websocket_failure', tipo: 'Armazenamento local', quem: 'Confere-Mega (Firebase)', para: 'Lembrar o melhor caminho até o banco de dados.', prazo: 'Até você limpar o navegador', necessario: true },
  { nome: 'cm-cookies', tipo: 'Armazenamento local', quem: 'Confere-Mega', para: 'Lembrar esta escolha de cookies.', prazo: 'Até você limpar o navegador', necessario: true },
  { nome: 'cm-instalar-depois', tipo: 'Armazenamento local', quem: 'Confere-Mega', para: 'Não repetir o convite de instalar o app por 7 dias.', prazo: 'Até você limpar o navegador', necessario: true },
  { nome: 'confere-mega-v6', tipo: 'Cache do app', quem: 'Confere-Mega', para: 'Abrir rápido e funcionar sem internet. Guarda só arquivos do site.', prazo: 'Até a próxima versão', necessario: true },
  { nome: 'keyval-store', tipo: 'Banco do navegador', quem: 'Confere-Mega', para: 'Guardar o leitor de texto usado em algumas fotos. Não guarda as fotos.', prazo: 'Até você limpar o navegador', necessario: true },
  { nome: 'Cookies da Conta Google', tipo: 'Cookies de terceiro', quem: 'Google', para: 'Fazer o login, se você escolher “Continuar com o Google”.', prazo: 'Definido pelo Google', necessario: true },
  { nome: '_ga e _ga_M6MZGGWSMW', tipo: 'Cookies', quem: 'Google Analytics', para: 'Contar visitas e telas usadas.', prazo: 'Até 2 anos', necessario: false },
  { nome: 'firebase-installations-database', tipo: 'Banco do navegador', quem: 'Google Analytics', para: 'Código sorteado para este navegador, usado nas estatísticas.', prazo: 'Até você desligar', necessario: false },
];

export const TERCEIROS = [
  { nome: 'Google (Firebase)', faz: 'guarda a conta, os jogos e os recibos e faz o login', onde: 'Estados Unidos', link: 'https://firebase.google.com/support/privacy' },
  { nome: 'Vercel', faz: 'hospeda o site e recebe os acessos', onde: 'Brasil, Estados Unidos e outros países', link: 'https://vercel.com/legal/privacy-policy' },
  { nome: 'Groq', faz: 'processa a leitura com IA e as perguntas ao Vandinho, só quando você usa', onde: 'Estados Unidos e outros países', link: 'https://console.groq.com/docs/your-data' },
  { nome: 'Google Analytics', faz: 'faz as estatísticas, só se você permitir', onde: 'Estados Unidos e outros países', link: 'https://policies.google.com/privacy' },
  { nome: 'CAIXA', faz: 'recebe o seu endereço IP quando você busca um resultado oficial; os seus jogos não são enviados', onde: 'Brasil', link: 'https://www.caixa.gov.br' },
];
