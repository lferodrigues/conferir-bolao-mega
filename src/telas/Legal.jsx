import { Link, NavLink } from 'react-router-dom';
import { CONTATO, RESPONSAVEL, TERCEIROS, VERSAO_TEXTO } from '../comum/privacidade.js';
import { abrirCookies, useCookies } from '../dados/cookies.js';
import OQueUsamos from '../partes/OQueUsamos.jsx';
import { ListaCookies } from '../partes/Cookies.jsx';
import Rodape, { REPOSITORIO } from '../partes/Rodape.jsx';

const Email = () => <a href={`mailto:${CONTATO}`}>{CONTATO}</a>;
const Fora = ({ href, children }) => <a href={href} target="_blank" rel="noopener">{children}</a>;

function Privacidade() {
  return (
    <>
      <h1>Política de Privacidade</h1>
      <p className="versao">Versão de {VERSAO_TEXTO}</p>
      <section className="resumo">
        <h2>Em poucas palavras</h2>
        <ul>
          <li>O PDF e as fotos dos recibos são lidos no seu aparelho.</li>
          <li>Guardamos nome, e-mail, @ e os jogos que você salvar. Se você deixar marcado, guardamos também uma cópia dos recibos para você baixar. Jogos e recibos ficam 90 dias.</li>
          <li>Só vê um bolão quem você escolher, ou quem tiver o link de visitante, se você ligar.</li>
          <li>Não vendemos dados e não mostramos anúncios.</li>
          <li>Você pode baixar ou excluir tudo sozinho, em <Link to="/meus-dados">Meus dados</Link>.</li>
        </ul>
      </section>

      <h2>Quem cuida dos seus dados</h2>
      <p>O Confere-Mega é um projeto independente de {RESPONSAVEL} (<Fora href="https://feliperodrigues.net">feliperodrigues.net</Fora>), que é o controlador dos dados conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018). O canal para falar sobre dados pessoais é <Email />.</p>

      <h2>O que usamos, para quê e por quanto tempo</h2>
      <OQueUsamos />
      <p>Se você entra com o Google, recebemos dele o seu nome, o e-mail e o endereço da sua foto de perfil. O site não mostra essa foto.</p>

      <h2>Dados de outras pessoas</h2>
      <p>Você pode escrever de quem é cada jogo. Prefira o primeiro nome ou um apelido, e avise a pessoa. O recibo de um bolão pode mostrar nome, CPF e conta bancária de alguém. O leitor não procura esses dados, mas eles aparecem na cópia do recibo, se você a guardar, e na imagem que vai para a Groq, se você tocar em “Reler com IA”. Cubra esses dados antes de fotografar ou não guarde a cópia.</p>

      <h2>Com quem os dados são compartilhados</h2>
      <ul className="terceiros">
        {TERCEIROS.map((t) => <li key={t.nome}><strong>{t.nome}</strong>: {t.faz}. Onde: {t.onde}. <Fora href={t.link}>Saiba mais</Fora></li>)}
        <li><strong>Outros usuários</strong>: quem digita o seu @ exato vê o seu nome e a sua foto. Quem recebe um bolão vê os jogos, os nomes escritos neles e o resultado, e faz só o que você permitir. Os recibos só podem ser baixados por quem você liberar.</li>
        <li><strong>Visitantes</strong>: se você ligar o link de visitante, qualquer pessoa com o PDF ou o link vê o bolão sem login, inclusive os nomes escritos nos jogos. Avise quem participa antes de ligar. Você pode desligar quando quiser.</li>
      </ul>
      <p>Também podemos entregar dados se a lei ou uma ordem judicial exigir.</p>

      <h2>Dados fora do Brasil</h2>
      <p>Alguns desses serviços ficam nos Estados Unidos e em outros países. A transferência é necessária para entregar o serviço que você pediu (LGPD, art. 33, IX). Para as estatísticas, ela só acontece com o seu consentimento específico (art. 33, VIII), pedido no aviso de cookies.</p>

      <h2>Seus direitos</h2>
      <p>A LGPD (art. 18) garante que você pode, sem pagar nada:</p>
      <ul>
        <li>saber se usamos seus dados, ver quais são e receber uma cópia;</li>
        <li>corrigir dados errados ou desatualizados;</li>
        <li>pedir para anonimizar, bloquear ou apagar o que for desnecessário ou excessivo;</li>
        <li>levar seus dados para outro serviço;</li>
        <li>excluir os dados usados com o seu consentimento;</li>
        <li>saber com quem compartilhamos;</li>
        <li>negar o consentimento, saber o que acontece se negar e mudar de ideia depois;</li>
        <li>se opor a um uso que considere irregular.</li>
      </ul>
      <p>Ver, baixar, corrigir e excluir ficam em <Link to="/meus-dados">Meus dados</Link>, dentro da sua conta. Para o resto, ou se você não consegue entrar, escreva para <Email />. Respondemos em até 15 dias e podemos pedir uma confirmação de que a conta é sua. Se a resposta não resolver, você pode reclamar à <Fora href="https://www.gov.br/anpd">Agência Nacional de Proteção de Dados (ANPD)</Fora>.</p>

      <h2>O que acontece quando você exclui a conta</h2>
      <p>Nome, foto, e-mail, @, jogos, recibos, compartilhamentos e registro do aceite são apagados na hora do nosso banco. O Google pode levar até 180 dias para tirar os dados de login das cópias de segurança. Jogos que você adicionou em bolões de outras pessoas continuam com elas.</p>

      <h2>Segurança</h2>
      <p>O site usa conexão cifrada, e regras no banco impedem que uma conta leia os jogos de outra sem permissão. Nenhum sistema é livre de risco. Se houver um incidente que possa causar dano relevante a você, avisaremos você e a ANPD.</p>

      <h2>Menores de idade</h2>
      <p>O site é só para maiores de 18 anos, porque a venda de loterias a menores é proibida. Se soubermos que uma conta é de um menor, ela será excluída.</p>

      <h2>Mudanças nesta política</h2>
      <p>Quando algo importante mudar, a data no topo muda e o site pede um novo aceite no próximo acesso.</p>
    </>
  );
}

