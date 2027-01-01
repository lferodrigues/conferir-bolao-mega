import { StrictMode, Suspense, lazy, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import '@fontsource-variable/archivo/wdth.css';
import './estilo.css';
import Landing from './telas/Landing.jsx';
import Instalar from './partes/Instalar.jsx';
import Atualizar from './partes/Atualizar.jsx';
import Cookies from './partes/Cookies.jsx';
import { VandinhoFlutuante } from './partes/Vandinho.jsx';

const Sistema = lazy(() => import('./Sistema.jsx'));
const Visita = lazy(() => import('./telas/Visita.jsx'));
const Legal = lazy(() => import('./telas/Legal.jsx'));

// Bloqueia o menu do botão direito. Nos campos de texto ele continua,
// senão ninguém consegue colar e-mail e senha no celular.
document.addEventListener('contextmenu', (e) => { if (!e.target.closest?.('input, textarea')) e.preventDefault(); });
document.addEventListener('dragstart', (e) => { if (e.target.tagName === 'IMG') e.preventDefault(); });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

function AoTopo() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

createRoot(document.getElementById('raiz')).render(
  <StrictMode>
    <BrowserRouter>
      <AoTopo />
      <Suspense fallback={<div className="carregando" role="status">Carregando…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          {['privacidade', 'termos', 'cookies'].map((p) => <Route key={p} path={`/${p}`} element={<Legal pagina={p} />} />)}
          <Route path="/v/:token" element={<Visita />} />
          <Route path="/*" element={<Sistema />} />
        </Routes>
      </Suspense>
      <Atualizar />
      <VandinhoFlutuante />
      <Cookies />
      <Instalar />
    </BrowserRouter>
  </StrictMode>,
);
