import { useState } from 'react';
import { Link } from 'react-router-dom';
import { COOKIES } from '../comum/privacidade.js';
import { escolherCookies, useCookies } from '../dados/cookies.js';

export function ListaCookies({ necessario }) {
  return (
    <ul className="lista-cookies">
      {COOKIES.filter((c) => c.necessario === necessario).map((c) => (
        <li key={c.nome}><strong>{c.nome}</strong><span>{c.para}</span><small>{c.tipo}, de {c.quem}. Duração: {c.prazo}.</small></li>
      ))}
    </ul>
  );
}

/** Aparece na primeira visita e a cada login. Os dois botões têm o mesmo peso. */
export default function Cookies() {
  const { aberto, escolha } = useCookies();
  if (!aberto) return null;
  return <Aviso key={escolha?.em || 'novo'} escolha={escolha} />;
}

function Aviso({ escolha }) {
  const [ver, setVer] = useState(false);
  const [sim, setSim] = useState(escolha?.estatisticas ?? false);
  return (
    <section className="cookies" aria-label="Aviso de cookies">
      <div className="largura cookies-miolo">
        <div className="cookies-texto">
          <h2>Cookies neste aparelho</h2>
          <p>
            Usamos o que é necessário para você entrar e conferir os jogos. Se você permitir, usamos também o Google Analytics para saber quais telas melhorar. Ele envia dados de uso para o Google, nos Estados Unidos e em outros países.
          </p>
          <p>
            {escolha && <strong>Sua escolha atual: {escolha.estatisticas ? 'estatísticas permitidas' : 'só os necessários'}. </strong>}
            <Link to="/cookies">Política de Cookies</Link> <Link to="/privacidade">Política de Privacidade</Link>
          </p>
        </div>
        {ver && (
          <div className="cookies-detalhe">
            <fieldset>
              <label className="marcar"><input type="checkbox" checked disabled /><span><strong>Necessários</strong> Sempre ligados. Sem eles o login não funciona.</span></label>
              <ListaCookies necessario />
            </fieldset>
            <fieldset>
              <label className="marcar"><input type="checkbox" checked={sim} onChange={(e) => setSim(e.target.checked)} /><span><strong>Estatísticas</strong> Opcionais. Desligadas até você permitir.</span></label>
              <ListaCookies necessario={false} />
            </fieldset>
          </div>
        )}
        <div className="acoes">
          {ver ? (
            <button type="button" className="botao" onClick={() => escolherCookies(sim)}>Salvar escolha</button>
          ) : (
            <>
              <button type="button" className="botao" onClick={() => escolherCookies(false)}>Só os necessários</button>
              <button type="button" className="botao" onClick={() => escolherCookies(true)}>Permitir estatísticas</button>
            </>
          )}
          <button type="button" className="botao claro" aria-expanded={ver} onClick={() => setVer(!ver)}>{ver ? 'Fechar detalhes' : 'Ver detalhes e escolher'}</button>
        </div>
      </div>
    </section>
  );
}
