// Traduz as respostas das fontes de resultado para um formato só.
// Usado pelo navegador e pelas funções em /api.
import { dezenasValidas, limites, trevos } from './conferencia.js';
import { loteria } from './loterias.js';

export const enderecoCaixa = (lot) => `https://servicebus2.caixa.gov.br/portaldeloterias/api/${loteria(lot).api}`;
/** Espelho público. Não tem a Loteca. */
export const enderecoEspelho = (lot) => (lot === 'loteca' ? null : `https://loteriascaixa-api.herokuapp.com/api/${loteria(lot).api}`);

const limpo = (t) => String(t ?? '').replace(/\u0000/g, '').trim();

/** Valida as dezenas sorteadas. Devolve null se algo não bate com a loteria. */
export function sorteadas(lista, lot) {
  const l = loteria(lot), d = (lista || []).map(limpo);
  if (l.tipo === 'numeros') {
    const n = d.map(Number).sort((a, b) => a - b), [a, b] = limites(l);
    return n.length === l.K && new Set(n).size === n.length && n.every((x) => Number.isInteger(x) && x >= a && x <= b) ? n : null;
  }
  if (l.tipo === 'colunas') { const c = d.map((x) => String(Number(x))); return c.length === 7 && c.every((x) => /^\d$/.test(x)) ? c : null; }
  if (l.tipo === 'palpites') return dezenasValidas(d, lot) && d.every((x) => x.length === 1) ? d : null;
  return d.length === 5 && d.every((x) => /^\d{5,6}$/.test(x)) ? d : null;
}

function montar({ lot, concurso, data, dezenas, dezenas2, extra, rateio, proximo, dataProximo, fonte }) {
  const l = loteria(lot);
  const d = sorteadas(dezenas, lot);
  if (!d || !Number(concurso)) return null;
  const r = { loteria: l.id, concurso: Number(concurso), data: limpo(data), dezenas: d, premios: {}, fonte };
  if (l.id === 'dupla') { r.dezenas2 = sorteadas(dezenas2, lot); if (!r.dezenas2) return null; }
  if (l.campo) {
    r.extra = l.campo === 'trevos' ? trevos((extra || []).map((t) => Number(t)).join('-')).sort().join('-') : limpo(extra);
    if (!r.extra || (l.campo === 'trevos' && r.extra.length !== 3)) return null;
  }
  for (const f of rateio || []) if (f.faixa >= 1 && f.faixa <= 20) r.premios[`p${f.faixa}`] = Number(f.valorPremio) || 0;
  r.proximo = { concurso: Number(proximo) || r.concurso + 1, data: limpo(dataProximo) };
  return r;
}

const coluna = (j) => {
  const a = j.nuGolEquipeUm, b = j.nuGolEquipeDois;
  if (a == null || b == null || a === '' || b === '') return '';
  return Number(a) > Number(b) ? '1' : Number(a) < Number(b) ? '2' : 'X';
};

export const daCaixa = (lot) => (j) => montar({
  lot, fonte: 'CAIXA', concurso: j?.numero, data: j?.dataApuracao,
  dezenas: lot === 'loteca' ? [...(j?.listaResultadoEquipeEsportiva || [])].sort((a, b) => a.nuSequencial - b.nuSequencial).map(coluna) : j?.listaDezenas,
  dezenas2: j?.listaDezenasSegundoSorteio, extra: lot === 'milionaria' ? j?.trevosSorteados : j?.nomeTimeCoracaoMesSorte,
  rateio: j?.listaRateioPremio, proximo: j?.numeroConcursoProximo, dataProximo: j?.dataProximoConcurso,
});

export const doEspelho = (lot) => (j) => montar({
  lot, fonte: 'API Loterias', concurso: j?.concurso, data: j?.data,
  dezenas: lot === 'dupla' ? j?.dezenas?.slice(0, 6) : j?.dezenas, dezenas2: lot === 'dupla' ? j?.dezenas?.slice(6) : null,
  extra: lot === 'milionaria' ? j?.trevos : j?.timeCoracao || j?.mesSorte,
  rateio: j?.premiacoes, proximo: j?.proximoConcurso, dataProximo: j?.dataProximoConcurso,
});

async function baixar(url, ms) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/**
 * Procura o resultado em uma fonte.
 * Só devolve "sorteado" quando o número do concurso bate com o pedido:
 * nunca confere jogos com o sorteio errado.
 */
export async function consultar(fonte, lot, concurso, ms = 7000) {
  const espelho = fonte === 'espelho';
  const base = espelho ? enderecoEspelho(lot) : enderecoCaixa(lot);
  if (!base) throw new Error('fonte sem esta loteria');
  const traduzir = (espelho ? doEspelho : daCaixa)(lot);
  if (concurso) {
    try {
      const r = traduzir(await baixar(`${base}/${concurso}`, ms));
      if (r && r.concurso === concurso) return { situacao: 'sorteado', ...r };
    } catch { /* concurso futuro costuma dar erro: confirma pelo mais recente */ }
  }
  const u = traduzir(await baixar(espelho ? `${base}/latest` : base, ms));
  if (!u) throw new Error('resposta inesperada');
  if (!concurso || u.concurso === concurso) return { situacao: 'sorteado', ...u };
  if (u.concurso < concurso) {
    return { situacao: 'aguardando', loteria: lot, concurso, ultimo: u.concurso, data: u.proximo.concurso === concurso ? u.proximo.data : '', fonte: u.fonte };
  }
  throw new Error('concurso não encontrado');
}