function Termos() {
  return (
    <>
      <h1>Termos de Uso</h1>
      <p className="versao">Versão de {VERSAO_TEXTO}</p>
      <section className="resumo">
        <h2>Em poucas palavras</h2>
        <ul>
          <li>O site ajuda a conferir jogos. Ele não vende, não registra e não paga apostas.</li>
          <li>O recibo impresso é o único comprovante. Confirme prêmios na lotérica ou na CAIXA.</li>
          <li>É gratuito, de código aberto e só para maiores de 18 anos.</li>
        </ul>
      </section>

      <h2>1. O que é o Confere-Mega</h2>
      <p>É um site gratuito, criado por {RESPONSAVEL}, que lê recibos das Loterias CAIXA, compara com o resultado do concurso e mostra os acertos. É um projeto independente, sem ligação com a CAIXA.</p>
      <h2>2. Quem pode usar</h2>
      <p>Só maiores de 18 anos. Ao criar a conta, você declara que tem essa idade e que os seus dados são verdadeiros.</p>
      <h2>3. Sua conta</h2>
      <p>Guarde bem a sua senha e não empreste a conta. O seu @ não pode imitar outra pessoa nem ofender alguém. Se notar um acesso que não é seu, troque a senha e escreva para <Email />.</p>
      <h2>4. Como usar bem</h2>
      <p>Envie só recibos seus ou de bolões de que você participa. Não coloque CPF, conta bancária ou outros dados de alguém no nome de um jogo. Não tente entrar em contas de outras pessoas, sobrecarregar o site ou usar robôs. Contas que descumprirem isso podem ser bloqueadas ou excluídas.</p>
      <h2>5. Bolões compartilhados</h2>
      <p>Quem cria o bolão escolhe quem recebe e o que cada pessoa pode fazer: apenas visualizar, adicionar, editar ou remover jogos e baixar os recibos. Quem recebe permissão age em nome do bolão, e as mudanças valem para todos. O dono pode mudar a permissão ou retirar o acesso quando quiser. Ele também pode ligar um link que abre o bolão sem login, e é responsável por avisar os participantes que têm o nome nos jogos. O site não organiza a venda de cotas nem a divisão do prêmio: isso é combinado entre vocês.</p>
      <h2>6. A conferência pode errar</h2>
      <p>A leitura de fotos e PDFs pode falhar, e a fonte do resultado pode atrasar ou sair do ar. Compare os números lidos com o recibo antes de salvar. Nunca jogue fora um recibo só porque o site mostrou “sem prêmio”. Atenção ao prazo da CAIXA para receber o prêmio, impresso no recibo.</p>
      <h2>7. Vandinho e a leitura com IA</h2>
      <p>O Vandinho é uma inteligência artificial e pode errar. Ele explica como usar o site, as regras e as probabilidades; não vê a sua conta, não prevê resultados nem recomenda apostas.</p>
      <h2>8. Por quanto tempo os jogos ficam</h2>
      <p>Cada bolão, com os seus recibos, fica disponível por 90 dias e depois é apagado. Você pode excluir antes. Guarde sempre o recibo original: a cópia digital não serve para receber prêmio.</p>
      <h2>9. Responsabilidade</h2>
      <p>O serviço é gratuito e oferecido como está. Dentro do que a lei permite, não respondemos por prêmio não retirado, aposta feita com base no site ou falha de serviços de terceiros. Nada aqui tira os direitos que a lei garante a você.</p>
      <h2>10. Código aberto</h2>
      <p>O código está no <Fora href={REPOSITORIO}>GitHub</Fora>, sob licença MIT. A licença vale para o código. O nome e a logo do Confere-Mega e a logomarca de {RESPONSAVEL} continuam sendo dos seus donos.</p>
      <h2>11. Encerrar o uso</h2>
      <p>Você pode excluir a conta quando quiser, em <Link to="/meus-dados">Meus dados</Link>. O site também pode ser alterado ou encerrado. Quando for possível, avisaremos antes, para você baixar os seus dados.</p>
      <h2>12. Mudanças e lei aplicável</h2>
      <p>Se estes Termos mudarem, o site pede um novo aceite. Vale a lei brasileira, e você pode buscar a Justiça da sua cidade.</p>
      <h2>13. Jogue com responsabilidade</h2>
      <p>Loteria é diversão, não investimento. Se o jogo está trazendo problemas para você ou para a sua família, procure uma unidade de saúde do SUS ou os Jogadores Anônimos.</p>
      <h2>Privacidade e contato</h2>
      <p>O uso de dados está explicado na <Link to="/privacidade">Política de Privacidade</Link>. Dúvidas: <Email />.</p>
    </>
  );
}

