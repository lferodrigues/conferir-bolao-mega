import { Link } from 'react-router-dom';
import { agora } from '../dados/firebase.js';
import { conferirTudo, DIAS, resumo } from '../comum/conferencia.js';
import { loteria } from '../comum/loterias.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';

const dias = (b) => Math.max(1, Math.ceil((b.expiraEm - agora()) / 864e5));

function Situacao({ b }) {
  if (!b.resultado) return <span className="selo espera">Falta conferir</span>;
  const c = conferirTudo(b.jogos, b.resultado, b.loteria);
  return c.premiados ? <span className="selo premio">{resumo(c.grupos)}</span> : <span className="selo">Conferido, sem prêmio</span>;
}

export default function Painel() {
  const { boloes, pessoa } = useSistema();
  if (!boloes) return <div className="carregando" role="status">Buscando seus jogos…</div>;
  return (
    <>
      <div className="cabeca">
        <h1>{boloes.length ? 'Meus jogos' : `Olá, ${pessoa.nome.split(' ')[0]}`}</h1>
        {boloes.length > 0 && (
          <div className="acoes">
            <Link to="/novo?camera=1" className="botao claro"><Icone nome="camera" />Tirar foto</Link>
            <Link to="/novo" className="botao"><Icone nome="enviar" />Enviar jogos</Link>
          </div>
        )}
      </div>
      {boloes.length ? (
        <>
          <ul className="boloes">
            {boloes.map((b) => (
              <li key={b.id}>
                <Link to={`/bolao/${b.id}`}>
                  <span className="bolao-nome">{b.nome}</span>
                  <span className="bolao-info">
                    {loteria(b.loteria).nome}{b.concurso ? `, concurso ${b.concurso}` : ''}, {b.jogos.length} {b.jogos.length === 1 ? 'jogo' : 'jogos'}
                  </span>
                  {b.dono && <span className="bolao-de"><Icone nome="grupo" tam={16} />Compartilhado por {b.dono.nome}</span>}
                  <Situacao b={b} />
                  <span className="bolao-prazo">Sai do sistema em {dias(b)} {dias(b) === 1 ? 'dia' : 'dias'}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="nota">Os jogos ficam salvos por {DIAS} dias, o mesmo prazo para retirar o prêmio.</p>
        </>
      ) : (
        <section className="vazio">
          <p>Você ainda não enviou nenhum jogo. Comece pelo PDF do bolão ou fotografe os recibos agora.</p>
          <div className="acoes">
            <Link to="/novo" className="botao"><Icone nome="enviar" />Enviar PDF ou foto</Link>
            <Link to="/novo?camera=1" className="botao claro"><Icone nome="camera" />Fotografar recibos</Link>
          </div>
        </section>
      )}
    </>
  );
}
