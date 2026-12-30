import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation, useOutletContext } from 'react-router-dom';
import { explicar, observarAceite, observarBoloes, observarCompartilhados, observarPerfil, observarPessoa, observarRecebidos } from './dados/firebase.js';
import Acesso from './telas/Acesso.jsx';
import Painel from './telas/Painel.jsx';
import Novo from './telas/Novo.jsx';
import Bolao from './telas/Bolao.jsx';
import MeusDados from './telas/MeusDados.jsx';
import { PedirAceite } from './partes/Aceite.jsx';
import Perfil from './partes/Perfil.jsx';
import Icone from './partes/Icone.jsx';
import Rodape from './partes/Rodape.jsx';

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
        <Route path="/meus-dados" element={<MeusDados />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export const useSistema = () => useOutletContext();

function Dentro({ pessoa }) {
  const [meus, setMeus] = useState(null);
  const [recebidos, setRecebidos] = useState(null);
  const [perfil, setPerfil] = useState(undefined); // { nome, arroba } | null
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(false);
  const [aceitou, setAceitou] = useState(undefined);
  const [dividi, setDividi] = useState({}); // { bolao: [pessoas] }
  const { pathname } = useLocation();
  useEffect(() => observarAceite((v) => setAceitou((antes) => antes || v)), []);
  useEffect(() => observarCompartilhados(setDividi), []);
  useEffect(() => observarBoloes((l) => { setErro(''); setMeus(l); }, (e) => { setErro(explicar(e)); setMeus([]); }), []);
  useEffect(() => observarRecebidos(setRecebidos), []);
  useEffect(() => observarPerfil(setPerfil), []);
  const boloes = useMemo(() => meus && recebidos && [...meus.map((b) => ({ ...b, membros: dividi[b.id] || [] })), ...recebidos].sort((a, b) => b.criadoEm - a.criadoEm), [meus, recebidos, dividi]);
  // Sem o aceite, só dá para ver e excluir os próprios dados.
  const livre = aceitou || pathname === '/meus-dados';
  return (
    <div className="app">
      <header className="app-topo">
        <div className="largura app-topo-linha">
          <Link to="/painel" className="marca"><img src="/logo.webp" width="110" height="60" alt="Confere-Mega, meus jogos" /></Link>
          {aceitou && (
            <nav className="guias" aria-label="Sistema">
              <NavLink to="/painel" className={({ isActive }) => (isActive || pathname.startsWith('/bolao/') ? 'active' : '')}>Meus jogos</NavLink>
              <NavLink to="/novo">Enviar jogos</NavLink>
              <NavLink to="/meus-dados">Meus dados</NavLink>
            </nav>
          )}
          <button type="button" className="conta" onClick={() => setAberto(true)}>
            <Icone nome="conta" /><span><strong>Perfil</strong>{perfil?.arroba && <small>@{perfil.arroba}</small>}</span>
          </button>
        </div>
      </header>
      <main className="largura app-corpo">
        {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
        {livre ? <Outlet context={{ pessoa, perfil, boloes, abrirPerfil: aceitou ? () => setAberto(true) : null }} />
          : aceitou === undefined ? <div className="carregando" role="status">Carregando…</div>
            : <PedirAceite aoAceitar={() => setAceitou(true)} />}
      </main>
      <Rodape curto />
      {aberto && <Perfil pessoa={pessoa} perfil={perfil} aoFechar={() => setAberto(false)} />}
    </div>
  );
}
