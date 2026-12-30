import { BotaoInstalar } from './Instalar.jsx';

export const REPOSITORIO = 'https://github.com/lferodrigues/conferir-bolao-mega';

export default function Rodape({ curto = false }) {
  return (
    <footer className={curto ? 'rodape curto' : 'rodape'}>
      <div className="largura rodape-linha">
        {!curto && <img src="/logo.webp" width="190" height="104" alt="Confere-Mega" loading="lazy" />}
        <div className="rodape-texto">
          <p>Criado por: Felipe Rodrigues, <a href="https://feliperodrigues.net" target="_blank" rel="noopener">feliperodrigues.net</a></p>
          <p>Projeto open source sob licença MIT. <a href={REPOSITORIO} target="_blank" rel="noopener">Ver o código no GitHub</a></p>
          {!curto && <p className="miudo">Projeto independente, sem ligação com a CAIXA. O recibo impresso é o único comprovante da aposta: confirme prêmios em uma lotérica ou nos canais oficiais.</p>}
        </div>
        {!curto && <BotaoInstalar classe="botao contorno" />}
      </div>
    </footer>
  );
}
