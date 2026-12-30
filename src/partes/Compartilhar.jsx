import { useEffect, useState } from 'react';
import { ARROBA, acharPessoa, compartilhar, descompartilhar, explicar, limparArroba, mudarPoder, observarMembros, poder } from '../dados/firebase.js';
import { useSistema } from '../Sistema.jsx';
import Modal from './Modal.jsx';
import Icone from './Icone.jsx';
import Avatar from './Avatar.jsx';
import Permissoes, { emPalavras } from './Permissoes.jsx';

export default function Compartilhar({ b, aoFechar }) {
  const { pessoa } = useSistema();
  const [arroba, setArroba] = useState('');
  const [achada, setAchada] = useState(null);
  const [pode, setPode] = useState(poder());
  const [membros, setMembros] = useState(null);
  const [mudando, setMudando] = useState(''); // uid de quem está com as permissões abertas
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
      else { setPode(poder()); setAchada(p); }
    });
  }

  return (
    <Modal titulo="Compartilhar bolão" aoFechar={aoFechar}>
      <p>A pessoa vê os jogos, os nomes e o resultado de “{b.nome}”. Você escolhe o que mais ela pode fazer.</p>
      <form className="buscar-pessoa" onSubmit={buscar}>
        <label className="campo"><span>@ da pessoa</span>
          <span className="com-arroba"><input value={arroba} onChange={(e) => { setArroba(limparArroba(e.target.value)); setAchada(null); setErro(''); }} autoCapitalize="none" autoComplete="off" spellCheck={false} /></span>
        </label>
        <button type="submit" className="botao claro" disabled={!!indo || !arroba}><Icone nome="busca" />{indo === 'buscar' ? 'Buscando…' : 'Buscar'}</button>
      </form>
      {achada && (
        <div className="achada">
          <div className="quem"><Avatar nome={achada.nome} foto={achada.foto} tam={38} /><p><strong>{achada.nome}</strong><small>@{achada.arroba}</small></p></div>
          <h3>O que essa pessoa pode fazer</h3>
          <Permissoes valor={pode} aoMudar={setPode} quem={achada.nome} disabled={!!indo} />
          {pode.baixar && <p className="dica">O recibo pode mostrar nome, CPF e conta de alguém. Libere só para quem precisa.</p>}
          <button type="button" className="botao" disabled={!!indo} onClick={() => tentar('dar', async () => { await compartilhar(b.id, achada.uid, pode); setAchada(null); setArroba(''); })}>{indo === 'dar' ? 'Compartilhando…' : 'Compartilhar'}</button>
        </div>
      )}
      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {membros?.length > 0 ? (
        <div>
          <h3>Quem tem acesso</h3>
          <ul>
            {membros.map((m) => (
              <li key={m.uid} className="pessoa">
                <span className="quem"><Avatar nome={m.nome} foto={m.foto} tam={34} /><span><strong>{m.nome}</strong><small>{m.arroba && `@${m.arroba}, `}pode {emPalavras(m.pode)}</small></span></span>
                <span className="pessoa-botoes">
                  <button type="button" className="botao-texto" aria-expanded={mudando === m.uid} aria-label={`Mudar permissões de ${m.nome}`} onClick={() => setMudando(mudando === m.uid ? '' : m.uid)}>{mudando === m.uid ? 'Pronto' : 'Mudar'}</button>
                  <button type="button" className="botao-texto perigo" disabled={!!indo} aria-label={`Retirar acesso de ${m.nome}`} onClick={() => tentar('tirar', () => descompartilhar(b.id, m.uid))}>Retirar</button>
                </span>
                {mudando === m.uid && <Permissoes valor={m.pode} quem={m.nome} disabled={!!indo} aoMudar={(p) => tentar('mudar', () => mudarPoder(b.id, m.uid, p))} />}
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
