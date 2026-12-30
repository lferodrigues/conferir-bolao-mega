import { dd, trevos } from '../comum/conferencia.js';
import { loteria } from '../comum/loterias.js';

const Caneta = ({ i, animar }) => (
  <svg className={animar ? 'caneta animar' : 'caneta'} style={{ '--i': i }} viewBox="0 0 60 44" preserveAspectRatio="none" aria-hidden="true">
    <path pathLength="1" d="M38 5C22 0 5 8 4 22s14 20 28 19 25-10 24-22S42 3 26 6" />
  </svg>
);

/**
 * Um jogo como no recibo. "certas" traz as posições que acertaram: elas
 * ganham um círculo de caneta. Serve para qualquer loteria.
 */
export default function Dezenas({ lista, certas = [], animar = false, lot = 'mega', extra = '', extraCerto = false, saiu = '' }) {
  const s = new Set(certas), l = loteria(lot);
  const passo = lista.length > 12 ? 0.35 : 1;
  const sorteados = trevos(saiu);
  return (
    <div className={`jogo-numeros ${l.tipo}`}>
      <ol className="dezenas">
        {lista.map((n, i) => (
          <li key={i} className={s.has(i) ? 'dz certa' : 'dz'} aria-label={s.has(i) ? `${dd(n)}, acertou` : dd(n)}>
            {l.tipo === 'palpites' && <small aria-hidden="true">{i + 1}</small>}
            {dd(n)}
            {s.has(i) && <Caneta i={i * passo} animar={animar} />}
          </li>
        ))}
      </ol>
      {extra && (l.campo === 'trevos' ? (
        <p className="extra">Trevos <span className="dezenas">{trevos(extra).map((t) => <span key={t} className={sorteados.includes(t) ? 'dz certa' : 'dz'}>{t}{sorteados.includes(t) && <Caneta i={6} animar={animar} />}</span>)}</span></p>
      ) : (
        <p className={extraCerto ? 'extra certo' : 'extra'}>{l.campo === 'mes' ? 'Mês' : 'Time'}: {extra}{extraCerto ? ', acertou' : ''}</p>
      ))}
    </div>
  );
}
