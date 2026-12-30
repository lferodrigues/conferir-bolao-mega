import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { LIMITE_ARQUIVO, criarBolao, explicar, guardarArquivo, somarJogos } from '../dados/firebase.js';
import { iaLigada, lerComIa } from '../dados/ia.js';
import { lerArquivos, montarPagina } from '../leitor/index.js';
import { faltaExtra, jogoValido, paraTexto } from '../comum/conferencia.js';
import { LOTERIAS, loteria } from '../comum/loterias.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';
import Dezenas from '../partes/Dezenas.jsx';
import Camera from '../partes/Camera.jsx';
import EditarJogo from '../partes/Volante.jsx';
import Modal from '../partes/Modal.jsx';

const id = () => crypto.randomUUID();
const TIPOS = 'application/pdf,image/jpeg,image/png,image/webp';
const comIds = (jogos) => jogos.map((j) => ({ ...j, id: id(), nome: '' }));
const chave = (lot, j) => `${lot}:${paraTexto(j.dezenas)}:${j.extra || ''}`;
const maisComum = (l) => [...new Set(l)].sort((a, b) => l.filter((x) => x === b).length - l.filter((x) => x === a).length)[0];
const FALTA = { trevos: 'Faltam os trevos', mes: 'Falta o Mês da Sorte', time: 'Falta o Time do Coração' };

function Escolha({ valor, aoMudar, automatico, rotulo, disabled }) {
  return (
    <select className="escolha" aria-label={rotulo} value={valor} disabled={disabled} onChange={(e) => aoMudar(e.target.value)}>
      {automatico && <option value="">Descobrir sozinho</option>}
      {LOTERIAS.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}
    </select>
  );
}

