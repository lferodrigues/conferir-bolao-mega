import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { agora, apagarBolao, explicar, guardarResultado, mudarBolao, mudarJogo, removerJogo, sairDoBolao } from '../dados/firebase.js';
import { buscarResultado } from '../dados/resultado.js';
import { conferirTudo, dd, resumo, trevos } from '../comum/conferencia.js';
import { loteria, reais } from '../comum/loterias.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';
import Dezenas from '../partes/Dezenas.jsx';
import EditarJogo from '../partes/Volante.jsx';
import Modal from '../partes/Modal.jsx';
import DigitarResultado from '../partes/DigitarResultado.jsx';
import Arquivos from '../partes/Arquivos.jsx';
import Compartilhar from '../partes/Compartilhar.jsx';
import { emPalavras } from '../partes/Permissoes.jsx';

export default function Bolao() {
  const { id } = useParams();
  const { boloes } = useSistema();
  if (!boloes) return <div className="carregando" role="status">Abrindo…</div>;
  const b = boloes.find((x) => x.id === id);
  if (!b) return <Navigate to="/painel" replace />;
  return <Aberto key={id} b={b} />;
}

const ROTULO = { trevos: 'Trevos', mes: 'Mês da Sorte', time: 'Time do Coração' };

function Sorteio({ l, dezenas }) {
  return <ol className={`bolas ${l.tipo}`}>{dezenas.map((n, i) => <li key={i}>{l.tipo === 'palpites' && <small>{i + 1}</small>}{l.tipo === 'bilhete' ? <><small>{i + 1}º</small>{n}</> : dd(n)}</li>)}</ol>;
}

