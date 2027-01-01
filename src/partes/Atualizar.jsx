import { useEffect, useState } from 'react';

const ARQUIVO = /\/assets\/index-[\w-]+\.js/;
const atual = () => [...document.scripts].map((s) => s.src.match(ARQUIVO)?.[0]).find(Boolean);

/** No celular o app fica aberto em segundo plano por dias. Ao voltar, confere se saiu versão nova. */
export default function Atualizar() {
  const [nova, setNova] = useState(false);
  useEffect(() => {
    if (!atual()) return; // em desenvolvimento não há arquivo com nome único
    let ultima = 0;
    async function ver() {
      if (document.visibilityState !== 'visible' || Date.now() - ultima < 60000) return;
      ultima = Date.now();
      try {
        const r = await fetch('/', { cache: 'no-store' });
        const publicado = r.ok && (await r.text()).match(ARQUIVO)?.[0];
        if (publicado && publicado !== atual()) setNova(true);
      } catch { /* sem internet: tenta de novo na próxima */ }
    }
    ver();
    document.addEventListener('visibilitychange', ver);
    const t = setInterval(ver, 15 * 60000);
    return () => { document.removeEventListener('visibilitychange', ver); clearInterval(t); };
  }, []);
  if (!nova) return null;
  return (
    <div className="atualizar" role="status">
      <span>Saiu uma versão nova do Confere-Mega.</span>
      <button type="button" onClick={() => location.reload()}>Atualizar</button>
    </div>
  );
}
