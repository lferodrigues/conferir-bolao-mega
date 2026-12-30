import { Link } from 'react-router-dom';
import { agora } from '../dados/firebase.js';
import { conferirTudo, DIAS } from '../comum/conferencia.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';

const dias = (b) => Math.max(1, Math.ceil((b.expiraEm - agora()) / 864e5));

export function resumo(conta) {
  const p = [];
  if (conta[6]) p.push(`${conta[6]} ${conta[6] > 1 ? 'senas' : 'sena'}`);
  if (conta[5]) p.push(`${conta[5]} ${conta[5] > 1 ? 'quinas' : 'quina'}`);
  if (conta[4]) p.push(`${conta[4]} ${conta[4] > 1 ? 'quadras' : 'quadra'}`);
  return p.length > 1 ? p.slice(0, -1).join(', ') + ' e ' + p.at(-1) : p[0] || '';
}

function Situacao({ b }) {
  if (!b.resultado) return <span className="selo espera">Falta conferir</span>;
  const c = conferirTudo(b.jogos, b.resultado.dezenas);
  return c.premiados ? <span className="selo premio">{resumo(c.conta)}</span> : <span className="selo">Conferido, sem prêmio</span>;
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
                    {b.concurso ? `Concurso ${b.concurso}, ` : ''}{b.jogos.length} {b.jogos.length === 1 ? 'jogo' : 'jogos'}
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
