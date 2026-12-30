import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sair } from '../dados/firebase.js';
import Avatar from './Avatar.jsx';
import { BotaoInstalar } from './Instalar.jsx';

/** Foto no canto: abre um cartão com a conta e os atalhos. */
export default function MenuConta({ pessoa, perfil, aoEditar }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);
  const ir = useNavigate();
  const nome = perfil?.nome || pessoa.nome;

  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => { if (!caixa.current.contains(e.target)) setAberto(false); };
    const tecla = (e) => { if (e.key === 'Escape') { setAberto(false); caixa.current.querySelector('.conta').focus(); } };
    addEventListener('pointerdown', fora); addEventListener('keydown', tecla);
    return () => { removeEventListener('pointerdown', fora); removeEventListener('keydown', tecla); };
  }, [aberto]);

  return (
    <div className="menu-conta" ref={caixa}>
      <button type="button" className="conta" aria-expanded={aberto} aria-label={`Conta de ${nome}`} onClick={() => setAberto(!aberto)}>
        {perfil?.arroba && <small>@{perfil.arroba}</small>}<Avatar nome={nome} foto={perfil?.foto} tam={34} />
      </button>
      {aberto && (
        <div className="cartao-conta" onClick={(e) => { if (e.target.closest('a, button')) setAberto(false); }}>
          <div className="cartao-topo">
            <Avatar nome={nome} foto={perfil?.foto} tam={44} />
            <div>
              <strong>{nome}</strong><span>{pessoa.email}</span>{perfil?.arroba && <span>@{perfil.arroba}</span>}
              <p>{aoEditar && <button type="button" onClick={aoEditar}>Editar perfil</button>}<Link to="/meus-dados">Meus dados</Link></p>
            </div>
          </div>
          <BotaoInstalar classe="cartao-linha" />
          <Link className="cartao-linha" to="/termos">Termos de uso</Link>
          <button type="button" className="cartao-linha" onClick={async () => { await sair(); ir('/'); }}>Sair da conta</button>
        </div>
      )}
    </div>
  );
}