export default function Novo() {
  const { boloes } = useSistema();
  const [busca, setBusca] = useSearchParams();
  const ir = useNavigate();
  const pedido = busca.get('bolao'); // adicionar em um bolão que já existe, meu ou recebido com permissão
  const alvo = pedido ? boloes?.find((b) => b.id === pedido && (!b.dono || b.pode.adicionar)) : null;

  const [paginas, setPaginas] = useState([]);
  const [andar, setAndar] = useState(null);
  const [camera, setCamera] = useState(busca.get('camera') === '1');
  const [editar, setEditar] = useState(null); // { pagina, jogo, lot }
  const [ver, setVer] = useState(null);
  const [nome, setNome] = useState('');
  const [concursos, setConcursos] = useState({}); // { mega: '3100' } só o que a pessoa digitou
  const [qual, setQual] = useState(''); // loteria escolhida antes de enviar; vazio = descobrir
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [guardar, setGuardar] = useState(true);
  const [subindo, setSubindo] = useState(''); // 'Guardando arquivo 1 de 2…'
  const [ia, setIa] = useState(false);
  const [sobre, setSobre] = useState(false);
  const entrada = useRef(null);
  const parar = useRef(false);
  const so = alvo ? alvo.loteria : qual || null;

  useEffect(() => { parar.current = false; iaLigada().then(setIa); return () => { parar.current = true; }; }, []);
  useEffect(() => {
    if (!paginas.length || salvando) return;
    const f = (e) => { e.preventDefault(); };
    addEventListener('beforeunload', f);
    return () => removeEventListener('beforeunload', f);
  }, [paginas.length, salvando]);

  const todos = useMemo(() => paginas.flatMap((p) => p.jogos.map((j) => ({ ...j, lot: p.loteria }))), [paginas]);
  const vistos = new Map();
  for (const j of todos) vistos.set(chave(j.lot, j), (vistos.get(chave(j.lot, j)) || 0) + 1);

  // Um bolão para cada loteria. O concurso vem impresso no recibo: usa o que mais aparece.
  const grupos = LOTERIAS.map((l) => {
    const minhas = paginas.filter((p) => p.loteria === l.id);
    const lidos = minhas.map((p) => p.concurso).filter(Boolean);
    const concurso = concursos[l.id] ?? alvo?.concurso ?? maisComum(lidos) ?? '';
    return { l, jogos: minhas.flatMap((p) => p.jogos), concurso, misturado: Boolean(concurso) && lidos.some((c) => c !== Number(concurso)) };
  }).filter((g) => g.jogos.length);

  async function receber(arquivos) {
    const lista = [...arquivos];
    if (!lista.length || andar) return;
    setErro('');
    if (!nome && !alvo) {
      const n = lista[0].name?.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setNome(n && !/^(foto|img|image|scan|whatsapp|photo|pxl|dsc|\d)/i.test(n) ? n.slice(0, 60) : 'Meus jogos');
    }
    setAndar({ feitas: 0, total: 1, nome: '' });
    try {
      await lerArquivos(lista, {
        so, aoAndar: setAndar, cancelado: () => parar.current,
        aoLer: (p) => setPaginas((l) => [...l, { ...p, jogos: comIds(p.jogos) }]),
      });
    } catch (e) { console.error(e); setErro('A leitura parou no meio. Envie o arquivo de novo.'); }
    setAndar(null);
  }

  const mudarPagina = (pid, f) => setPaginas((l) => l.map((p) => (p.id === pid ? f(p) : p)));
  const trocarLoteria = (pid, lot) => mudarPagina(pid, (p) => {
    if (!p.bruto) return { ...p, loteria: lot, jogos: [], concurso: null };
    const nova = montarPagina(p.bruto, lot);
    return { ...p, ...nova, jogos: comIds(nova.jogos) };
  });

  function salvarEdicao(dados) {
    const { pagina, jogo, lot } = editar;
    if (pagina === null) {
      setPaginas((l) => {
        const mao = l.find((p) => p.mao && p.loteria === lot);
        const novo = { ...dados, id: id(), revisar: false, recorte: null };
        if (mao) return l.map((p) => (p === mao ? { ...p, jogos: [...p.jogos, novo] } : p));
        return [...l, { id: id(), mao: true, loteria: lot, titulo: 'Digitados por você', jogos: [novo], concurso: null, aviso: null, imagem: null }];
      });
      if (!nome && !alvo) setNome('Meus jogos');
    } else {
      mudarPagina(pagina, (p) => ({
        ...p, aviso: p.jogos.length ? p.aviso : null,
        jogos: jogo ? p.jogos.map((j) => (j.id === jogo.id ? { ...j, ...dados, revisar: false } : j)) : [...p.jogos, { ...dados, id: id(), revisar: false, recorte: null }],
      }));
    }
    setEditar(null);
  }

  async function reler(p) {
    mudarPagina(p.id, (q) => ({ ...q, ia: 'lendo', iaErro: '' }));
    try {
      const r = await lerComIa(p.imagem);
      mudarPagina(p.id, (q) => {
        const base = { ...q, ia: 'pronta' };
        if (!r.jogos.length) return { ...base, iaErro: 'A IA também não encontrou jogos nesta página.' };
        if (so && r.loteria !== so) return { ...base, iaErro: `A IA leu esta página como ${loteria(r.loteria).nome}.` };
        // A leitura local confirmada fica; a IA completa o que faltava ou estava em dúvida.
        const mesma = r.loteria === q.loteria;
        const certos = mesma ? q.jogos.filter((j) => !j.revisar) : [];
        const daIa = new Map(r.jogos.map((j) => [paraTexto(j.dezenas), j]));
        const mantidos = certos.map((j) => ({ ...j, extra: j.extra || daIa.get(paraTexto(j.dezenas))?.extra || '' }));
        const tem = new Set(certos.map((j) => paraTexto(j.dezenas)));
        const novos = r.jogos.filter((j) => !tem.has(paraTexto(j.dezenas))).map((j) => ({ ...j, id: id(), nome: r.nome, revisar: true, recorte: null }));
        return {
          ...base, loteria: r.loteria, concurso: (mesma && q.concurso) || r.concurso,
          jogos: [...mantidos, ...novos].map((j) => ({ ...j, nome: j.nome || r.nome })),
          aviso: novos.length ? 'A IA acrescentou jogos nesta página. Compare com o comprovante.' : q.aviso,
        };
      });
    } catch (e) { mudarPagina(p.id, (q) => ({ ...q, ia: '', iaErro: e.message })); }
  }

  const ruins = todos.filter((j) => !jogoValido(j, j.lot)).length;

  const originais = (lot) => [...new Set(paginas.filter((p) => p.original && p.jogos.length && (!lot || p.loteria === lot)).map((p) => p.original))];
  const temArquivo = originais().length > 0;
  const grandes = originais().filter((a) => a.type === 'application/pdf' && a.size > LIMITE_ARQUIVO).map((a) => a.name);

  /** Os jogos já estão salvos: se um arquivo falhar, avisa e segue. */
  async function guardarRecibos(destinos) {
    if (!guardar) return '';
    const fila = destinos.flatMap(([b, lot]) => originais(lot).map((a) => [b, a]));
    const falhas = new Set();
    for (const [i, [b, a]] of fila.entries()) {
      setSubindo(fila.length === 1 ? 'Guardando o arquivo…' : `Guardando arquivo ${i + 1} de ${fila.length}…`);
      try { await guardarArquivo(b, a); } catch (x) { falhas.add(`${a.name || 'Foto'}: ${explicar(x)}`); }
    }
    return falhas.size ? `Os jogos foram salvos, mas não consegui guardar para baixar depois: ${[...falhas].join(' ')}` : '';
  }

  async function salvar(e) {
    e.preventDefault();
    setErro('');
    if (ruins) { setErro('Ainda há jogo com leitura incompleta. Corrija ou remova os jogos marcados em amarelo.'); return; }
    if (alvo && grupos.some((g) => g.l.id !== alvo.loteria)) { setErro(`Este bolão é de ${loteria(alvo.loteria).nome}. Tire os jogos de outra loteria.`); return; }
    if (pedido && !alvo) { setErro('Você não tem mais permissão para adicionar jogos neste bolão. Fale com quem compartilhou.'); return; }
    setSalvando(true);
    try {
      if (alvo) {
        await somarJogos(alvo, todos);
        const aviso = await guardarRecibos([[alvo, null]]);
        ir(`/bolao/${alvo.id}`, { replace: true, state: { aviso } });
        return;
      }
      const ids = [], destinos = [];
      for (const g of grupos) {
        const n = (nome || 'Meus jogos') + (grupos.length > 1 ? `, ${g.l.nome}` : '');
        ids.push(await criarBolao({ loteria: g.l.id, nome: n, concurso: Number(g.concurso) || null, jogos: g.jogos }));
        destinos.push([{ id: ids.at(-1) }, g.l.id]);
      }
      const aviso = await guardarRecibos(destinos);
      ir(ids.length === 1 ? `/bolao/${ids[0]}` : '/painel', { replace: true, state: { aviso } });
    } catch (x) { setErro(explicar(x)); setSalvando(false); }
  }

  if (pedido && !boloes) return <div className="carregando" role="status">Abrindo…</div>;
  if (pedido && !alvo && !paginas.length) return <Navigate to="/painel" replace />;

  const soltar = {
    onDragOver: (e) => { e.preventDefault(); setSobre(true); },
    onDragLeave: () => setSobre(false),
    onDrop: (e) => { e.preventDefault(); setSobre(false); receber(e.dataTransfer.files); },
  };

  return (
    <>
      <Link to={alvo ? `/bolao/${alvo.id}` : '/painel'} className="volta"><Icone nome="voltar" />{alvo ? alvo.nome : 'Meus jogos'}</Link>
      <h1>{alvo ? 'Adicionar jogos' : 'Enviar jogos'}</h1>

      <section className={`entrada ${paginas.length ? 'menor' : ''} ${sobre ? 'sobre' : ''}`} {...soltar}>
        {!paginas.length && !andar && (
          <p>Envie o PDF com os recibos ou fotografe um por um. O sistema lê os números impressos; você só confere.</p>
        )}
        {andar ? (
          <div className="andamento" role="status">
            <p>Lendo {andar.feitas + (andar.feitas < andar.total ? 1 : 0)} de {andar.total}</p>
            <progress max={andar.total} value={andar.feitas} />
          </div>
        ) : (
          <>
            {!alvo && (
              <label className="qual"><span>Loteria</span><Escolha rotulo="Loteria dos jogos" automatico valor={qual} aoMudar={setQual} /></label>
            )}
            <div className="acoes">
              <button type="button" className={paginas.length ? 'botao claro' : 'botao'} onClick={() => entrada.current.click()}><Icone nome="enviar" />{paginas.length ? 'Mais arquivos' : 'Escolher PDF ou fotos'}</button>
              <button type="button" className="botao claro" onClick={() => setCamera(true)}><Icone nome="camera" />Tirar foto agora</button>
              <button type="button" className="botao-texto" onClick={() => setEditar({ pagina: null, jogo: null, lot: so || 'mega' })}>Digitar um jogo</button>
            </div>
          </>
        )}
        <input ref={entrada} type="file" accept={TIPOS} multiple hidden data-teste="arquivo" onChange={(e) => { receber(e.target.files); e.target.value = ''; }} />
      </section>

      {paginas.length > 0 && (
        <form onSubmit={salvar} className="revisao">
          <div className="revisao-lista">
            {paginas.map((p) => {
              const l = loteria(p.loteria);
              return (
                <section key={p.id} className="pagina">
                  <header>
                    <h2>{p.titulo}</h2>
                    <Escolha rotulo={`Loteria de ${p.titulo}`} valor={p.loteria} disabled={Boolean(alvo) || p.mao} aoMudar={(lot) => trocarLoteria(p.id, lot)} />
                    {p.imagem && <button type="button" className="botao-texto" onClick={() => setVer(p)}>Ver página</button>}
                    {ia && p.imagem && p.ia !== 'pronta' && (
                      <button type="button" className="botao-texto" disabled={p.ia === 'lendo'} onClick={() => reler(p)}>{p.ia === 'lendo' ? 'Lendo com IA…' : 'Reler com IA'}</button>
                    )}
                    <button type="button" className="so-icone" aria-label={`Remover ${p.titulo}`} onClick={() => setPaginas((x) => x.filter((q) => q.id !== p.id))}><Icone nome="lixo" /></button>
                  </header>
                  {p.aviso && <p className="aviso atencao"><Icone nome="alerta" />{p.aviso}</p>}
                  {p.iaErro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{p.iaErro}</p>}
                  <ul>
                    {p.jogos.map((j) => (
                      <li key={j.id} className={`lido ${j.revisar ? 'duvida' : ''} ${j.dezenas.length > 7 ? 'grande' : ''}`}>
                        {j.recorte && <img className="recorte" src={j.recorte} alt="Como está no comprovante" />}
                        <Dezenas lista={j.dezenas} lot={p.loteria} extra={j.extra} />
                        <input className="dono" aria-label="De quem é o jogo" placeholder="De quem é?" maxLength={60} value={j.nome}
                          onChange={(e) => mudarPagina(p.id, (q) => ({ ...q, jogos: q.jogos.map((k) => (k.id === j.id ? { ...k, nome: e.target.value } : k)) }))} />
                        <span className="lido-botoes">
                          <button type="button" className="so-icone" aria-label="Corrigir jogo" onClick={() => setEditar({ pagina: p.id, jogo: j, lot: p.loteria })}><Icone nome="editar" /></button>
                          <button type="button" className="so-icone" aria-label="Remover jogo" onClick={() => mudarPagina(p.id, (q) => ({ ...q, jogos: q.jogos.filter((k) => k.id !== j.id) }))}><Icone nome="lixo" /></button>
                        </span>
                        {j.revisar && <p className="lido-nota">{jogoValido(j, p.loteria) ? 'Leitura com dúvida. Compare com o comprovante.' : 'Leitura incompleta. Corrija antes de salvar.'}</p>}
                        {faltaExtra(j, p.loteria) && <p className="lido-nota">{FALTA[l.campo]}. Toque no lápis para informar.</p>}
                        {vistos.get(chave(p.loteria, j)) > 1 && <p className="lido-nota">Este jogo aparece mais de uma vez. Veja se a página não foi enviada repetida.</p>}
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="botao-texto" onClick={() => setEditar({ pagina: p.id, jogo: null, lot: p.loteria })}><Icone nome="mais" tam={16} />Adicionar jogo desta página</button>
                </section>
              );
            })}
          </div>
          <aside className="salvar">
            <p className="total"><strong>{todos.length}</strong> {todos.length === 1 ? 'jogo lido' : 'jogos lidos'}</p>
            {!alvo && <label className="campo"><span>Nome do bolão</span><input value={nome} maxLength={60} required onChange={(e) => setNome(e.target.value)} /></label>}
            {!alvo && grupos.map((g) => (
              <label className="campo" key={g.l.id}><span>Concurso da {g.l.nome}{grupos.length > 1 ? ` (${g.jogos.length} ${g.jogos.length === 1 ? 'jogo' : 'jogos'})` : ''}</span>
                <input value={g.concurso} inputMode="numeric" pattern="[0-9]{1,5}" placeholder={`Ex.: ${g.l.conc}`} onChange={(e) => setConcursos({ ...concursos, [g.l.id]: e.target.value.replace(/\D/g, '').slice(0, 5) })} />
              </label>
            ))}
            {grupos.length > 1 && !alvo && <p className="dica">Cada loteria vira um bolão separado.</p>}
            {grupos.some((g) => g.misturado) && <p className="aviso atencao"><Icone nome="alerta" />Há recibos de outro concurso no meio. Separe um bolão para cada concurso.</p>}
            {temArquivo && (
              <label className="marcar guardar">
                <input type="checkbox" checked={guardar} disabled={salvando} onChange={(e) => setGuardar(e.target.checked)} />
                <span>Guardar os recibos para baixar depois<small>Ficam 90 dias, junto com os jogos. Só você baixa, a não ser que libere para alguém. O recibo pode mostrar CPF e conta.</small></span>
              </label>
            )}
            {guardar && grandes.length > 0 && <p className="aviso atencao"><Icone nome="alerta" />{grandes.join(', ')} passa de 12 MB e não será guardado. Os jogos serão salvos.</p>}
            {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
            <button type="submit" className="botao lima" disabled={!todos.length || !!andar || salvando}>{salvando ? subindo || 'Salvando…' : alvo ? 'Adicionar ao bolão' : 'Salvar jogos'}</button>
            <p className="miudo">A leitura acontece no seu aparelho{ia ? '. A imagem só vai para a IA se você tocar em "Reler com IA"' : ''}.</p>
          </aside>
        </form>
      )}

      {camera && <Camera aoFechar={() => { setCamera(false); if (busca.get('camera')) { busca.delete('camera'); setBusca(busca, { replace: true }); } }} aoConcluir={(f) => { setCamera(false); receber(f); }} />}
      {editar && <EditarJogo key={editar.lot} trocarLoteria={editar.pagina === null && !alvo ? (lot) => setEditar({ ...editar, lot }) : null} jogo={editar.jogo} lot={editar.lot} aoFechar={() => setEditar(null)} aoSalvar={salvarEdicao} />}
      {ver && <Modal titulo={ver.titulo} aoFechar={() => setVer(null)} classe="largo"><img className="pagina-inteira" src={ver.imagem} alt={ver.titulo} /></Modal>}
    </>
  );
}
