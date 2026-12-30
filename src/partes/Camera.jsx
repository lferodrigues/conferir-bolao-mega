import { useCallback, useEffect, useRef, useState } from 'react';
import Icone from './Icone.jsx';

/** Câmera dentro do sistema: a pessoa tira uma ou várias fotos seguidas. */
export default function Camera({ aoConcluir, aoFechar }) {
  const video = useRef(null);
  const fluxo = useRef(null);
  const caixa = useRef(null);
  const reserva = useRef(null);
  const [estado, setEstado] = useState('abrindo'); // abrindo | pronta | erro
  const [erro, setErro] = useState('');
  const [fotos, setFotos] = useState([]);
  const [luz, setLuz] = useState(null); // null = aparelho sem lanterna
  const [clarao, setClarao] = useState(0);

  const desligar = useCallback(() => { fluxo.current?.getTracks().forEach((t) => t.stop()); fluxo.current = null; }, []);

  useEffect(() => {
    let vivo = true;
    caixa.current.showModal();
    document.body.classList.add('travado');
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'SemSuporte' });
        const s = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1920 } },
        });
        if (!vivo) { s.getTracks().forEach((t) => t.stop()); return; }
        fluxo.current = s;
        video.current.srcObject = s;
        await video.current.play();
        const faixa = s.getVideoTracks()[0];
        if (faixa.getCapabilities?.().torch) setLuz(false);
        setEstado('pronta');
      } catch (e) {
        if (!vivo) return;
        setErro({
          NotAllowedError: 'A câmera está bloqueada para este site. Libere a câmera nas permissões do navegador ou use a câmera do aparelho pelo botão abaixo.',
          NotFoundError: 'Não encontrei uma câmera neste aparelho. Envie uma foto que já esteja salva.',
          NotReadableError: 'Outro aplicativo está usando a câmera. Feche-o e tente de novo.',
        }[e.name] || 'Não consegui abrir a câmera por aqui. Use a câmera do aparelho pelo botão abaixo.');
        setEstado('erro');
      }
    })();
    return () => { vivo = false; desligar(); document.body.classList.remove('travado'); };
  }, [desligar]);

  useEffect(() => () => fotos.forEach((f) => URL.revokeObjectURL(f.url)), []); // eslint-disable-line

  async function alternarLuz() {
    try {
      await fluxo.current.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: !luz }] });
      setLuz(!luz);
    } catch { setLuz(null); }
  }

  function fotografar() {
    const v = video.current;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    setClarao((n) => n + 1);
    navigator.vibrate?.(30);
    c.toBlob((b) => {
      const arquivo = new File([b], `Foto ${fotos.length + 1}.jpg`, { type: 'image/jpeg' });
      setFotos((l) => [...l, { arquivo, url: URL.createObjectURL(b) }]);
    }, 'image/jpeg', 0.92);
  }

  const concluir = (lista) => { desligar(); aoConcluir(lista); };

  return (
    <dialog ref={caixa} className="camera" aria-label="Fotografar comprovante" onCancel={(e) => { e.preventDefault(); aoFechar(); }}>
      <video ref={video} playsInline muted />
      {estado === 'pronta' && <div className="mira" aria-hidden="true"><i /><i /><i /><i /></div>}
      {clarao > 0 && <div key={clarao} className="clarao" />}
      <header className="camera-topo">
        <button type="button" className="so-icone" onClick={aoFechar} aria-label="Fechar câmera"><Icone nome="fechar" /></button>
        <p>{estado === 'abrindo' ? 'Abrindo a câmera…' : estado === 'pronta' ? 'Deixe o recibo reto, inteiro e sem sombra' : ''}</p>
        {luz !== null ? (
          <button type="button" className="so-icone" aria-pressed={luz} onClick={alternarLuz} aria-label="Lanterna"><Icone nome="raio" /></button>
        ) : <span className="so-icone" />}
      </header>
      {estado === 'erro' && (
        <div className="camera-erro">
          <p>{erro}</p>
          <button type="button" className="botao lima" onClick={() => reserva.current.click()}><Icone nome="camera" />Usar a câmera do aparelho</button>
          <input ref={reserva} type="file" accept="image/*" capture="environment" hidden onChange={(e) => e.target.files.length && concluir([...e.target.files])} />
        </div>
      )}
      {estado === 'pronta' && (
        <footer className="camera-pe">
          <div className="tiras">
            {fotos.slice(-3).map((f) => <img key={f.url} src={f.url} alt="" />)}
          </div>
          <button type="button" className="obturador" onClick={fotografar} aria-label="Tirar foto" />
          <button type="button" className="botao lima" disabled={!fotos.length} onClick={() => concluir(fotos.map((f) => f.arquivo))}>
            {fotos.length ? `Ler ${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}` : 'Ler fotos'}
          </button>
        </footer>
      )}
    </dialog>
  );
}
