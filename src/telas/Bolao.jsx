import { useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { apagarBolao, explicar, guardarResultado, mudarBolao, mudarJogo, sairDoBolao } from '../dados/firebase.js';
import { buscarResultado } from '../dados/resultado.js';
import { conferirTudo, dd, FAIXAS } from '../comum/conferencia.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';
import Dezenas from '../partes/Dezenas.jsx';
import EditarJogo from '../partes/Volante.jsx';
import Modal from '../partes/Modal.jsx';
import Compartilhar from '../partes/Compartilhar.jsx';
import { resumo } from './Painel.jsx';

const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const VAZIO = ['', '', '', '', '', ''];

export default function Bolao() {
  const { id } = useParams();
  const { boloes } = useSistema();
  if (!boloes) return <div className="carregando" role="status">Abrindo…</div>;
  const b = boloes.find((x) => x.id === id);
  if (!b) return <Navigate to="/painel" replace />;
  return <Aberto key={id} b={b} />;
}

function Aberto({ b }) {
  const ir = useNavigate();
  const [concurso, setConcurso] = useState(b.concurso ? String(b.concurso) : '');
  const [casas, setCasas] = useState(VAZIO);
  const [estado, setEstado] = useState(''); // buscando | ''
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState('');
  const [agoraMesmo, setAgoraMesmo] = useState(false);
  const [filtro, setFiltro] = useState('todos');
  const [editar, setEditar] = useState(null);
  const [apagar, setApagar] = useState(false);
  const [dividir, setDividir] = useState(false);
  const [meuResultado, setMeuResultado] = useState(null); // conferência de quem recebeu o bolão: não é salva
  const recebido = Boolean(b.dono);
  const refs = useRef([]);

  const r = b.resultado || meuResultado;
  const c = useMemo(() => r && conferirTudo(b.jogos.map((j, i) => ({ ...j, ordem: i + 1 })), r.dezenas, r.premios), [b.jogos, r]);

  const numeros = casas.map(Number);
  const faltam = casas.some((x) => !x);
  const casaRuim = (i) => casas[i] && (numeros[i] < 1 || numeros[i] > 60 || (casas[i].length === 2 && numeros.indexOf(numeros[i]) !== i));

  async function aplicar(res) {
    if (recebido) setMeuResultado(res); else await guardarResultado(b.id, res);
    setAgoraMesmo(true);
    setFiltro('todos');
  }

  async function buscar() {
    setErro(''); setRecado('');
    const n = Number(concurso);
    if (!n) { setErro('Informe o número do concurso. Ele vem impresso no recibo, ao lado de "CONC".'); return; }
    setEstado('buscando');
    try {
      if (n !== b.concurso && !recebido) await mudarBolao(b.id, { concurso: n });
      const x = await buscarResultado(n);
      if (x.situacao === 'aguardando') {
        setRecado(`O concurso ${n} ainda não foi sorteado${x.data ? `. O sorteio está marcado para ${x.data}` : ''}. O último resultado publicado é o do concurso ${x.ultimo}.`);
      } else await aplicar(x);
    } catch (e) { setErro(e.code ? explicar(e) : e.message); }
    setEstado('');
  }

  async function digitado(e) {
    e.preventDefault();
    setErro(''); setRecado('');
    if (faltam || casas.some((_, i) => casaRuim(i)) || new Set(numeros).size < 6) { setErro('Digite as 6 dezenas sorteadas, diferentes entre si, de 01 a 60.'); return; }
    try {
      const n = Number(concurso) || null;
      await aplicar({ dezenas: [...numeros].sort((x, y) => x - y), fonte: 'digitado', concurso: n });
    } catch (x) { setErro(explicar(x)); }
  }

  function digitar(i, valor) {
    const so = valor.replace(/\D/g, '');
    if (so.length > 2) { // colou todas as dezenas de uma vez
      const l = (valor.match(/\d{1,2}/g) || []).slice(0, 6);
      setCasas([...l, ...VAZIO].slice(0, 6));
      refs.current[Math.min(5, l.length)]?.focus();
      return;
    }
    setCasas((k) => k.map((x, q) => (q === i ? so : x)));
    if (so.length === 2) refs.current[i + 1]?.focus();
  }

  const lista = useMemo(() => {
    if (!c) return b.jogos.map((j, i) => ({ ...j, ordem: i + 1, certas: [], acertos: null }));
    const l = [...c.lista].sort((x, y) => y.acertos - x.acertos || x.ordem - y.ordem);
    return filtro === 'premiados' ? l.filter((j) => j.faixa) : l;
  }, [c, b.jogos, filtro]);

  async function enviarResumo() {
    const linhas = c.lista.filter((j) => j.faixa).sort((x, y) => y.acertos - x.acertos)
      .map((j) => `${j.faixa.curto}: ${j.dezenas.map(dd).join(' ')}${j.nome ? ` (${j.nome})` : ''}`);
    const texto = [
      `${b.nome}${r.concurso ? `, concurso ${r.concurso}` : ''}`, `Resultado: ${r.dezenas.map(dd).join(' ')}`,
      c.premiados ? `Deu ${resumo(c.conta)} em ${b.jogos.length} jogos.` : `${b.jogos.length} jogos conferidos, sem prêmio. Melhor jogo: ${c.maior} ${c.maior === 1 ? 'acerto' : 'acertos'}.`, ...linhas,
    ].join('\n');
    try {
      if (navigator.share) await navigator.share({ text: texto });
      else { await navigator.clipboard.writeText(texto); setRecado('Resumo copiado. Cole na conversa do grupo.'); }
    } catch (e) { if (e.name !== 'AbortError') setErro('Não consegui compartilhar por aqui.'); }
  }

  const fazer = async (f) => { setErro(''); try { await f(); } catch (e) { setErro(explicar(e)); } };

  return (
    <>
      <Link to="/painel" className="volta"><Icone nome="voltar" />Meus jogos</Link>
      <div className="cabeca">
        <h1>{b.nome}</h1>
        {recebido ? (
          <button type="button" className="botao claro" onClick={() => setApagar(true)}>Sair do bolão</button>
        ) : (
          <div className="acoes">
            <Link className="botao claro" to={`/novo?bolao=${b.id}`}><Icone nome="mais" />Adicionar jogos</Link>
            <button type="button" className="botao" onClick={() => setDividir(true)}><Icone nome="grupo" />Compartilhar</button>
            <button type="button" className="so-icone" aria-label="Apagar bolão" onClick={() => setApagar(true)}><Icone nome="lixo" /></button>
          </div>
        )}
      </div>

      {recebido && <p className="nota dono-nota">Compartilhado por {b.dono.nome}{b.dono.arroba ? `, @${b.dono.arroba}` : ''}. Você pode ver e conferir; só essa pessoa muda os jogos.</p>}

      <section className="resultado" aria-label="Resultado do sorteio">
        {r ? (
          <>
            <div className="resultado-topo">
              <p>
                Resultado{r.concurso ? ` do concurso ${r.concurso}` : ''}{r.data ? `, ${r.data}` : ''}
                <small>{r.fonte === 'digitado' ? `Digitado por ${recebido && b.resultado ? b.dono.nome : 'você'}` : r.fonte === 'CAIXA' ? 'Fonte: Loterias CAIXA' : `Fonte: ${r.fonte}, que republica os resultados da CAIXA`}</small>
              </p>
              {(!recebido || !b.resultado) && <button type="button" className="botao-texto invertido" onClick={() => fazer(async () => { if (recebido) setMeuResultado(null); else await guardarResultado(b.id, null); setAgoraMesmo(false); setCasas(VAZIO); })}>Trocar resultado</button>}
            </div>
            <ol className="bolas">{r.dezenas.map((n) => <li key={n}>{dd(n)}</li>)}</ol>
          </>
        ) : (
          <>
            <div className="buscar">
              <label className="campo"><span>Concurso</span><input value={concurso} inputMode="numeric" placeholder="3100" onChange={(e) => setConcurso(e.target.value.replace(/\D/g, '').slice(0, 5))} /></label>
              <button type="button" className="botao lima" onClick={buscar} disabled={estado === 'buscando'}><Icone nome="busca" />{estado === 'buscando' ? 'Buscando…' : 'Buscar resultado oficial'}</button>
            </div>
            <form className="digitar" onSubmit={digitado}>
              <fieldset>
                <legend>Ou digite as dezenas sorteadas</legend>
                <div className="casas">
                  {casas.map((v, i) => (
                    <input key={i} ref={(el) => { refs.current[i] = el; }} value={v} inputMode="numeric" aria-label={`${i + 1}ª dezena`} aria-invalid={!!casaRuim(i)}
                      onChange={(e) => digitar(i, e.target.value)} onFocus={(e) => e.target.select()}
                      onBlur={() => setCasas((k) => k.map((x, q) => (q === i && x.length === 1 && x !== '0' ? '0' + x : x)))}
                      onKeyDown={(e) => { if (e.key === 'Backspace' && !v) refs.current[i - 1]?.focus(); }} />
                  ))}
                </div>
              </fieldset>
              <button type="submit" className="botao contorno">Conferir</button>
            </form>
          </>
        )}
      </section>

      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {recado && <p className="aviso atencao" role="status"><Icone nome="alerta" />{recado}</p>}

      {c && (
        <section className={c.premiados ? 'placar ganhou' : 'placar'} role="status">
          <div>
            <h2>{c.premiados ? `Deu ${resumo(c.conta)}!` : 'Nenhum jogo premiado'}</h2>
            <p>
              {c.premiados
                ? `${c.premiados} de ${b.jogos.length} ${b.jogos.length === 1 ? 'jogo' : 'jogos'} com prêmio.${c.valor ? ` Pelos valores divulgados, ${reais(c.valor)} no total. Confirme o valor na lotérica.` : ''}`
                : `${b.jogos.length} ${b.jogos.length === 1 ? 'jogo conferido' : 'jogos conferidos'}. O melhor fez ${c.maior} ${c.maior === 1 ? 'acerto' : 'acertos'}.`}
            </p>
          </div>
          <button type="button" className="botao claro" onClick={enviarResumo}><Icone nome="dividir" />Enviar resumo</button>
        </section>
      )}

      <div className="lista-topo">
        <h2>{b.jogos.length} {b.jogos.length === 1 ? 'jogo' : 'jogos'}</h2>
        {c?.premiados > 0 && (
          <div className="abas" role="group" aria-label="Filtrar jogos">
            <button type="button" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>Todos</button>
            <button type="button" aria-pressed={filtro === 'premiados'} onClick={() => setFiltro('premiados')}>Premiados</button>
          </div>
        )}
      </div>
      <ul className="jogos">
        {lista.map((j) => (
          <li key={j.id} className={j.faixa ? `jogo f${j.acertos}` : 'jogo'}>
            <span className="jogo-dono">{j.nome || `Jogo ${j.ordem}`}</span>
            <Dezenas lista={j.dezenas} certas={j.certas} animar={agoraMesmo} />
            {j.acertos !== null && (
              <span className="jogo-acertos">{j.faixa ? <strong>{FAIXAS[j.acertos].nome}</strong> : null}{j.acertos} {j.acertos === 1 ? 'acerto' : 'acertos'}</span>
            )}
            {!recebido && <button type="button" className="so-icone" aria-label={`Corrigir ${j.nome || `jogo ${j.ordem}`}`} onClick={() => setEditar(j)}><Icone nome="editar" /></button>}
          </li>
        ))}
      </ul>

      {editar && (
        <EditarJogo jogo={editar} aoFechar={() => setEditar(null)} aoSalvar={(d) => fazer(async () => { await mudarJogo(b.id, { ...d, id: editar.id }); setEditar(null); })} />
      )}
      {dividir && <Compartilhar b={b} aoFechar={() => setDividir(false)} />}
      {apagar && recebido && (
        <Modal titulo="Sair deste bolão?" aoFechar={() => setApagar(false)}>
          <p>“{b.nome}” some da sua lista. Para voltar a ver, {b.dono.nome} precisa compartilhar de novo.</p>
          <div className="acoes">
            <button type="button" className="botao claro" onClick={() => setApagar(false)}>Ficar</button>
            <button type="button" className="botao perigo" onClick={() => fazer(async () => { await sairDoBolao(b); ir('/painel', { replace: true }); })}>Sair do bolão</button>
          </div>
        </Modal>
      )}
      {apagar && !recebido && (
        <Modal titulo="Apagar este bolão?" aoFechar={() => setApagar(false)}>
          <p>Os {b.jogos.length} jogos de “{b.nome}” saem do sistema agora, também para quem recebeu este bolão. Não dá para desfazer.</p>
          <div className="acoes">
            <button type="button" className="botao claro" onClick={() => setApagar(false)}>Manter</button>
            <button type="button" className="botao perigo" onClick={() => fazer(async () => { await apagarBolao(b.id); ir('/painel', { replace: true }); })}>Apagar bolão</button>
          </div>
        </Modal>
      )}
    </>
  );
}
