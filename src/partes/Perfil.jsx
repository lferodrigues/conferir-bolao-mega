import { useRef, useState } from 'react';
import { ARROBA, explicar, limparArroba, salvarPerfil, sugerirArroba } from '../dados/firebase.js';
import { fazerAvatar } from '../dados/imagem.js';
import Modal from './Modal.jsx';
import Icone from './Icone.jsx';
import Avatar from './Avatar.jsx';

export default function Perfil({ pessoa, perfil, aoFechar }) {
  const [nome, setNome] = useState(perfil?.nome || pessoa.nome);
  const [arroba, setArroba] = useState(perfil?.arroba || sugerirArroba(pessoa.nome));
  const [foto, setFoto] = useState(perfil?.foto || '');
  const [indo, setIndo] = useState('');
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState('');
  const arquivo = useRef(null);

  const limpo = nome.trim().replace(/\s+/g, ' ');
  const mudou = limpo !== (perfil?.nome || pessoa.nome) || arroba !== (perfil?.arroba || '') || foto !== (perfil?.foto || '');

  async function tentar(qual, f) {
    setErro(''); setRecado(''); setIndo(qual);
    try { await f(); } catch (e) { setErro(explicar(e)); } finally { setIndo(''); }
  }
  function escolher(e) {
    const a = e.target.files[0];
    e.target.value = '';
    if (a) tentar('foto', async () => setFoto(await fazerAvatar(a)));
  }
  function salvar(e) {
    e.preventDefault();
    if (limpo.length < 2) { setErro('Digite seu nome.'); return; }
    if (!ARROBA.test(arroba)) { setErro('O @ precisa ter de 3 a 20 letras, números ou _.'); return; }
    tentar('salvar', async () => {
      await salvarPerfil({ nome: limpo, arroba, antigo: perfil?.arroba, foto });
      setRecado('Perfil salvo.');
    });
  }

  return (
    <Modal titulo="Editar perfil" aoFechar={aoFechar} classe="estreito">
      <form className="formulario" onSubmit={salvar}>
        <div className="foto-perfil">
          <Avatar nome={limpo} foto={foto} tam={72} />
          <div>
            <button type="button" className="botao claro" disabled={!!indo} onClick={() => arquivo.current.click()}>{indo === 'foto' ? 'Preparando…' : foto ? 'Trocar foto' : 'Colocar foto'}</button>
            {foto && <button type="button" className="botao-texto" disabled={!!indo} onClick={() => setFoto('')}>Remover</button>}
            <p className="dica">JPG, PNG ou WebP. A foto é recortada em quadrado.</p>
          </div>
          <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" hidden data-teste="avatar" onChange={escolher} />
        </div>
        <label className="campo"><span>Nome completo</span><input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoComplete="name" /></label>
        <label className="campo"><span>Seu @</span>
          <span className="com-arroba">
            <input value={arroba} onChange={(e) => setArroba(limparArroba(e.target.value))} autoCapitalize="none" autoComplete="off" spellCheck={false} aria-describedby="dica-arroba" />
          </span>
        </label>
        <p className="dica" id="dica-arroba">{perfil?.arroba ? 'É por ele que compartilham bolões com você. Quem tiver o seu @ vê o seu nome e a sua foto.' : 'Você ainda não tem um @. Sugerimos este: toque em Salvar para ficar com ele.'}</p>
        <label className="campo"><span>E-mail</span><input value={pessoa.email} disabled /></label>
        {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
        {recado && !mudou && <p className="aviso bom" role="status"><Icone nome="certo" />{recado}</p>}
        <div className="acoes">
          <button type="button" className="botao claro" onClick={aoFechar}>Fechar</button>
          <button type="submit" className="botao" disabled={!mudou || !!indo}>{indo === 'salvar' ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}
