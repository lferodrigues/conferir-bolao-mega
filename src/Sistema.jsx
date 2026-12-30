import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useOutletContext } from 'react-router-dom';
import { explicar, observarBoloes, observarPerfil, observarPessoa, observarRecebidos } from './dados/firebase.js';
import Acesso from './telas/Acesso.jsx';
import Painel from './telas/Painel.jsx';
import Novo from './telas/Novo.jsx';
import Bolao from './telas/Bolao.jsx';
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
  useEffect(() => observarBoloes((l) => { setErro(''); setMeus(l); }, (e) => { setErro(explicar(e)); setMeus([]); }), []);
  useEffect(() => observarRecebidos(setRecebidos), []);
  useEffect(() => observarPerfil(setPerfil), []);
  const boloes = useMemo(() => meus && recebidos && [...meus, ...recebidos].sort((a, b) => b.criadoEm - a.criadoEm), [meus, recebidos]);
  return (
    <div className="app">
      <header className="app-topo">
        <div className="largura app-topo-linha">
          <Link to="/painel" className="marca"><img src="/logo.webp" width="110" height="60" alt="Confere-Mega, meus jogos" /></Link>
          <button type="button" className="conta" onClick={() => setAberto(true)}>
            <Icone nome="conta" /><span><strong>Perfil</strong>{perfil?.arroba && <small>@{perfil.arroba}</small>}</span>
          </button>
        </div>
      </header>
      <main className="largura app-corpo">
        {erro && <p className="aviso erro" role="alert"><Icone nome="alerta" />{erro}</p>}
        <Outlet context={{ pessoa, perfil, boloes }} />
      </main>
      <Rodape curto />
      {aberto && <Perfil pessoa={pessoa} perfil={perfil} aoFechar={() => setAberto(false)} />}
    </div>
  );
}
