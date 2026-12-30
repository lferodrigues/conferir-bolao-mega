import { useEffect, useRef } from 'react';
import Icone from './Icone.jsx';

export default function Modal({ titulo, aoFechar, children, classe = '' }) {
  const caixa = useRef(null);
  useEffect(() => {
    const d = caixa.current;
    d.showModal();
    document.body.classList.add('travado');
    return () => { document.body.classList.remove('travado'); if (d.open) d.close(); };
  }, []);
  return (
    <dialog
      ref={caixa} className={`modal ${classe}`} aria-label={titulo}
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}
      onMouseDown={(e) => { if (e.target === caixa.current) aoFechar(); }}
    >
      <div className="modal-miolo">
        <header className="modal-topo">
          <h2>{titulo}</h2>
          <button type="button" className="so-icone" onClick={aoFechar} aria-label="Fechar"><Icone nome="fechar" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
