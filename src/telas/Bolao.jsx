import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { agora, apagarBolao, explicar, guardarResultado, linkDeVisita, mudarBolao, mudarJogo, removerJogo, sairDoBolao } from '../dados/firebase.js';
import { buscarResultado } from '../dados/resultado.js';
import { conferirTudo, dd, resumo } from '../comum/conferencia.js';
import { loteria } from '../comum/loterias.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';
import Dezenas from '../partes/Dezenas.jsx';
import EditarJogo from '../partes/Volante.jsx';
import Modal from '../partes/Modal.jsx';
import DigitarResultado from '../partes/DigitarResultado.jsx';
import Arquivos from '../partes/Arquivos.jsx';
import BaixarRelatorio from '../partes/BaixarRelatorio.jsx';
import { ListaJogos, Placar, ROTULO, Resultado, melhorJogo } from '../partes/Conferido.jsx';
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

function Aberto({ b }) {
  const ir = useNavigate();
  const [concurso, setConcurso] = useState(b.concurso ? String(b.concurso) : '');
  const [estado, setEstado] = useState(''); // buscando | ''
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState(useLocation().state?.aviso || '');
  const [agoraMesmo, setAgoraMesmo] = useState(false);
  const [editar, setEditar] = useState(null);
  const [apagar, setApagar] = useState(false);
  const [dividir, setDividir] = useState(false);
  const [pdf, setPdf] = useState(false);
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
        setRecado(`O resultado do concurso ${n} ainda não foi publicado${x.data ? `. O sorteio é em ${x.data}` : ''}. O último resultado publicado é o do concurso ${x.ultimo}. Se você já tem os números, digite-os acima e toque em Conferir.`);
      } else await aplicar(x);
    } catch (e) { setErro(e.code ? explicar(e) : e.message); }
    setEstado('');
  }

  async function digitado(res) {
    setErro(''); setRecado('');
    try { await aplicar({ ...res, fonte: 'digitado', concurso: Number(concurso) || null }); } catch (x) { setErro(explicar(x)); }
  }

  async function enviarResumo() {
    const linhas = c.lista.filter((j) => j.faixa).sort((x, y) => x.posicao - y.posicao)
      .map((j) => `${j.faixa.nome}: ${j.dezenas.map(dd).join(' ')}${j.extra ? `, ${l.campo === 'trevos' ? 'trevos ' : ''}${j.extra.replace(/-/g, l.campo === 'trevos' ? ' e ' : '-')}` : ''}${j.nome ? ` (${j.nome})` : ''}`);
    const texto = [
      b.nome, `${l.nome}${r.concurso ? `, concurso ${r.concurso}` : ''}`, `Resultado: ${r.dezenas.map(dd).join(' ')}`,
      ...(r.dezenas2 ? [`2º sorteio: ${r.dezenas2.map(dd).join(' ')}`] : []), ...(r.extra ? [`${ROTULO[l.campo]}: ${r.extra.replace('-', l.campo === 'trevos' ? ' e ' : '-')}`] : []),
      c.premiados ? `Deu ${resumo(c.grupos)} em ${b.jogos.length} ${b.jogos.length === 1 ? 'jogo' : 'jogos'}.` : `${b.jogos.length} ${b.jogos.length === 1 ? 'jogo conferido' : 'jogos conferidos'}, sem prêmio.${melhorJogo(c, l) ? ` Melhor jogo: ${melhorJogo(c, l)}.` : ''}`, ...linhas,
    ].join('\n');
    try {
      if (navigator.share) await navigator.share({ text: texto });
      else { await navigator.clipboard.writeText(texto); setRecado('Resumo copiado. Cole na conversa do grupo.'); }
    } catch (e) { if (e.name !== 'AbortError') setErro('Não consegui compartilhar por aqui.'); }
  }

  const baixar = async (link) => (await import('../relatorio.js')).baixarRelatorio({ b, r, c, link });
  // Só o dono liga o link de visitante. Quem recebeu o bolão usa o que já estiver ligado.
  async function relatorio() {
    if (!recebido) { setPdf(true); return; }
    setErro(''); setEstado('relatorio');
    try { await baixar(b.visita ? linkDeVisita(b.visita) : ''); } catch (e) { console.warn('relatório', e); setErro('Não consegui montar o PDF. Confira a internet, recarregue a página e tente de novo.'); }
    setEstado('');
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

      <Resultado
        l={l} r={r}
        trocar={(pode.editar || !b.resultado) && <button type="button" className="botao-texto invertido" onClick={() => fazer(async () => { if (b.resultado) await guardarResultado(b, null); setMeuResultado(null); setAgoraMesmo(false); })}>Trocar resultado</button>}
        vazio={(
          <>
            <div className="buscar">
              <label className="campo"><span>Concurso</span><input value={concurso} inputMode="numeric" placeholder={String(l.conc)} onChange={(e) => setConcurso(e.target.value.replace(/\D/g, '').slice(0, 5))} /></label>
              <button type="button" className="botao lima" onClick={buscar} disabled={estado === 'buscando'}><Icone nome="busca" />{estado === 'buscando' ? 'Buscando…' : 'Buscar resultado oficial'}</button>
            </div>
            <DigitarResultado lot={b.loteria} aoEnviar={digitado} />
          </>
        )}
      />

      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {recado && <p className="aviso atencao" role="status"><Icone nome="alerta" />{recado}</p>}

      {c && (
        <Placar b={b} l={l} c={c}>
          <button type="button" className="botao" onClick={relatorio} disabled={estado === 'relatorio'}><Icone nome="baixar" />{estado === 'relatorio' ? 'Montando PDF…' : 'Baixar relatório em PDF'}</button>
          <button type="button" className="botao claro" onClick={enviarResumo}><Icone nome="dividir" />Enviar resumo</button>
        </Placar>
      )}
      {!c && (
        <section className="placar">
          <div><h2>Relatório em PDF</h2><p>O botão libera assim que o bolão tiver o resultado. Busque o oficial ou digite os números sorteados, logo acima.</p></div>
          <div className="acoes"><button type="button" className="botao" disabled><Icone nome="baixar" />Baixar relatório em PDF</button></div>
        </section>
      )}
      {!recebido && b.visita && <p className="nota">O link de visitante está ligado: quem tiver o PDF ou o link vê este bolão sem login. <button type="button" className="botao-texto" onClick={() => setPdf(true)}>Copiar ou desligar</button></p>}

      <ListaJogos
        key={agoraMesmo ? 'novo' : 'salvo'} b={b} l={l} r={r} c={c} animar={agoraMesmo}
        botoes={(pode.editar || pode.remover) && ((j) => (
          <span className="jogo-botoes">
            {pode.editar && <button type="button" className="so-icone" aria-label={`Corrigir ${j.nome || `jogo ${j.ordem}`}`} onClick={() => setEditar(j)}><Icone nome="editar" /></button>}
            {pode.remover && <button type="button" className="so-icone" aria-label={`Remover ${j.nome || `jogo ${j.ordem}`}`} onClick={() => setTirar(j)}><Icone nome="lixo" /></button>}
          </span>
        ))}
      />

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
      {pdf && <BaixarRelatorio b={b} podeBaixar={Boolean(c)} aoBaixar={baixar} aoFechar={() => setPdf(false)} />}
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
