import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { criarBolao, explicar, somarJogos } from '../dados/firebase.js';
import { iaLigada, lerComIa } from '../dados/ia.js';
import { lerArquivos } from '../leitor/index.js';
import { jogoValido, paraTexto } from '../comum/conferencia.js';
import { useSistema } from '../Sistema.jsx';
import Icone from '../partes/Icone.jsx';
import Dezenas from '../partes/Dezenas.jsx';
import Camera from '../partes/Camera.jsx';
import EditarJogo from '../partes/Volante.jsx';
import Modal from '../partes/Modal.jsx';

const id = () => crypto.randomUUID();
const TIPOS = 'application/pdf,image/jpeg,image/png,image/webp';

export default function Novo() {
  const { boloes } = useSistema();
  const [busca, setBusca] = useSearchParams();
  const ir = useNavigate();
  const alvo = busca.get('bolao') ? boloes?.find((b) => b.id === busca.get('bolao') && !b.dono) : null;

  const [paginas, setPaginas] = useState([]);
  const [andar, setAndar] = useState(null);
  const [camera, setCamera] = useState(busca.get('camera') === '1');
  const [editar, setEditar] = useState(null); // { pagina, jogo }
  const [ver, setVer] = useState(null);
  const [nome, setNome] = useState('');
  const [concurso, setConcurso] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [ia, setIa] = useState(false);
  const [sobre, setSobre] = useState(false);
  const entrada = useRef(null);
  const parar = useRef(false);

  useEffect(() => { parar.current = false; iaLigada().then(setIa); return () => { parar.current = true; }; }, []);
  useEffect(() => {
    if (!paginas.length || salvando) return;
    const f = (e) => { e.preventDefault(); };
    addEventListener('beforeunload', f);
    return () => removeEventListener('beforeunload', f);
  }, [paginas.length, salvando]);

  const jogos = useMemo(() => paginas.flatMap((p) => p.jogos), [paginas]);
  const vistos = new Map();
  for (const j of jogos) vistos.set(paraTexto(j.dezenas), (vistos.get(paraTexto(j.dezenas)) || 0) + 1);

  // O concurso vem impresso no recibo: usa o que mais aparece.
  const lidos = paginas.map((p) => p.concurso).filter(Boolean);
  const maisLido = [...new Set(lidos)].sort((a, b) => lidos.filter((x) => x === b).length - lidos.filter((x) => x === a).length)[0];
  const concursoFinal = concurso || (alvo?.concurso ?? maisLido ?? '');
  const misturado = concursoFinal && lidos.some((c) => c !== Number(concursoFinal));

  async function receber(arquivos) {
    const lista = [...arquivos];
    if (!lista.length || andar) return;
    setErro('');
    if (!nome && !alvo) {
      const n = lista[0].name?.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setNome(n && !/^(foto|img|image|scan|whatsapp|photo|pxl|dsc|\d)/i.test(n) ? n.slice(0, 80) : 'Meus jogos');
    }
    setAndar({ feitas: 0, total: 1, nome: '' });
    try {
      await lerArquivos(lista, {
        aoAndar: setAndar,
        cancelado: () => parar.current,
        aoLer: (p) => setPaginas((l) => [...l, { ...p, jogos: p.jogos.map((j) => ({ ...j, id: id(), nome: '' })) }]),
      });
    } catch (e) { console.error(e); setErro('A leitura parou no meio. Envie o arquivo de novo.'); }
    setAndar(null);
  }

  const mudarPagina = (pid, f) => setPaginas((l) => l.map((p) => (p.id === pid ? f(p) : p)));

  function salvarEdicao(dados) {
    const { pagina, jogo } = editar;
    if (pagina === null) {
      setPaginas((l) => {
        const mao = l.find((p) => p.mao);
        const novo = { ...dados, id: id(), revisar: false, recorte: null };
        if (mao) return l.map((p) => (p === mao ? { ...p, jogos: [...p.jogos, novo] } : p));
        return [...l, { id: id(), mao: true, titulo: 'Digitados por você', jogos: [novo], concurso: null, aviso: null, imagem: null }];
      });
      if (!nome && !alvo) setNome('Meus jogos');
    } else {
      mudarPagina(pagina, (p) => ({
        ...p,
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
        // A leitura local confirmada fica; a IA só completa o que faltava ou estava em dúvida.
        const certos = q.jogos.filter((j) => !j.revisar);
        const tem = new Set(certos.map((j) => paraTexto(j.dezenas)));
        const novos = r.jogos.filter((d) => !tem.has(paraTexto(d))).map((dezenas) => ({ id: id(), dezenas, nome: r.nome, revisar: true, recorte: null }));
        const lista = [...certos, ...novos].map((j) => ({ ...j, nome: j.nome || r.nome }));
        return { ...q, ia: 'pronta', concurso: q.concurso || r.concurso, jogos: lista.length ? lista : q.jogos, aviso: novos.length ? 'A IA acrescentou jogos nesta página. Compare com o comprovante.' : q.aviso };
      });
    } catch (e) { mudarPagina(p.id, (q) => ({ ...q, ia: '', iaErro: e.message })); }
  }

  const emDuvida = jogos.filter((j) => !jogoValido(j.dezenas)).length;

  async function salvar(e) {
    e.preventDefault();
    setErro('');
    if (emDuvida) { setErro('Ainda há jogo com leitura incompleta. Corrija ou remova os jogos marcados em amarelo.'); return; }
    setSalvando(true);
    try {
      if (alvo) { await somarJogos(alvo, jogos); ir(`/bolao/${alvo.id}`, { replace: true }); }
      else ir(`/bolao/${await criarBolao({ nome: nome || 'Meus jogos', concurso: Number(concursoFinal) || null, jogos })}`, { replace: true });
    } catch (x) { setErro(explicar(x)); setSalvando(false); }
  }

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
          <p>Envie o PDF com os recibos ou fotografe um por um. O sistema lê as dezenas impressas; você só confere.</p>
        )}
        {andar ? (
          <div className="andamento" role="status">
            <p>Lendo {andar.feitas + (andar.feitas < andar.total ? 1 : 0)} de {andar.total}</p>
            <progress max={andar.total} value={andar.feitas} />
          </div>
        ) : (
          <div className="acoes">
            <button type="button" className={paginas.length ? 'botao claro' : 'botao'} onClick={() => entrada.current.click()}><Icone nome="enviar" />{paginas.length ? 'Mais arquivos' : 'Escolher PDF ou fotos'}</button>
            <button type="button" className="botao claro" onClick={() => setCamera(true)}><Icone nome="camera" />Tirar foto agora</button>
            <button type="button" className="botao-texto" onClick={() => setEditar({ pagina: null, jogo: null })}>Digitar um jogo</button>
          </div>
        )}
        <input ref={entrada} type="file" accept={TIPOS} multiple hidden data-teste="arquivo" onChange={(e) => { receber(e.target.files); e.target.value = ''; }} />
      </section>

      {paginas.length > 0 && (
        <form onSubmit={salvar} className="revisao">
          <div className="revisao-lista">
            {paginas.map((p) => (
              <section key={p.id} className="pagina">
                <header>
                  <h2>{p.titulo}</h2>
                  {p.imagem && <button type="button" className="botao-texto" onClick={() => setVer(p)}>Ver página</button>}
                  {ia && p.imagem && p.ia !== 'pronta' && (
                    <button type="button" className="botao-texto" disabled={p.ia === 'lendo'} onClick={() => reler(p)}>{p.ia === 'lendo' ? 'Lendo com IA…' : 'Reler com IA'}</button>
                  )}
                  <button type="button" className="so-icone" aria-label={`Remover ${p.titulo}`} onClick={() => setPaginas((l) => l.filter((q) => q.id !== p.id))}><Icone nome="lixo" /></button>
                </header>
                {p.aviso && <p className="aviso atencao"><Icone nome="alerta" />{p.aviso}</p>}
                {p.iaErro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{p.iaErro}</p>}
                <ul>
                  {p.jogos.map((j) => (
                    <li key={j.id} className={j.revisar ? 'lido duvida' : 'lido'}>
                      {j.recorte && <img className="recorte" src={j.recorte} alt="Como está no comprovante" />}
                      <Dezenas lista={j.dezenas} />
                      <input className="dono" aria-label="De quem é o jogo" placeholder="De quem é?" maxLength={60} value={j.nome}
                        onChange={(e) => mudarPagina(p.id, (q) => ({ ...q, jogos: q.jogos.map((k) => (k.id === j.id ? { ...k, nome: e.target.value } : k)) }))} />
                      <span className="lido-botoes">
                        <button type="button" className="so-icone" aria-label="Corrigir jogo" onClick={() => setEditar({ pagina: p.id, jogo: j })}><Icone nome="editar" /></button>
                        <button type="button" className="so-icone" aria-label="Remover jogo" onClick={() => mudarPagina(p.id, (q) => ({ ...q, jogos: q.jogos.filter((k) => k.id !== j.id) }))}><Icone nome="lixo" /></button>
                      </span>
                      {j.revisar && <p className="lido-nota">{jogoValido(j.dezenas) ? 'Leitura com dúvida. Compare com o comprovante.' : 'Leitura incompleta. Corrija antes de salvar.'}</p>}
                      {vistos.get(paraTexto(j.dezenas)) > 1 && <p className="lido-nota">Este jogo aparece mais de uma vez. Veja se a página não foi enviada repetida.</p>}
                    </li>
                  ))}
                </ul>
                <button type="button" className="botao-texto" onClick={() => setEditar({ pagina: p.id, jogo: null })}><Icone nome="mais" tam={16} />Adicionar jogo desta página</button>
              </section>
            ))}
          </div>
          <aside className="salvar">
            <p className="total"><strong>{jogos.length}</strong> {jogos.length === 1 ? 'jogo lido' : 'jogos lidos'}</p>
            {!alvo && <label className="campo"><span>Nome do bolão</span><input value={nome} maxLength={80} required onChange={(e) => setNome(e.target.value)} /></label>}
            {!alvo && (
              <label className="campo"><span>Concurso</span>
                <input value={concursoFinal} inputMode="numeric" pattern="[0-9]{1,5}" placeholder="Ex.: 3100" onChange={(e) => setConcurso(e.target.value.replace(/\D/g, '').slice(0, 5))} />
              </label>
            )}
            {misturado && <p className="aviso atencao"><Icone nome="alerta" />Há recibos de outro concurso no meio. Separe um bolão para cada concurso.</p>}
            {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
            <button type="submit" className="botao lima" disabled={!jogos.length || !!andar || salvando}>{salvando ? 'Salvando…' : alvo ? 'Adicionar ao bolão' : 'Salvar jogos'}</button>
            <p className="miudo">Só as dezenas, os nomes e o concurso são salvos. O PDF e as fotos não saem do seu aparelho{ia ? ', a não ser que você toque em "Reler com IA"' : ''}.</p>
          </aside>
        </form>
      )}

      {camera && <Camera aoFechar={() => { setCamera(false); if (busca.get('camera')) { busca.delete('camera'); setBusca(busca, { replace: true }); } }} aoConcluir={(f) => { setCamera(false); receber(f); }} />}
      {editar && <EditarJogo jogo={editar.jogo} aoFechar={() => setEditar(null)} aoSalvar={salvarEdicao} />}
      {ver && <Modal titulo={ver.titulo} aoFechar={() => setVer(null)} classe="largo"><img className="pagina-inteira" src={ver.imagem} alt={ver.titulo} /></Modal>}
    </>
  );
}
