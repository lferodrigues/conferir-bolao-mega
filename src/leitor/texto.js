// Encontra jogos da Mega-Sena em texto corrido: PDF digital, comprovante do
// app da Caixa, planilha impressa, lista digitada.

const ehJogo = (d) => d.length >= 6 && d.length <= 20 && new Set(d).size === d.length && d.every((n) => n >= 1 && n <= 60);

/** Linha impressa do volante em branco: 01 02 03 ... 10. */
const linhaDoVolante = (d) => d.length === 10 && d[0] % 10 === 1 && d.every((n, i) => n === d[0] + i);

/** Corta "05 14 22 36 44 57 02 15 ..." onde a sequência recomeça. */
function separar(nums) {
  if (nums.length < 12) return [nums];
  const partes = [];
  let atual = [nums[0]];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] <= nums[i - 1] && atual.length >= 6) { partes.push(atual); atual = []; }
    atual.push(nums[i]);
  }
  partes.push(atual);
  return partes;
}

export function jogosDoTexto(texto) {
  const jogos = [];
  for (const linha of String(texto).split(/\r?\n/)) {
    const trechos = linha.match(/(?<![\d/.:,])\d{1,2}(?:\s*[-–—,;.|•·]\s*|\s+)(?:\d{1,2}(?:\s*[-–—,;.|•·]\s*|\s+)){4,}\d{1,2}(?![\d/:])/g) || [];
    for (const t of trechos) {
      const nums = t.match(/\d{1,2}/g).map(Number);
      for (const parte of separar(nums)) {
        if (ehJogo(parte) && !linhaDoVolante(parte)) jogos.push([...parte].sort((a, b) => a - b));
      }
    }
  }
  return jogos;
}

export function concursoDoTexto(texto) {
  const t = String(texto);
  const perto = t.match(/conc(?:urso)?[^\d]{0,30}(\d{4})(?!\d)/i);
  const plausivel = (n) => n >= 2500 && n <= 5999;
  if (perto && plausivel(+perto[1])) return +perto[1];
  if (/conc/i.test(t)) {
    const solto = [...t.matchAll(/^\s*(\d{4})\b/gm)].map((m) => +m[1]).find(plausivel);
    if (solto) return solto;
  }
  return null;
}
