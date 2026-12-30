import { useEffect, useState } from 'react';
import { ARROBA, acharPessoa, compartilhar, descompartilhar, explicar, limparArroba, observarMembros } from '../dados/firebase.js';
import { useSistema } from '../Sistema.jsx';
import Modal from './Modal.jsx';
import Icone from './Icone.jsx';

export default function Compartilhar({ b, aoFechar }) {
  const { pessoa } = useSistema();
  const [arroba, setArroba] = useState('');
  const [achada, setAchada] = useState(null);
  const [membros, setMembros] = useState(null);
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState('');

  useEffect(() => observarMembros(b.id, setMembros, (e) => { setErro(explicar(e)); setMembros([]); }), [b.id]);

  async function tentar(qual, f) {
    setErro(''); setIndo(qual);
    try { await f(); } catch (e) { setErro(explicar(e)); } finally { setIndo(''); }
  }
  function buscar(e) {
    e.preventDefault();
    setAchada(null);
    if (!ARROBA.test(arroba)) { setErro('Digite o @ completo da pessoa.'); return; }
    tentar('buscar', async () => {
      const p = await acharPessoa(arroba);
      if (!p) setErro(`Não encontrei @${arroba}. Peça para a pessoa abrir o Perfil dela e copiar o @.`);
      else if (p.uid === pessoa.uid) setErro('Este @ é o seu.');
      else if (membros?.some((m) => m.uid === p.uid)) setErro(`${p.nome} já tem acesso a este bolão.`);
      else setAchada(p);
    });
  }

  return (
    <Modal titulo="Compartilhar bolão" aoFechar={aoFechar}>
      <p>A pessoa vê os jogos, os nomes e o resultado de “{b.nome}”. Só você pode mudar.</p>
      <form className="buscar-pessoa" onSubmit={buscar}>
        <label className="campo"><span>@ da pessoa</span>
          <span className="com-arroba"><input value={arroba} onChange={(e) => { setArroba(limparArroba(e.target.value)); setAchada(null); setErro(''); }} autoCapitalize="none" autoComplete="off" spellCheck={false} /></span>
        </label>
        <button type="submit" className="botao claro" disabled={!!indo || !arroba}><Icone nome="busca" />{indo === 'buscar' ? 'Buscando…' : 'Buscar'}</button>
      </form>
      {achada && (
        <div className="pessoa achada">
          <span><strong>{achada.nome}</strong><small>@{achada.arroba}</small></span>
          <button type="button" className="botao" disabled={!!indo} onClick={() => tentar('dar', async () => { await compartilhar(b.id, achada.uid); setAchada(null); setArroba(''); })}>{indo === 'dar' ? 'Compartilhando…' : 'Compartilhar'}</button>
        </div>
      )}
      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {membros?.length > 0 ? (
        <div>
          <h3>Quem tem acesso</h3>
          <ul>
            {membros.map((m) => (
              <li key={m.uid} className="pessoa">
                <span><strong>{m.nome}</strong>{m.arroba && <small>@{m.arroba}</small>}</span>
                <button type="button" className="botao-texto perigo" disabled={!!indo} aria-label={`Retirar acesso de ${m.nome}`} onClick={() => tentar('tirar', () => descompartilhar(b.id, m.uid))}>Retirar</button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="dica">Quem ainda não tem conta precisa se cadastrar em {location.host} e passar o @ para você.</p>
      )}
    </Modal>
  );
}
