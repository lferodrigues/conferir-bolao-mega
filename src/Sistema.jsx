import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useNavigate, useOutletContext } from 'react-router-dom';
import { apagarConta, explicar, observarBoloes, observarPessoa, sair } from './dados/firebase.js';
import Acesso from './telas/Acesso.jsx';
import Painel from './telas/Painel.jsx';
import Novo from './telas/Novo.jsx';
import Bolao from './telas/Bolao.jsx';
import Modal from './partes/Modal.jsx';
import Icone from './partes/Icone.jsx';
import Rodape from './partes/Rodape.jsx';
import { BotaoInstalar } from './partes/Instalar.jsx';

export default function Sistema() {
  const [pessoa, setPessoa] = useState(undefined);
  useEffect(() => observarPessoa(setPessoa), []);
  if (pessoa === undefined) return <div className="carregando" role="status">Carregando…</div>;
  return (
    <Routes>
      <Route path="/entrar" element={pessoa ? <Navigate to="/painel" replace /> : <Acesso modo="entrar" />} />
      <Route path="/cadastro" element={pessoa ? <Navigate to="/painel" replace /> : <Acesso modo="cadastro" />} />
      <Route element={pessoa ? <Dentro key={pessoa.uid} pessoa={pessoa} /> : <Navigate to="/entrar" replace />}>
        <Route path="/painel" element={<Painel />} />
        <Route path="/novo" element={<Novo />} />
        <Route path="/bolao/:id" element={<Bolao />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export const useSistema = () => useOutletContext();

function Dentro({ pessoa }) {
  const [boloes, setBoloes] = useState(null);
  const [erro, setErro] = useState('');
  const [conta, setConta] = useState(false);
  useEffect(() => observarBoloes((l) => { setErro(''); setBoloes(l); }, (e) => { setErro(explicar(e)); setBoloes([]); }), []);
  return (
    <div className="app">
      <header className="app-topo">
        <div className="largura app-topo-linha">
          <Link to="/painel" className="marca"><img src="/logo.webp" width="110" height="60" alt="Confere-Mega, meus jogos" /></Link>
          <button type="button" className="conta" onClick={() => setConta(true)}><Icone nome="conta" /><span>{pessoa.nome.split(' ')[0]}</span></button>
        </div>
      </header>
      <main className="largura app-corpo">
        {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
        <Outlet context={{ pessoa, boloes }} />
      </main>
      <Rodape curto />
      {conta && <Conta pessoa={pessoa} aoFechar={() => setConta(false)} />}
    </div>
  );
}

function Conta({ pessoa, aoFechar }) {
  const ir = useNavigate();
  const [apagar, setApagar] = useState(false);
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  async function confirmar() {
    setIndo(true); setErro('');
    try { await apagarConta(); ir('/'); } catch (e) { setErro(explicar(e)); setIndo(false); }
  }
  return (
    <Modal titulo="Sua conta" aoFechar={aoFechar}>
      <p className="conta-dados"><strong>{pessoa.nome}</strong><br />{pessoa.email}</p>
      {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
      {apagar ? (
        <>
          <p>Isso apaga a conta e todos os jogos salvos. Não dá para desfazer.</p>
          <div className="acoes">
            <button type="button" className="botao claro" onClick={() => setApagar(false)}>Manter conta</button>
            <button type="button" className="botao perigo" disabled={indo} onClick={confirmar}>{indo ? 'Apagando…' : 'Apagar conta e jogos'}</button>
          </div>
        </>
      ) : (
        <div className="acoes empilhadas">
          <BotaoInstalar />
          <button type="button" className="botao" onClick={async () => { await sair(); ir('/'); }}>Sair</button>
          <button type="button" className="botao-texto perigo" onClick={() => setApagar(true)}>Apagar minha conta</button>
        </div>
      )}
    </Modal>
  );
}
