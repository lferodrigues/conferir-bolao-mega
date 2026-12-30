import { useState } from 'react';
import Modal from './Modal.jsx';
import { dd, jogoValido } from '../comum/conferencia.js';

/** Edita um jogo marcando os números, como no volante de papel. */
export default function EditarJogo({ jogo, aoSalvar, aoFechar }) {
  const [marcados, setMarcados] = useState(() => new Set((jogo?.dezenas || []).filter((n) => n >= 1 && n <= 60)));
  const [nome, setNome] = useState(jogo?.nome || '');
  const lista = [...marcados].sort((a, b) => a - b);
  const trocar = (n) => setMarcados((s) => {
    const c = new Set(s);
    if (c.has(n)) c.delete(n); else if (c.size < 20) c.add(n);
    return c;
  });
  const falta = 6 - lista.length;
  return (
    <Modal titulo={jogo ? 'Corrigir jogo' : 'Adicionar jogo'} aoFechar={aoFechar}>
      {jogo?.recorte && <img className="recorte" src={jogo.recorte} alt="Linha do jogo no comprovante" />}
      <div className="volante" role="group" aria-label="Marque as dezenas">
        {Array.from({ length: 60 }, (_, i) => i + 1).map((n) => (
          <button type="button" key={n} aria-pressed={marcados.has(n)} onClick={() => trocar(n)} aria-label={`Dezena ${dd(n)}`}>{dd(n)}</button>
        ))}
      </div>
      <p className="volante-conta" aria-live="polite">
        {falta > 0 ? `Marque mais ${falta} ${falta === 1 ? 'dezena' : 'dezenas'}` : `${lista.length} dezenas marcadas`}
      </p>
      <label className="campo">
        <span>De quem é o jogo (opcional)</span>
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} autoComplete="off" />
      </label>
      <div className="acoes">
        <button type="button" className="botao claro" onClick={aoFechar}>Cancelar</button>
        <button type="button" className="botao" disabled={!jogoValido(lista)} onClick={() => aoSalvar({ dezenas: lista, nome: nome.trim() })}>Salvar jogo</button>
      </div>
    </Modal>
  );
}
