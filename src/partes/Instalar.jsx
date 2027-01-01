import { useEffect, useState, useSyncExternalStore } from 'react';
import Modal from './Modal.jsx';
import Icone from './Icone.jsx';

const CHAVE = 'cm-instalar-depois';
const DESCANSO = 7 * 24 * 60 * 60 * 1000;
const guardar = (v) => { try { localStorage.setItem(CHAVE, String(v)); } catch { /* navegação privada */ } };
const adiado = () => { try { return Date.now() - Number(localStorage.getItem(CHAVE) || 0) < DESCANSO; } catch { return false; } };

const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const celular = () => ios() || /android/i.test(navigator.userAgent);

let aberto = false;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f());
export function abrirInstalacao() { aberto = true; avisar(); }
const assinar = (f) => {
  ouvintes.add(f);
  addEventListener('pode-instalar', f);
  addEventListener('appinstalled', f);
  return () => { ouvintes.delete(f); removeEventListener('pode-instalar', f); removeEventListener('appinstalled', f); };
};
const foto = () => `${aberto}|${Boolean(window.__instalar)}|${instalado()}`;

export function BotaoInstalar({ classe = 'botao claro' }) {
  const estado = useSyncExternalStore(assinar, foto);
  if (estado.endsWith('true')) return null;
  return <button type="button" className={classe} onClick={abrirInstalacao}><Icone nome="baixar" />Instalar app</button>;
}

/** Pop-up de instalação. No Android e no computador instala com um toque. */
export default function Instalar() {
  const estado = useSyncExternalStore(assinar, foto);
  const [visto, direto, jaTem] = estado.split('|').map((v) => v === 'true');
  const [fase, setFase] = useState('convite');

  useEffect(() => {
    if (jaTem || adiado()) return;
    // Só oferece sozinho quando dá para instalar de verdade neste navegador.
    if (!direto && !ios()) return;
    // Um aviso de cada vez: espera a pessoa responder o de cookies.
    const t = setInterval(() => { if (!document.querySelector('dialog[open], .cookies, .visita')) { clearInterval(t); abrirInstalacao(); } }, 3500);
    return () => clearInterval(t);
  }, [direto, jaTem]);

  useEffect(() => {
    const f = () => { window.__instalar = null; setFase('pronto'); avisar(); };
    addEventListener('appinstalled', f);
    return () => removeEventListener('appinstalled', f);
  }, []);

  if (!visto || (jaTem && fase !== 'pronto')) return null;
  const fechar = () => { aberto = false; guardar(Date.now()); setFase('convite'); avisar(); };

  async function instalar() {
    const convite = window.__instalar;
    if (!convite) { setFase('manual'); return; }
    convite.prompt();
    const { outcome } = await convite.userChoice;
    window.__instalar = null; // cada convite só vale uma vez
    if (outcome === 'accepted') setFase('pronto'); else fechar();
  }

  const onde = celular() ? 'no seu celular' : 'no seu computador';
  const passos = fase === 'manual' || (!direto && ios());

  return (
    <Modal titulo={fase === 'pronto' ? 'App instalado' : `Instale o Confere-Mega ${onde}`} aoFechar={fechar} classe="instalar">
      <div className="instalar-corpo">
        <img src="/icones/icone-192.png" width="84" height="84" alt="" />
        {fase === 'pronto' ? (
          <p>O Confere-Mega já está na sua lista de aplicativos.</p>
        ) : (
          <p>Abre em tela cheia, direto do ícone, e a câmera fica a um toque. Não ocupa quase nada e não passa por loja de aplicativos.</p>
        )}
      </div>
      {passos && fase !== 'pronto' && (
        ios() ? (
          <ol className="passos">
            <li>Toque em <strong>Compartilhar</strong> <Icone nome="dividir" /> na barra do navegador.</li>
            <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
            <li>Toque em <strong>Adicionar</strong>.</li>
          </ol>
        ) : (
          <ol className="passos">
            <li>Abra o menu do navegador (os três pontos).</li>
            <li>Escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
          </ol>
        )
      )}
      <div className="acoes">
        {fase === 'pronto' || passos ? (
          <button type="button" className="botao" onClick={fechar}>Entendi</button>
        ) : (
          <>
            <button type="button" className="botao claro" onClick={fechar}>Agora não</button>
            <button type="button" className="botao lima" onClick={instalar}><Icone nome="baixar" />Instalar</button>
          </>
        )}
      </div>
    </Modal>
  );
}
