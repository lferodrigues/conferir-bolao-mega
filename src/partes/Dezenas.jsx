import { dd } from '../comum/conferencia.js';

/** Dezenas como no recibo; as certas ganham um círculo de caneta. */
export default function Dezenas({ lista, certas = [], animar = false }) {
  const s = new Set(certas);
  return (
    <ol className="dezenas">
      {lista.map((n, i) => {
        const certa = s.has(n);
        return (
          <li key={n} className={certa ? 'dz certa' : 'dz'} aria-label={certa ? `${dd(n)}, acertou` : dd(n)}>
            {dd(n)}
            {certa && (
              <svg className={animar ? 'caneta animar' : 'caneta'} style={{ '--i': i }} viewBox="0 0 60 44" aria-hidden="true">
                <path pathLength="1" d="M38 5C22 0 5 8 4 22s14 20 28 19 25-10 24-22S42 3 26 6" />
              </svg>
            )}
          </li>
        );
      })}
    </ol>
  );
}