function PoliticaCookies() {
  const { escolha } = useCookies();
  return (
    <>
      <h1>Política de Cookies</h1>
      <p className="versao">Versão de {VERSAO_TEXTO}</p>
      <p>Cookies são pequenos registros que o site deixa no seu navegador. Aqui a palavra vale também para tecnologias parecidas, como o armazenamento local e o cache do app.</p>
      <section className="resumo">
        <h2>Sua escolha</h2>
        <p>{escolha ? <>Neste navegador: <strong>{escolha.estatisticas ? 'necessários e estatísticas' : 'só os necessários'}</strong>, desde {new Date(escolha.em).toLocaleDateString('pt-BR')}.</> : 'Você ainda não escolheu. Por enquanto, só os necessários estão ligados.'}</p>
        <button type="button" className="botao" onClick={abrirCookies}>Mudar minha escolha</button>
      </section>
      <h2>Necessários</h2>
      <p>Mantêm você conectado e fazem o site abrir. Não dá para desligar aqui, porque sem eles o login não funciona. Não servem para anúncios. Bases legais: execução do serviço e legítimo interesse (LGPD, art. 7º, V e IX).</p>
      <ListaCookies necessario />
      <h2>Estatísticas, só com a sua permissão</h2>
      <p>Mostram quais telas são usadas. Ficam desligadas até você permitir, sem recursos de anúncio. O Google recebe esses dados nos Estados Unidos e em outros países. Base legal: consentimento (LGPD, art. 7º, I). Negar não tira nenhuma função do site.</p>
      <ListaCookies necessario={false} />
      <h2>Quando o aviso aparece</h2>
      <p>Na primeira visita, cada vez que você entra na conta e sempre que tocar em “Preferências de cookies” no rodapé. Ao desligar as estatísticas, o site apaga os cookies delas neste navegador.</p>
      <h2>Pelo navegador</h2>
      <p>Você também pode apagar ou bloquear tudo nas configurações do navegador. Se bloquear os necessários, será preciso entrar de novo a cada visita, ou o login pode não funcionar.</p>
      <p>Veja também a <Link to="/privacidade">Política de Privacidade</Link>. Dúvidas: <Email />.</p>
    </>
  );
}

const PAGINAS = { privacidade: Privacidade, termos: Termos, cookies: PoliticaCookies };

export default function Legal({ pagina }) {
  const Texto = PAGINAS[pagina];
  return (
    <div className="legal">
      <header className="app-topo">
        <div className="largura app-topo-linha">
          <Link to="/" className="marca"><img src="/logo.webp" width="110" height="60" alt="Confere-Mega, início" /></Link>
          <Link to="/painel" className="botao contorno">Meus jogos</Link>
        </div>
      </header>
      <nav className="largura legal-nav" aria-label="Documentos">
        <NavLink to="/privacidade">Privacidade</NavLink><NavLink to="/termos">Termos</NavLink><NavLink to="/cookies">Cookies</NavLink>
      </nav>
      <main className="largura legal-texto"><Texto /></main>
      <Rodape curto />
    </div>
  );
}
