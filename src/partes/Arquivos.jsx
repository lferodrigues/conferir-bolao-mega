import { useEffect, useState } from 'react';
import { apagarArquivo, baixarArquivo, explicar, observarArquivos } from '../dados/firebase.js';
import Icone from './Icone.jsx';
import Modal from './Modal.jsx';

export const tamanho = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1).replace('.', ',')} MB`);

/** Os PDFs e as fotos enviados, para baixar enquanto o bolão existir. */
export default function Arquivos({ b, dias }) {
  const [lista, setLista] = useState([]);
  const [indo, setIndo] = useState('');
  const [tirar, setTirar] = useState(null);
  const [erro, setErro] = useState('');
  const dono = b.dono?.uid;
  useEffect(() => observarArquivos({ id: b.id, dono: dono && { uid: dono } }, setLista), [b.id, dono]);
  if (!lista.length) return null;

  async function baixar(a) {
    setErro(''); setIndo(a.id);
    try {
      const l = document.createElement('a');
      l.href = URL.createObjectURL(await baixarArquivo(b, a));
      l.download = a.nome;
      l.click();
      setTimeout(() => URL.revokeObjectURL(l.href), 20000);
    } catch (e) { setErro(explicar(e)); }
    setIndo('');
  }
  return (
    <section className="arquivos">
      <div className="lista-topo"><h2>Recibos enviados</h2><p className="nota">Disponíveis por mais {dias} {dias === 1 ? 'dia' : 'dias'}</p></div>
      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      <ul>
        {lista.map((a) => (
          <li key={a.id}>
            <span className="arquivo-tipo">{a.tipo === 'application/pdf' ? 'PDF' : 'Foto'}</span>
            <span className="arquivo-nome">{a.nome}<small>{tamanho(a.tamanho)}, enviado em {new Date(a.em).toLocaleDateString('pt-BR')}</small></span>
            <button type="button" className="botao claro" disabled={!!indo} aria-label={`Baixar ${a.nome}`} onClick={() => baixar(a)}><Icone nome="baixar" />{indo === a.id ? 'Baixando…' : 'Baixar'}</button>
            {!b.dono && <button type="button" className="so-icone" aria-label={`Excluir arquivo ${a.nome}`} onClick={() => setTirar(a)}><Icone nome="lixo" /></button>}
          </li>
        ))}
      </ul>
      {tirar && (
        <Modal titulo="Excluir este arquivo?" aoFechar={() => setTirar(null)}>
          <p>“{tirar.nome}” sai do sistema. Os jogos continuam salvos. Não dá para desfazer.</p>
          <div className="acoes">
            <button type="button" className="botao claro" onClick={() => setTirar(null)}>Manter arquivo</button>
            <button type="button" className="botao perigo" onClick={async () => { const { id } = tirar; setTirar(null); try { await apagarArquivo(b, id); } catch (e) { setErro(explicar(e)); } }}>Excluir arquivo</button>
          </div>
        </Modal>
      )}
    </section>
  );
}
