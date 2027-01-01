import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { agora } from '../dados/firebase.js';
import { conferirTudo, DIAS, resumo } from '../comum/conferencia.js';
import { loteria } from '../comum/loterias.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';
import Dezenas from '../partes/Dezenas.jsx';
import { BotaoRelatorio } from '../partes/BaixarRelatorio.jsx';
import { emPalavras } from '../partes/Permissoes.jsx';

const dias = (b) => Math.max(1, Math.ceil((b.expiraEm - agora()) / 864e5));
const contar = (n) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`;
const nomes = (l) => new Intl.ListFormat('pt-BR').format(l.length > 3 ? [...l.slice(0, 2).map((p) => p.nome), `mais ${l.length - 2} pessoas`] : l.map((p) => p.nome));

const FILTROS = [
  { id: 'todos', nome: 'Todos', serve: () => true, vazio: '' },
  { id: 'meus', nome: 'Feitos por mim', serve: (b) => !b.dono, vazio: 'Você ainda não enviou nenhum jogo seu.' },
  { id: 'recebidos', nome: 'Compartilhados comigo', serve: (b) => Boolean(b.dono), vazio: 'Ninguém compartilhou um bolão com você ainda. Passe o seu @ para quem organiza o bolão.' },
  { id: 'dividi', nome: 'Compartilhei', serve: (b) => !b.dono && b.membros.length > 0, vazio: 'Você ainda não compartilhou nenhum bolão. Abra um bolão seu e toque em Compartilhar.' },
];

function Item({ b }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState('');
  const c = b.resultado && conferirTudo(b.jogos, b.resultado, b.loteria);
  return (
    <li className="bolao">
      <Link to={`/bolao/${b.id}`}>
        <span className="bolao-nome">{b.nome}</span>
        <span className="bolao-info">{loteria(b.loteria).nome}{b.concurso ? `, concurso ${b.concurso}` : ''}, {contar(b.jogos.length)}</span>
        {b.dono
          ? <span className="bolao-de"><Icone nome="grupo" tam={16} /><span>Compartilhado por {b.dono.nome}{b.dono.arroba ? ` (@${b.dono.arroba})` : ''}. Você pode {emPalavras(b.pode)}.</span></span>
          : b.membros.length > 0 && <span className="bolao-de meu"><Icone nome="grupo" tam={16} /><span>Feito por você e compartilhado com {nomes(b.membros)}</span></span>}
        {!c ? <span className="selo espera">Falta conferir</span> : c.premiados ? <span className="selo premio">{resumo(c.grupos)}</span> : <span className="selo">Conferido, sem prêmio</span>}
        <span className="bolao-prazo">Sai do sistema em {dias(b)} {dias(b) === 1 ? 'dia' : 'dias'}</span>
      </Link>
      <div className="bolao-acoes">
        {c && <BotaoRelatorio b={b} r={b.resultado} aoErro={setErro} />}
        <Link to={`/bolao/${b.id}`} className="botao claro">{c ? 'Abrir bolão' : 'Abrir e conferir'}</Link>
        <button type="button" className="botao-texto bolao-abrir" aria-expanded={aberto} aria-label={`${aberto ? 'Esconder' : 'Ver'} jogos de ${b.nome}`} onClick={() => setAberto(!aberto)}>{aberto ? 'Esconder jogos' : `Ver ${b.jogos.length === 1 ? 'o jogo' : `os ${b.jogos.length} jogos`} aqui`}</button>
      </div>
      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {aberto && (
        <ul className="bolao-jogos">
          {b.jogos.map((j, i) => {
            const q = c?.lista.find((x) => x.id === j.id);
            return (
              <li key={j.id} className={j.dezenas.length > 7 ? 'grande' : ''}>
                <span>{j.nome || `Jogo ${i + 1}`}</span>
                <Dezenas lista={j.dezenas} lot={b.loteria} extra={j.extra} certas={q?.certas || []} extraCerto={q?.extraCerto} saiu={b.resultado?.extra} />
                {q?.faixa && <strong>{q.faixa.nome}</strong>}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

export default function Painel() {
  const { boloes, pessoa } = useSistema();
  const [filtro, setFiltro] = useState('todos');
  const aviso = useLocation().state?.aviso;
  if (!boloes) return <div className="carregando" role="status">Buscando seus jogos…</div>;
  const f = FILTROS.find((x) => x.id === filtro);
  const lista = boloes.filter(f.serve);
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
      {aviso && <p className="aviso atencao" role="status"><Icone nome="alerta" />{aviso}</p>}
      {boloes.length ? (
        <>
          <div className="filtros" role="group" aria-label="Mostrar">
            {FILTROS.map((x) => {
              const n = boloes.filter(x.serve).reduce((s, b) => s + b.jogos.length, 0);
              return <button type="button" key={x.id} aria-pressed={filtro === x.id} onClick={() => setFiltro(x.id)}>{x.nome} <span>{n}</span></button>;
            })}
          </div>
          {lista.length ? <ul className="boloes">{lista.map((b) => <Item key={b.id} b={b} />)}</ul> : <p className="nota">{f.vazio}</p>}
          <p className="nota">Os números ao lado de cada filtro contam jogos. Eles ficam salvos por {DIAS} dias, o mesmo prazo para retirar o prêmio.</p>
        </>
      ) : (
        <section className="vazio">
          <p>Aqui vão aparecer os jogos que você enviar e os que compartilharem com você. Comece pelo PDF do bolão ou fotografe os recibos agora.</p>
          <div className="acoes">
            <Link to="/novo" className="botao"><Icone nome="enviar" />Enviar PDF ou foto</Link>
            <Link to="/novo?camera=1" className="botao claro"><Icone nome="camera" />Fotografar recibos</Link>
          </div>
        </section>
      )}
    </>
  );
}
