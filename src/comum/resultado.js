// Traduz as respostas das fontes de resultado para um formato só.
// Usado pelo navegador e pelas funções em /api.

export const URL_CAIXA = 'https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena';
export const URL_ESPELHO = 'https://loteriascaixa-api.herokuapp.com/api/megasena';

const seis = (l) => {
  const d = (l || []).map(Number).sort((a, b) => a - b);
  return d.length === 6 && new Set(d).size === 6 && d.every((n) => n >= 1 && n <= 60) ? d : null;
};

export function daCaixa(j) {
  const dezenas = seis(j?.listaDezenas);
  if (!dezenas || !j.numero) return null;
  const premios = {};
  for (const f of j.listaRateioPremio || []) {
    if (f.faixa >= 1 && f.faixa <= 3) premios['f' + (7 - f.faixa)] = Number(f.valorPremio) || 0;
  }
  return {
    concurso: Number(j.numero), data: j.dataApuracao || '', dezenas, premios, fonte: 'CAIXA',
    proximo: { concurso: Number(j.numeroConcursoProximo) || Number(j.numero) + 1, data: j.dataProximoConcurso || '' },
  };
}

export function doEspelho(j) {
  const dezenas = seis(j?.dezenas);
  if (!dezenas || !j.concurso) return null;
  const premios = {};
  for (const f of j.premiacoes || []) {
    if (f.faixa >= 1 && f.faixa <= 3) premios['f' + (7 - f.faixa)] = Number(f.valorPremio) || 0;
  }
  return {
    concurso: Number(j.concurso), data: j.data || '', dezenas, premios, fonte: 'API Loterias',
    proximo: { concurso: Number(j.proximoConcurso) || Number(j.concurso) + 1, data: j.dataProximoConcurso || '' },
  };
}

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
export async function consultar(base, traduzir, concurso, ms = 7000) {
  if (concurso) {
    try {
      const r = traduzir(await baixar(`${base}/${concurso}`, ms));
      if (r && r.concurso === concurso) return { situacao: 'sorteado', ...r };
    } catch { /* concurso futuro costuma dar erro: confirma pelo mais recente */ }
  }
  const u = traduzir(await baixar(base === URL_ESPELHO ? `${base}/latest` : base, ms));
  if (!u) throw new Error('resposta inesperada');
  if (!concurso || u.concurso === concurso) return { situacao: 'sorteado', ...u };
  if (u.concurso < concurso) {
    return { situacao: 'aguardando', concurso, ultimo: u.concurso, data: u.proximo.concurso === concurso ? u.proximo.data : '', fonte: u.fonte };
  }
  throw new Error('concurso não encontrado');
}
