// Resultado, placar e lista de jogos: iguais para quem está logado e para o visitante.
import { useMemo, useState } from 'react';
import { dd, resumo, trevos } from '../comum/conferencia.js';
import { reais } from '../comum/loterias.js';
import Dezenas from './Dezenas.jsx';

export const ROTULO = { trevos: 'Trevos', mes: 'Mês da Sorte', time: 'Time do Coração' };
const jogos = (n) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`;

function Sorteio({ l, dezenas }) {
  return <ol className={`bolas ${l.tipo}`}>{dezenas.map((n, i) => <li key={i}>{l.tipo === 'palpites' && <small>{i + 1}</small>}{l.tipo === 'bilhete' ? <><small>{i + 1}º</small>{n}</> : dd(n)}</li>)}</ol>;
}

/** Caixa azul. Sem resultado, mostra "vazio". */
export function Resultado({ l, r, trocar, vazio }) {
  return (
    <section className={`resultado ${l.tipo} ${l.K > 7 || l.id === 'dupla' ? 'longo' : ''}`} aria-label="Resultado do sorteio">
      {r ? (
        <>
          <div className="resultado-topo">
            <p>
              {l.nome}{r.concurso ? `, concurso ${r.concurso}` : ''}{r.data ? `, ${r.data}` : ''}
              <small>{r.fonte === 'digitado' ? 'Resultado digitado, não veio da CAIXA' : r.fonte === 'CAIXA' ? 'Fonte: Loterias CAIXA' : `Fonte: ${r.fonte}, que republica os resultados da CAIXA`}</small>
            </p>
            {trocar}
          </div>
          {r.dezenas2 && <h3>1º sorteio</h3>}
          <Sorteio l={l} dezenas={r.dezenas} />
          {r.dezenas2 && <><h3>2º sorteio</h3><Sorteio l={l} dezenas={r.dezenas2} /></>}
          {r.extra && (l.campo === 'trevos'
            ? <div className="sorteio-extra"><h3>Trevos</h3><ol className="bolas trevo">{trevos(r.extra).map((t) => <li key={t}>{t}</li>)}</ol></div>
            : <p><strong>{ROTULO[l.campo]}:</strong> {r.extra}</p>)}
        </>
      ) : vazio}
    </section>
  );
}

// Na Federal não existe "quantos acertos": ou o bilhete ganhou, ou não.
export const melhorJogo = (c, l) => (c && l.tipo !== 'bilhete' ? `${c.maior} ${c.maior === 1 ? 'acerto' : 'acertos'}` : '');

export function Placar({ b, l, c, children }) {
  const melhor = melhorJogo(c, l), n = b.jogos.length;
  return (
    <section className={c.premiados ? 'placar ganhou' : 'placar'} role="status">
      <div>
        <h2>{c.premiados ? `Deu ${resumo(c.grupos)}!` : 'Nenhum jogo premiado'}</h2>
        <p>
          {c.premiados
            ? `${c.premiados} de ${jogos(n)} com prêmio.${c.valor ? ` Pelos valores divulgados, ${reais(c.valor)} no total. Confirme o valor na lotérica.` : ''}`
            : `${n} ${n === 1 ? 'jogo conferido' : 'jogos conferidos'}.${melhor ? ` O melhor fez ${melhor}.` : ''}`}
        </p>
      </div>
      <div className="acoes">{children}</div>
    </section>
  );
}

function detalhe(j, l) {
  if (l.tipo === 'bilhete') return j.faixa ? '' : 'Sem prêmio';
  if (l.id === 'dupla') return j.nota;
  if (j.premios.some((p) => /acertos/.test(p.nome))) return ''; // o nome do prêmio já diz
  return `${j.acertos} ${j.acertos === 1 ? 'acerto' : 'acertos'}${j.nota ? `, ${j.nota}` : ''}`;
}

/** botoes(jogo): o que aparece no fim da linha para quem pode mudar o jogo. */
export function ListaJogos({ b, l, r, c, animar = false, botoes }) {
  const [so, setSo] = useState(false); // só os premiados
  const premiados = so && c?.premiados > 0;
  const lista = useMemo(() => {
    if (!c) return b.jogos.map((j, i) => ({ ...j, ordem: i + 1, certas: [], acertos: null }));
    const ordenada = [...c.lista].sort((x, y) => x.posicao - y.posicao || y.acertos - x.acertos || x.ordem - y.ordem);
    return premiados ? ordenada.filter((j) => j.faixa) : ordenada;
  }, [c, b.jogos, premiados]);

  return (
    <>
      <div className="lista-topo">
        <h2>{jogos(b.jogos.length)}</h2>
        {c?.premiados > 0 && (
          <div className="abas" role="group" aria-label="Filtrar jogos">
            <button type="button" aria-pressed={!premiados} onClick={() => setSo(false)}>Todos</button>
            <button type="button" aria-pressed={premiados} onClick={() => setSo(true)}>Premiados</button>
          </div>
        )}
      </div>
      <ul className="jogos">
        {lista.map((j) => (
          <li key={j.id} className={`jogo ${j.faixa ? (j.posicao <= 1 ? 'ganhou topo' : 'ganhou') : ''} ${j.dezenas.length > 7 ? 'grande' : ''}`}>
            <span className="jogo-dono">{j.nome || `Jogo ${j.ordem}`}</span>
            <Dezenas lista={j.dezenas} certas={j.certas} animar={animar} lot={b.loteria} extra={j.extra} extraCerto={j.extraCerto} saiu={r?.extra} />
            {j.acertos !== null && (
              <span className="jogo-acertos">
                {j.faixa && <strong>{j.faixa.nome}</strong>}
                {j.premios.slice(1).filter((p) => p.nome !== j.faixa.nome && !(j.dezenas.length > l.min)).map((p) => <strong key={p.nome}>{p.nome}</strong>)}
                {detalhe(j, l)}
              </span>
            )}
            {botoes && botoes(j)}
          </li>
        ))}
      </ul>
    </>
  );
}
