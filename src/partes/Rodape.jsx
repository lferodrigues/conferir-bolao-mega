import { Link } from 'react-router-dom';
import { abrirCookies } from '../dados/cookies.js';
import { BotaoInstalar } from './Instalar.jsx';

export const REPOSITORIO = 'https://github.com/lferodrigues/conferir-bolao-mega';

/** Logomarca do desenvolvedor. Usa a cor do texto, então serve em fundo claro e escuro. */
function MarcaDev() {
  return (
    <a className="dev" href="https://feliperodrigues.net" target="_blank" rel="noopener">
      <span className="dev-marca" role="img" aria-label="Felipe Rodrigues, analista de sistemas e segurança da informação" />
    </a>
  );
}

const Links = () => (
  <nav className="rodape-legal" aria-label="Documentos">
    <Link to="/privacidade">Privacidade</Link><Link to="/termos">Termos</Link><Link to="/cookies">Cookies</Link>
    <button type="button" onClick={abrirCookies}>Preferências de cookies</button>
    <a href={REPOSITORIO} target="_blank" rel="noopener">Código aberto no GitHub</a>
  </nav>
);

export default function Rodape({ curto = false }) {
  return (
    <footer className={curto ? 'rodape curto' : 'rodape'}>
      <div className="largura rodape-linha">
        <div className="rodape-autor">
          <MarcaDev />
          <p>Criado por: Felipe Rodrigues<br /><a href="https://feliperodrigues.net" target="_blank" rel="noopener">feliperodrigues.net</a></p>
        </div>
        <Links />
        {!curto && <BotaoInstalar classe="botao contorno" />}
        {!curto && <p className="miudo">Projeto independente e open source, sob licença MIT, sem ligação com a CAIXA. O recibo impresso é o único comprovante da aposta: confirme prêmios em uma lotérica ou nos canais oficiais.</p>}
      </div>
    </footer>
  );
}
