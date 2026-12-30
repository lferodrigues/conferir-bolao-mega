import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ARROBA, apagarConta, explicar, limparArroba, sair, salvarPerfil } from '../dados/firebase.js';
import Modal from './Modal.jsx';
import Icone from './Icone.jsx';
import { BotaoInstalar } from './Instalar.jsx';

export default function Perfil({ pessoa, perfil, aoFechar }) {
  const ir = useNavigate();
  const [nome, setNome] = useState(perfil?.nome || pessoa.nome);
  const [arroba, setArroba] = useState(perfil?.arroba || '');
  const [indo, setIndo] = useState('');
  const [erro, setErro] = useState('');
  const [recado, setRecado] = useState('');
  const [apagar, setApagar] = useState(false);

  const limpo = nome.trim().replace(/\s+/g, ' ');
  const mudou = limpo !== (perfil?.nome || pessoa.nome) || arroba !== (perfil?.arroba || '');

  async function tentar(qual, f) {
    setErro(''); setRecado(''); setIndo(qual);
    try { await f(); } catch (e) { setErro(explicar(e)); } finally { setIndo(''); }
  }
  function salvar(e) {
    e.preventDefault();
    if (limpo.length < 2) { setErro('Digite seu nome.'); return; }
    if (!ARROBA.test(arroba)) { setErro('O @ precisa ter de 3 a 20 letras, números ou _.'); return; }
    tentar('salvar', async () => {
      await salvarPerfil({ nome: limpo, arroba, antigo: perfil?.arroba });
      setRecado('Perfil salvo.');
    });
  }

  if (apagar) {
    return (
      <Modal titulo="Apagar sua conta?" aoFechar={aoFechar}>
        <p>Isso apaga a conta, o seu @ e todos os jogos salvos, também para quem recebeu seus bolões. Não dá para desfazer.</p>
        {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
        <div className="acoes">
          <button type="button" className="botao claro" onClick={() => setApagar(false)}>Manter conta</button>
          <button type="button" className="botao perigo" disabled={!!indo} onClick={() => tentar('apagar', async () => { await apagarConta(); ir('/'); })}>{indo === 'apagar' ? 'Apagando…' : 'Apagar conta e jogos'}</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal titulo="Meu perfil" aoFechar={aoFechar}>
      <form className="formulario" onSubmit={salvar}>
        <label className="campo"><span>Seu @</span>
          <span className="com-arroba">
            <input value={arroba} onChange={(e) => setArroba(limparArroba(e.target.value))} autoCapitalize="none" autoComplete="off" spellCheck={false} aria-describedby="dica-arroba" />
          </span>
        </label>
        <p className="dica" id="dica-arroba">Passe este @ para quem vai compartilhar um bolão com você. Quem tiver o seu @ vê também o seu nome.</p>
        <label className="campo"><span>Nome completo</span><input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoComplete="name" /></label>
        <p className="dica">E-mail da conta: {pessoa.email}</p>
        {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
        {recado && !mudou && <p className="aviso bom" role="status"><Icone nome="certo" />{recado}</p>}
        <button type="submit" className="botao" disabled={!mudou || !!indo}>{indo === 'salvar' ? 'Salvando…' : 'Salvar perfil'}</button>
      </form>
      <hr className="risca" />
      <div className="acoes empilhadas">
        <BotaoInstalar />
        <button type="button" className="botao claro" onClick={async () => { await sair(); ir('/'); }}>Sair da conta</button>
        <button type="button" className="botao-texto perigo" onClick={() => { setErro(''); setApagar(true); }}>Apagar minha conta</button>
      </div>
    </Modal>
  );
}
