import { DADOS } from '../comum/privacidade.js';

/** Dados separados entre o que o site precisa e o que é escolha da pessoa. */
export default function OQueUsamos({ curto = false }) {
  const grupos = [
    ['Necessário para o site funcionar', DADOS.filter((d) => d.necessario)],
    ['Só se você quiser usar', DADOS.filter((d) => !d.necessario)],
  ];
  return (
    <div className="usamos">
      {grupos.map(([titulo, lista]) => (
        <section key={titulo}>
          <h3>{titulo}</h3>
          <dl>
            {lista.map((d) => (
              <div key={d.o}>
                <dt>{d.o}</dt>
                <dd>{d.para}{!curto && <small>Por quanto tempo: {d.prazo}.<br />Base legal: {d.base}.</small>}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
