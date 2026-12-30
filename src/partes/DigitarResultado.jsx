import { useRef, useState } from 'react';
import { CampoExtra } from './Volante.jsx';
import { limites } from '../comum/conferencia.js';
import { loteria } from '../comum/loterias.js';
import { sorteadas } from '../comum/resultado.js';

/** Fileira de casas que pula sozinha para a próxima. */
function Casas({ n, digitos, valor, aoMudar, rotulo, largo, ruim }) {
  const refs = useRef([]);
  function digitar(i, texto) {
    const so = texto.replace(/\D/g, '');
    if (so.length > digitos) { // colou tudo de uma vez
      const l = (/\D/.test(texto.trim()) ? texto.match(new RegExp(`\\d{1,${digitos}}`, 'g')) : so.match(new RegExp(`\\d{${digitos}}`, 'g'))) || [];
      aoMudar(Array.from({ length: n }, (_, q) => l[q] || ''));
      refs.current[Math.min(n - 1, l.length)]?.focus();
      return;
    }
    aoMudar((l) => l.map((x, q) => (q === i ? so : x)));
    if (so.length === digitos) refs.current[i + 1]?.focus();
  }
  return (
    <fieldset>
      <legend>{rotulo}</legend>
      <div className={largo ? 'casas largas' : 'casas'}>
        {valor.map((v, i) => (
          <input key={i} ref={(el) => { refs.current[i] = el; }} value={v} inputMode="numeric" aria-label={`${rotulo}, ${i + 1}`} aria-invalid={ruim(v, i)}
            onChange={(e) => digitar(i, e.target.value)} onFocus={(e) => e.target.select()}
            onBlur={() => { if (digitos === 2) aoMudar((l) => l.map((x, q) => (q === i && x.length === 1 ? '0' + x : x))); }}
            onKeyDown={(e) => { if (e.key === 'Backspace' && !v) refs.current[i - 1]?.focus(); }} />
        ))}
      </div>
    </fieldset>
  );
}

const TITULOS = { numeros: 'Ou digite os números sorteados', colunas: 'Ou digite o número de cada coluna', palpites: 'Ou marque o resultado de cada partida', bilhete: 'Ou digite os 5 bilhetes premiados, do 1º ao 5º' };

export default function DigitarResultado({ lot, aoEnviar }) {
  const l = loteria(lot);
  const quantas = l.tipo === 'numeros' ? l.K : l.tipo === 'colunas' ? 7 : l.tipo === 'palpites' ? 14 : 5;
  const [a, setA] = useState(() => Array(quantas).fill(''));
  const [b, setB] = useState(() => Array(quantas).fill(''));
  const [extra, setExtra] = useState('');
  const [erro, setErro] = useState('');

  const ruim = (lista) => (v, i) => {
    if (l.tipo !== 'numeros' || !v) return false;
    const [x, y] = limites(l), n = Number(v);
    return (v.length === 2 && (n < x || n > y)) || (v.length === 2 && lista.findIndex((q) => q.length === 2 && Number(q) === n) !== i);
  };

  function enviar(e) {
    e.preventDefault();
    setErro('');
    const ler = (x) => (x.every(Boolean) ? sorteadas(x, lot) : null);
    const dezenas = ler(a), dezenas2 = l.id === 'dupla' ? ler(b) : undefined;
    if (!dezenas || (l.id === 'dupla' && !dezenas2)) {
      setErro({
        numeros: `Digite os ${l.K} números sorteados${l.id === 'dupla' ? ' em cada sorteio' : ''}, diferentes entre si, de ${l.zero ? '00 a 99' : `01 a ${l.N}`}.`,
        colunas: 'Digite um número de 0 a 9 para cada uma das 7 colunas.', palpites: 'Marque o resultado das 14 partidas.', bilhete: 'Digite os 5 bilhetes, com 5 ou 6 algarismos cada.',
      }[l.tipo]);
      return;
    }
    if (l.campo === 'trevos' && extra.length !== 3) { setErro('Marque os 2 trevos sorteados.'); return; }
    if (l.campo && !extra.trim()) { setErro(l.campo === 'mes' ? 'Escolha o Mês da Sorte sorteado.' : 'Digite o Time do Coração sorteado.'); return; }
    aoEnviar({ dezenas, ...(dezenas2 ? { dezenas2 } : {}), extra: extra.trim() });
  }

  return (
    <form className="digitar" onSubmit={enviar}>
      {l.tipo === 'palpites' ? (
        <fieldset>
          <legend>{TITULOS.palpites}</legend>
          <div className="partidas">
            {a.map((v, i) => (
              <div key={i} role="group" aria-label={`Partida ${i + 1}`}><b>{i + 1}</b>
                {['1', 'X', '2'].map((n) => <button type="button" key={n} aria-pressed={v === n} onClick={() => setA(a.map((x, q) => (q === i ? n : x)))}>{n}</button>)}
              </div>
            ))}
          </div>
        </fieldset>
      ) : (
        <Casas n={quantas} digitos={l.tipo === 'numeros' ? 2 : l.tipo === 'colunas' ? 1 : 6} largo={l.tipo === 'bilhete'} valor={a} aoMudar={setA} ruim={ruim(a)} rotulo={l.id === 'dupla' ? 'Ou digite o 1º sorteio' : TITULOS[l.tipo]} />
      )}
      {l.id === 'dupla' && <Casas n={6} digitos={2} valor={b} aoMudar={setB} ruim={ruim(b)} rotulo="2º sorteio" />}
      <CampoExtra lot={lot} valor={extra} aoMudar={setExtra} maxTrevos={2} claro />
      <button type="submit" className="botao contorno">Conferir</button>
      {erro && <p className="aviso erro" role="alert">{erro}</p>}
    </form>
  );
}
