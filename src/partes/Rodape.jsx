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

export default function Rodape({ curto = false }) {
  return (
    <footer className={curto ? 'rodape curto' : 'rodape'}>
      <div className="largura rodape-linha">
        <MarcaDev />
        <div className="rodape-texto">
          <p>Criado por: Felipe Rodrigues, <a href="https://feliperodrigues.net" target="_blank" rel="noopener">feliperodrigues.net</a></p>
          <p>Projeto open source sob licença MIT. <a href={REPOSITORIO} target="_blank" rel="noopener">Ver o código no GitHub</a></p>
          <p className="rodape-legal"><Link to="/privacidade">Privacidade</Link><Link to="/termos">Termos de Uso</Link><Link to="/cookies">Cookies</Link><button type="button" onClick={abrirCookies}>Preferências de cookies</button></p>
          {!curto && <p className="miudo">Projeto independente, sem ligação com a CAIXA. O recibo impresso é o único comprovante da aposta: confirme prêmios em uma lotérica ou nos canais oficiais.</p>}
        </div>
        {!curto && <BotaoInstalar classe="botao contorno" />}
      </div>
    </footer>
  );
}