function Aberto({ b }) {
  const ir = useNavigate();
  const [concurso, setConcurso] = useState(b.concurso ? String(b.concurso) : '');
  const [estado, setEstado] = useState(''); // buscando | ''
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState(useLocation().state?.aviso || '');
  const [agoraMesmo, setAgoraMesmo] = useState(false);
  const [filtro, setFiltro] = useState('todos');
  const [editar, setEditar] = useState(null);
  const [apagar, setApagar] = useState(false);
  const [dividir, setDividir] = useState(false);
  const [meuResultado, setMeuResultado] = useState(null); // conferência de quem recebeu o bolão: não é salva
  const recebido = Boolean(b.dono);
  const pode = recebido ? b.pode : { adicionar: true, editar: true, remover: true, baixar: true };
  const [tirar, setTirar] = useState(null); // jogo a remover
  const l = loteria(b.loteria);

  const r = b.resultado || meuResultado;
  const c = useMemo(() => r && conferirTudo(b.jogos.map((j, i) => ({ ...j, ordem: i + 1 })), r, b.loteria), [b.jogos, b.loteria, r]);

  async function aplicar(res) {
    if (pode.editar) await guardarResultado(b, res); else setMeuResultado(res);
    setAgoraMesmo(true);
    setFiltro('todos');
  }

  async function buscar() {
    setErro(''); setRecado('');
    const n = Number(concurso);
    if (!n) { setErro('Informe o número do concurso. Ele vem impresso no recibo.'); return; }
    setEstado('buscando');
    try {
      if (n !== b.concurso && !recebido) await mudarBolao(b.id, { concurso: n });
      const x = await buscarResultado(b.loteria, n);
      if (x.situacao === 'aguardando') {
        setRecado(`O concurso ${n} ainda não foi sorteado${x.data ? `. O sorteio está marcado para ${x.data}` : ''}. O último resultado publicado é o do concurso ${x.ultimo}.`);
      } else await aplicar(x);
    } catch (e) { setErro(e.code ? explicar(e) : e.message); }
    setEstado('');
  }

  async function digitado(res) {
    setErro(''); setRecado('');
    try { await aplicar({ ...res, fonte: 'digitado', concurso: Number(concurso) || null }); } catch (x) { setErro(explicar(x)); }
  }

  const lista = useMemo(() => {
    if (!c) return b.jogos.map((j, i) => ({ ...j, ordem: i + 1, certas: [], acertos: null }));
    const ordenada = [...c.lista].sort((x, y) => x.posicao - y.posicao || y.acertos - x.acertos || x.ordem - y.ordem);
    return filtro === 'premiados' ? ordenada.filter((j) => j.faixa) : ordenada;
  }, [c, b.jogos, filtro]);

  // Na Federal não existe "quantos acertos": ou o bilhete ganhou, ou não.
  const contaAcertos = l.tipo !== 'bilhete';
  const melhorJogo = c && contaAcertos ? `${c.maior} ${c.maior === 1 ? 'acerto' : 'acertos'}` : '';

  function detalhe(j) {
    if (!contaAcertos) return j.faixa ? '' : 'Sem prêmio';
    if (l.id === 'dupla') return j.nota;
    if (j.premios.some((p) => /acertos/.test(p.nome))) return ''; // o nome do prêmio já diz
    return `${j.acertos} ${j.acertos === 1 ? 'acerto' : 'acertos'}${j.nota ? `, ${j.nota}` : ''}`;
  }

  async function enviarResumo() {
    const linhas = c.lista.filter((j) => j.faixa).sort((x, y) => x.posicao - y.posicao)
      .map((j) => `${j.faixa.nome}: ${j.dezenas.map(dd).join(' ')}${j.extra ? `, ${l.campo === 'trevos' ? 'trevos ' : ''}${j.extra.replace(/-/g, l.campo === 'trevos' ? ' e ' : '-')}` : ''}${j.nome ? ` (${j.nome})` : ''}`);
    const texto = [
      b.nome, `${l.nome}${r.concurso ? `, concurso ${r.concurso}` : ''}`, `Resultado: ${r.dezenas.map(dd).join(' ')}`,
      ...(r.dezenas2 ? [`2º sorteio: ${r.dezenas2.map(dd).join(' ')}`] : []), ...(r.extra ? [`${ROTULO[l.campo]}: ${r.extra.replace('-', l.campo === 'trevos' ? ' e ' : '-')}`] : []),
      c.premiados ? `Deu ${resumo(c.grupos)} em ${b.jogos.length} ${b.jogos.length === 1 ? 'jogo' : 'jogos'}.` : `${b.jogos.length} ${b.jogos.length === 1 ? 'jogo conferido' : 'jogos conferidos'}, sem prêmio.${melhorJogo ? ` Melhor jogo: ${melhorJogo}.` : ''}`, ...linhas,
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
          <div className="acoes">
            {pode.adicionar && <Link className="botao" to={`/novo?bolao=${b.id}`}><Icone nome="mais" />Adicionar jogos</Link>}
            <button type="button" className="botao claro" onClick={() => setApagar(true)}>Sair do bolão</button>
          </div>
        ) : (
          <div className="acoes">
            <Link className="botao claro" to={`/novo?bolao=${b.id}`}><Icone nome="mais" />Adicionar jogos</Link>
            <button type="button" className="botao" onClick={() => setDividir(true)}><Icone nome="grupo" />Compartilhar</button>
            <button type="button" className="so-icone" aria-label="Apagar bolão" onClick={() => setApagar(true)}><Icone nome="lixo" /></button>
          </div>
        )}
      </div>

      {recebido && <p className="nota dono-nota">Compartilhado por {b.dono.nome}{b.dono.arroba ? `, @${b.dono.arroba}` : ''}. Você pode {emPalavras(pode)}{pode.editar ? '' : ' e fazer a sua própria conferência'}.</p>}
      {!recebido && b.membros.length > 0 && <p className="nota dono-nota">Compartilhado com {new Intl.ListFormat('pt-BR').format(b.membros.map((m) => `${m.nome} (${emPalavras(m.pode)})`))}.</p>}

      <section className={`resultado ${l.tipo} ${l.K > 7 || l.id === 'dupla' ? 'longo' : ''}`} aria-label="Resultado do sorteio">
        {r ? (
          <>
            <div className="resultado-topo">
              <p>
                {l.nome}{r.concurso ? `, concurso ${r.concurso}` : ''}{r.data ? `, ${r.data}` : ''}
                <small>{r.fonte === 'digitado' ? 'Resultado digitado, não veio da CAIXA' : r.fonte === 'CAIXA' ? 'Fonte: Loterias CAIXA' : `Fonte: ${r.fonte}, que republica os resultados da CAIXA`}</small>
              </p>
              {(pode.editar || !b.resultado) && <button type="button" className="botao-texto invertido" onClick={() => fazer(async () => { if (b.resultado) await guardarResultado(b, null); setMeuResultado(null); setAgoraMesmo(false); })}>Trocar resultado</button>}
            </div>
            {r.dezenas2 && <h3>1º sorteio</h3>}
            <Sorteio l={l} dezenas={r.dezenas} />
            {r.dezenas2 && <><h3>2º sorteio</h3><Sorteio l={l} dezenas={r.dezenas2} /></>}
            {r.extra && (l.campo === 'trevos'
              ? <div className="sorteio-extra"><h3>Trevos</h3><ol className="bolas trevo">{trevos(r.extra).map((t) => <li key={t}>{t}</li>)}</ol></div>
              : <p><strong>{ROTULO[l.campo]}:</strong> {r.extra}</p>)}
          </>
        ) : (
          <>
            <div className="buscar">
              <label className="campo"><span>Concurso</span><input value={concurso} inputMode="numeric" placeholder={String(l.conc)} onChange={(e) => setConcurso(e.target.value.replace(/\D/g, '').slice(0, 5))} /></label>
              <button type="button" className="botao lima" onClick={buscar} disabled={estado === 'buscando'}><Icone nome="busca" />{estado === 'buscando' ? 'Buscando…' : 'Buscar resultado oficial'}</button>
            </div>
            <DigitarResultado lot={b.loteria} aoEnviar={digitado} />
          </>
        )}
      </section>

      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {recado && <p className="aviso atencao" role="status"><Icone nome="alerta" />{recado}</p>}

      {c && (
        <section className={c.premiados ? 'placar ganhou' : 'placar'} role="status">
          <div>
            <h2>{c.premiados ? `Deu ${resumo(c.grupos)}!` : 'Nenhum jogo premiado'}</h2>
            <p>
              {c.premiados
                ? `${c.premiados} de ${b.jogos.length} ${b.jogos.length === 1 ? 'jogo' : 'jogos'} com prêmio.${c.valor ? ` Pelos valores divulgados, ${reais(c.valor)} no total. Confirme o valor na lotérica.` : ''}`
                : `${b.jogos.length} ${b.jogos.length === 1 ? 'jogo conferido' : 'jogos conferidos'}.${melhorJogo ? ` O melhor fez ${melhorJogo}.` : ''}`}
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
          <li key={j.id} className={`jogo ${j.faixa ? (j.posicao <= 1 ? 'ganhou topo' : 'ganhou') : ''} ${j.dezenas.length > 7 ? 'grande' : ''}`}>
            <span className="jogo-dono">{j.nome || `Jogo ${j.ordem}`}</span>
            <Dezenas lista={j.dezenas} certas={j.certas} animar={agoraMesmo} lot={b.loteria} extra={j.extra} extraCerto={j.extraCerto} saiu={r?.extra} />
            {j.acertos !== null && (
              <span className="jogo-acertos">
                {j.faixa && <strong>{j.faixa.nome}</strong>}
                {j.premios.slice(1).filter((p) => p.nome !== j.faixa.nome && !(j.dezenas.length > l.min)).map((p) => <strong key={p.nome}>{p.nome}</strong>)}
                {detalhe(j)}
              </span>
            )}
            {(pode.editar || pode.remover) && (
              <span className="jogo-botoes">
                {pode.editar && <button type="button" className="so-icone" aria-label={`Corrigir ${j.nome || `jogo ${j.ordem}`}`} onClick={() => setEditar(j)}><Icone nome="editar" /></button>}
                {pode.remover && <button type="button" className="so-icone" aria-label={`Remover ${j.nome || `jogo ${j.ordem}`}`} onClick={() => setTirar(j)}><Icone nome="lixo" /></button>}
              </span>
            )}
          </li>
        ))}
      </ul>

      {(!recebido || pode.baixar) && <Arquivos b={b} dias={Math.max(1, Math.ceil((b.expiraEm - agora()) / 864e5))} />}

      {editar && (
        <EditarJogo jogo={editar} lot={b.loteria} aoFechar={() => setEditar(null)} aoSalvar={(d) => fazer(async () => { await mudarJogo(b, { ...d, id: editar.id }); setEditar(null); })} />
      )}
      {tirar && (
        <Modal titulo={b.jogos.length > 1 ? 'Remover este jogo?' : 'Este é o único jogo'} aoFechar={() => setTirar(null)}>
          {b.jogos.length > 1
            ? <><Dezenas lista={tirar.dezenas} lot={b.loteria} extra={tirar.extra} /><p>O jogo sai de “{b.nome}” para todos que veem este bolão. Não dá para desfazer.</p></>
            : <p>Um bolão precisa ter pelo menos um jogo. {recebido ? `Para tirar tudo, fale com ${b.dono.nome}.` : 'Para tirar tudo, apague o bolão.'}</p>}
          <div className="acoes">
            <button type="button" className="botao claro" onClick={() => setTirar(null)}>{b.jogos.length > 1 ? 'Manter jogo' : 'Fechar'}</button>
            {b.jogos.length > 1 && <button type="button" className="botao perigo" onClick={() => { const { id } = tirar; setTirar(null); fazer(() => removerJogo(b, id)); }}>Remover jogo</button>}
          </div>
        </Modal>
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
          <p>Os {b.jogos.length} jogos e os recibos de “{b.nome}” saem do sistema agora, também para quem recebeu este bolão. Não dá para desfazer.</p>
          <div className="acoes">
            <button type="button" className="botao claro" onClick={() => setApagar(false)}>Manter</button>
            <button type="button" className="botao perigo" onClick={() => fazer(async () => { await apagarBolao(b.id); ir('/painel', { replace: true }); })}>Apagar bolão</button>
          </div>
        </Modal>
      )}
    </>
  );
}
