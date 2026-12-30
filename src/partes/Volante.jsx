import { useId, useState } from 'react';
import Modal from './Modal.jsx';
import { dd, dezenasValidas, limites, precoDoJogo, trevos } from '../comum/conferencia.js';
import { LOTERIAS, MESES, loteria, reais } from '../comum/loterias.js';

const alternar = (s, n, max) => { const c = new Set(s); if (c.has(n)) c.delete(n); else if (c.size < max) c.add(n); return c; };

/** Trevos, Mês da Sorte ou Time do Coração. */
export function CampoExtra({ lot, valor, aoMudar, maxTrevos = 6, claro = false }) {
  const { campo } = loteria(lot);
  const id = useId();
  if (campo === 'mes') {
    return (
      <label className="campo"><span>Mês da Sorte</span>
        <select value={valor} onChange={(e) => aoMudar(e.target.value)}><option value="">Escolha o mês</option>{MESES.map((m) => <option key={m}>{m}</option>)}</select>
      </label>
    );
  }
  if (campo === 'time') {
    return <label className="campo"><span>Time do Coração</span><input value={valor} maxLength={40} autoComplete="off" placeholder="Ex.: Tupi/MG" onChange={(e) => aoMudar(e.target.value)} /></label>;
  }
  if (campo === 'trevos') {
    const s = new Set(trevos(valor));
    return (
      <div className={claro ? 'campo trevos claro' : 'campo trevos'} role="group" aria-labelledby={id}>
        <span id={id}>Trevos</span>
        <span className="opcoes">{[1, 2, 3, 4, 5, 6].map((t) => <button type="button" key={t} aria-pressed={s.has(t)} onClick={() => aoMudar([...alternar(s, t, maxTrevos)].sort().join('-'))}>{t}</button>)}</span>
      </div>
    );
  }
  return null;
}

const vazias = (l) => (l.tipo === 'colunas' ? Array(7).fill('') : l.tipo === 'palpites' ? Array(14).fill('') : l.tipo === 'bilhete' ? [''] : []);

/** Edita um jogo marcando os números, como no volante de papel. */
export default function EditarJogo({ jogo, lot = 'mega', trocarLoteria, aoSalvar, aoFechar }) {
  const l = loteria(lot);
  const [dezenas, setDezenas] = useState(() => {
    if (!jogo) return vazias(l);
    if (l.tipo !== 'numeros') return jogo.dezenas;
    const [a, b] = limites(l);
    return [...new Set(jogo.dezenas.filter((n) => n >= a && n <= b))];
  });
  const [extra, setExtra] = useState(jogo?.extra || '');
  const [nome, setNome] = useState(jogo?.nome || '');
  const lista = l.tipo === 'numeros' ? [...dezenas].sort((a, b) => a - b) : dezenas;
  const valido = dezenasValidas(lista, lot);
  const noLugar = (i, v) => setDezenas((d) => d.map((x, q) => (q === i ? v : x)));

  let conta;
  if (l.tipo === 'numeros') {
    const falta = l.min - lista.length;
    conta = falta > 0 ? `Marque mais ${falta} ${falta === 1 ? 'número' : 'números'}` : `${lista.length} números marcados, aposta de ${reais(precoDoJogo({ dezenas: lista, extra }, lot))}`;
  } else if (l.tipo === 'bilhete') conta = valido ? '' : 'Digite os 5 ou 6 algarismos do bilhete';
  else {
    const falta = dezenas.filter((c) => !c).length;
    conta = falta ? `${falta === 1 ? 'Falta 1' : `Faltam ${falta}`} ${l.tipo === 'colunas' ? (falta === 1 ? 'coluna' : 'colunas') : (falta === 1 ? 'partida' : 'partidas')}` : `Aposta de ${reais(precoDoJogo({ dezenas }, lot))}`;
  }

  const [de, ate] = l.tipo === 'numeros' ? limites(l) : [0, 0];
  return (
    <Modal titulo={`${jogo ? 'Corrigir' : 'Adicionar'} jogo da ${l.nome}`} aoFechar={aoFechar}>
      {trocarLoteria && (
        <label className="campo"><span>Loteria</span>
          <select value={lot} onChange={(e) => trocarLoteria(e.target.value)}>{LOTERIAS.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
        </label>
      )}
      {jogo?.recorte && <img className="recorte" src={jogo.recorte} alt="Linha do jogo no comprovante" />}
      {l.tipo === 'numeros' && (
        <div className={l.N <= 25 ? 'volante cinco' : 'volante'} role="group" aria-label="Marque os números">
          {Array.from({ length: ate - de + 1 }, (_, i) => i + de).map((n) => (
            <button type="button" key={n} aria-pressed={dezenas.includes(n)} onClick={() => setDezenas((d) => [...alternar(d, n, l.max)])} aria-label={`Número ${dd(n)}`}>{dd(n)}</button>
          ))}
        </div>
      )}
      {l.tipo === 'colunas' && (
        <div className="volante sete">
          {dezenas.map((c, i) => (
            <div key={i} role="group" aria-label={`Coluna ${i + 1}`}><b>{i + 1}</b>
              {Array.from('0123456789').map((n) => <button type="button" key={n} aria-pressed={c.includes(n)} aria-label={`Coluna ${i + 1}, número ${n}`} onClick={() => noLugar(i, [...alternar([...c], n, 3)].sort().join(''))}>{n}</button>)}
            </div>
          ))}
        </div>
      )}
      {l.tipo === 'palpites' && (
        <div className="volante palpites">
          {dezenas.map((c, i) => (
            <div key={i} role="group" aria-label={`Partida ${i + 1}`}><b>{i + 1}</b>
              {['1', 'X', '2'].map((n) => <button type="button" key={n} aria-pressed={c.includes(n)} aria-label={{ 1: 'Coluna 1', X: 'Empate', 2: 'Coluna 2' }[n]} onClick={() => noLugar(i, ['1', 'X', '2'].filter((x) => (x === n) !== c.includes(x)).join(''))}>{n}</button>)}
            </div>
          ))}
        </div>
      )}
      {l.tipo === 'bilhete' && (
        <label className="campo"><span>Número do bilhete</span><input value={dezenas[0]} inputMode="numeric" maxLength={6} autoComplete="off" placeholder="033701" onChange={(e) => setDezenas([e.target.value.replace(/\D/g, '').slice(0, 6)])} /></label>
      )}
      {conta && <p className="volante-conta" aria-live="polite">{conta}</p>}
      <CampoExtra lot={lot} valor={extra} aoMudar={setExtra} />
      <label className="campo">
        <span>De quem é o jogo (opcional)</span>
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} autoComplete="off" />
      </label>
      <div className="acoes">
        <button type="button" className="botao claro" onClick={aoFechar}>Cancelar</button>
        <button type="button" className="botao" disabled={!valido} onClick={() => aoSalvar({ dezenas: lista, extra: extra.trim(), nome: nome.trim() })}>Salvar jogo</button>
      </div>
    </Modal>
  );
}
