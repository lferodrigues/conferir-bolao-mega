// Regras e probabilidades das loterias da CAIXA. Tudo calculado, nada decorado.
// Preços e dias conferidos em dezembro de 2026; mudam por decisão da CAIXA.

export const comb = (n, k) => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) r = (r * (n - i + 1)) / i;
  return Math.round(r);
};

/** Chance de acertar exatamente h, marcando m de N números, com K sorteados. */
export const chance = (N, K, m, h) => (comb(m, h) * comb(N - m, K - h)) / comb(N, K);

const A = 'segunda a sexta e domingo';
const B = 'terça, quinta e domingo';
const C = 'segunda, quarta e sexta';

export const LOTERIAS = [
  { id: 'mega', tipo: 'numeros', api: 'megasena', conc: 3100, porAno: 156, nome: 'Mega-Sena', busca: /mega|\bsena\b/, N: 60, K: 6, min: 6, max: 20, preco: 6, faixas: [6, 5, 4], nomes: { 6: 'Sena', 5: 'Quina', 4: 'Quadra' }, dias: B, regra: 'Marque de 6 a 20 números, de 1 a 60. São sorteados 6.' },
  { id: 'lotofacil', tipo: 'numeros', api: 'lotofacil', conc: 3867, porAno: 310, nome: 'Lotofácil', busca: /loto\s?facil/, N: 25, K: 15, min: 15, max: 20, preco: 3.5, faixas: [15, 14, 13, 12, 11], dias: A, regra: 'Marque de 15 a 20 números, de 1 a 25. São sorteados 15.' },
  { id: 'quina', tipo: 'numeros', api: 'quina', conc: 7199, porAno: 310, nome: 'Quina', busca: /\bquina\b/, N: 80, K: 5, min: 5, max: 15, preco: 3, faixas: [5, 4, 3, 2], nomes: { 5: 'Quina', 4: 'Quadra', 3: 'Terno', 2: 'Duque' }, dias: A, regra: 'Marque de 5 a 15 números, de 1 a 80. São sorteados 5.' },
  { id: 'lotomania', tipo: 'numeros', api: 'lotomania', conc: 3017, porAno: 156, zero: true, nome: 'Lotomania', busca: /lotomania/, N: 100, K: 20, min: 50, max: 50, preco: 3, faixas: [20, 19, 18, 17, 16, 15, 0], dias: C, regra: 'Marque 50 números, de 00 a 99. São sorteados 20. Não acertar nenhum também ganha.' },
  { id: 'dupla', tipo: 'numeros', api: 'duplasena', conc: 3050, porAno: 156, nome: 'Dupla Sena', busca: /dupla/, N: 50, K: 6, min: 6, max: 15, preco: 3, faixas: [6, 5, 4, 3], nomes: { 6: 'Sena', 5: 'Quina', 4: 'Quadra', 3: 'Terno' }, dias: C, regra: 'Marque de 6 a 15 números, de 1 a 50. A mesma aposta vale para dois sorteios de 6 números. As chances abaixo são por sorteio.' },
  { id: 'timemania', tipo: 'numeros', api: 'timemania', conc: 2487, porAno: 156, campo: 'time', nome: 'Timemania', busca: /time\s?mania/, N: 80, K: 7, min: 10, max: 10, preco: 3.5, faixas: [7, 6, 5, 4, 3], extra: 'Time do Coração: 1 em 80', dias: B, regra: 'Marque 10 números, de 1 a 80, e um Time do Coração. São sorteados 7 números e um time.' },
  { id: 'diadesorte', tipo: 'numeros', api: 'diadesorte', conc: 1384, porAno: 310, campo: 'mes', nome: 'Dia de Sorte', busca: /dia\s?de\s?sorte/, N: 31, K: 7, min: 7, max: 15, preco: 2.5, faixas: [7, 6, 5, 4], extra: 'Mês da Sorte: 1 em 12', dias: A, regra: 'Marque de 7 a 15 números, de 1 a 31, e um Mês da Sorte. São sorteados 7 números e um mês.' },
  { id: 'supersete', tipo: 'colunas', api: 'supersete', conc: 940, porAno: 156, nome: 'Super Sete', busca: /super\s?(sete|7)/, preco: 3, dias: C, regra: 'São 7 colunas com números de 0 a 9. Na aposta simples, marque um número em cada coluna. Ganha quem acerta de 3 a 7 colunas.' },
  { id: 'milionaria', tipo: 'numeros', api: 'maismilionaria', conc: 420, porAno: 104, campo: 'trevos', N: 50, K: 6, min: 6, max: 12, nome: '+Milionária', busca: /milionaria/, preco: 6, dias: 'quarta e mais um dia da semana', regra: 'Marque de 6 a 12 números, de 1 a 50, e de 2 a 6 trevos, de 1 a 6. São sorteados 6 números e 2 trevos.' },
  { id: 'loteca', tipo: 'palpites', api: 'loteca', conc: 1290, porAno: 55, nome: 'Loteca', busca: /loteca/, preco: 4, dias: 'um concurso por semana, com jogos de futebol', regra: 'São 14 jogos de futebol. Em cada um, marque coluna 1, empate ou coluna 2. A aposta mínima já inclui um duplo. Ganha quem acerta 14 ou 13 jogos.' },
  { id: 'federal', tipo: 'bilhete', api: 'federal', conc: 6129, porAno: 104, nome: 'Loteria Federal', busca: /federal/, preco: 4, semChance: true, dias: 'quarta e domingo', regra: 'O bilhete já vem numerado e é vendido em 10 frações. São 5 prêmios principais, mais prêmios para milhar, centena e dezena de qualquer um deles, e para aproximação, dezena vizinha e unidade do 1º prêmio.' },
];

/**
 * Entre quais concursos um recibo desta loteria pode estar. "conc" é o número em
 * 30/12/2026 e "porAno" quantos sorteios há por ano: a faixa anda com o tempo.
 */
export function concursosPossiveis(l, agora = Date.now()) {
  const anos = Math.max(0, (agora - Date.UTC(2026, 11, 30)) / 3.156e10);
  return [l.conc - 400, Math.round(l.conc + 200 + anos * l.porAno * 1.15)];
}
export const loteria = (id) => LOTERIAS.find((l) => l.id === id) || LOTERIAS[0];
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const porId = Object.fromEntries(LOTERIAS.map((l) => [l.id, l]));

const milhar = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
export const umEm = (p) => (p > 0 ? `1 em ${1 / p < 100 ? (1 / p).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : milhar(1 / p)}` : 'impossível');
export const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ');

/** Todas as faixas de prêmio de uma aposta com m números. */
export function faixas(l, m = l.min) {
  if (l.id === 'supersete') return [7, 6, 5, 4, 3].map((h) => ({ rotulo: `${h} colunas`, p: (comb(7, h) * 9 ** (7 - h)) / 1e7 }));
  if (l.id === 'federal') return [];
  // Na Loteca, a conta oficial é da aposta mínima: um duplo, ou seja, 2 apostas em 3^14.
  if (l.id === 'loteca') return [{ rotulo: '14 acertos', p: 2 / 3 ** 14 }, { rotulo: '13 acertos', p: 56 / 3 ** 14 }];
  if (l.id === 'milionaria') {
    const trevo = { 2: 1 / 15, 1: 8 / 15, 0: 6 / 15 };
    return [[6, [2], '6 números + 2 trevos'], [6, [1, 0], '6 números + 1 ou nenhum trevo'], [5, [2], '5 números + 2 trevos'], [5, [1, 0], '5 números + 1 ou nenhum trevo'], [4, [2], '4 números + 2 trevos'], [4, [1, 0], '4 números + 1 ou nenhum trevo'], [3, [2], '3 números + 2 trevos'], [3, [1], '3 números + 1 trevo'], [2, [2], '2 números + 2 trevos'], [2, [1], '2 números + 1 trevo']]
      .map(([h, t, rotulo]) => ({ rotulo, p: chance(50, 6, 6, h) * t.reduce((s, x) => s + trevo[x], 0) }));
  }
  return l.faixas.map((h) => ({ rotulo: `${h} acertos${l.nomes ? ` (${l.nomes[h]})` : ''}`, p: chance(l.N, l.K, m, h) }));
}
export const principal = (l, m) => faixas(l, m)[0]?.p ?? 0;
export const custo = (l, m = l.min) => (l.N ? comb(m, l.min) * l.preco : l.preco);

export const semAcento = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Descobre de quais loterias o texto fala, com quantos números e quantos jogos. */
export function entender(texto) {
  let t = semAcento(texto);
  const achadas = [];
  // Os nomes compostos primeiro, para "Dupla Sena" não virar Mega-Sena.
  for (const id of ['federal', 'loteca', 'dupla', 'diadesorte', 'supersete', 'milionaria', 'timemania', 'lotomania', 'lotofacil', 'mega', 'quina']) {
    const l = porId[id];
if (id === 'quina' && /quina (da|na) mega|(quadra|(?<!mega[\s-])sena)( e|,| ou) quina|quina( e|,| ou) (quadra|sena\b)/.test(semAcento(texto))) continue; // quina como faixa de prêmio
    if (l.busca.test(t)) { achadas.push(l); t = t.replace(id === 'mega' ? /mega[\s-]?sena|mega da virada|mega|\bsena\b/g : new RegExp(l.busca.source + (id === 'dupla' ? '[\\s-]?(de\\s)?(sena|pascoa)?' : ''), 'g'), ' '); }
  }
  const marcados = Number((t.match(/(\d{1,2})\s*(?:numeros|dezenas)/) || [])[1]) || null;
  const jogos = Number(((t.match(/(\d[\d.]*)\s*(?:jogos|apostas|cartoes|volantes|bilhetes)/) || [])[1] || '').replace(/\./g, '')) || null;
  return { achadas: LOTERIAS.filter((l) => achadas.includes(l)), marcados, jogos };
}

const cabe = (l, m) => l.N && l.id !== 'milionaria' && m >= l.min && m <= l.max;

/** Os fatos exatos sobre uma loteria, em texto. */
export function ficha(l, marcados, jogos) {
  const m = cabe(l, marcados) ? marcados : l.min;
  const linhas = [
    `${l.nome}: ${l.regra}`,
    `Aposta mínima: ${reais(l.preco)}. Sorteios: ${l.dias}.`,
    l.semChance ? 'Aposta mínima é uma fração do bilhete, um décimo do prêmio. O bilhete inteiro custa R$ 40,00.' : `Chances ${l.N && l.id !== 'milionaria' ? `com ${m} números (${reais(custo(l, m))})` : 'na aposta simples'}: ${faixas(l, m).map((f) => `${f.rotulo}: ${umEm(f.p)}`).join('; ')}.`,
  ];
  if (l.extra) linhas.push(`${l.extra}.`);
  if (l.N && l.max > l.min && l.id !== 'milionaria') {
    linhas.push(`Prêmio principal por quantidade de números: ${Array.from({ length: l.max - l.min + 1 }, (_, i) => l.min + i).map((k) => `${k} números, ${reais(custo(l, k))}, ${umEm(principal(l, k))}`).join('; ')}.`);
  }
  if (jogos > 1 && !l.semChance) linhas.push(`${milhar(jogos)} jogos diferentes de ${m} números custam ${reais(jogos * custo(l, m))} e dão ${umEm(Math.min(1, jogos * principal(l, m)))} de chance no prêmio principal (sem combinações repetidas entre eles).`);
  return linhas.join('\n');
}

export const comparacao = () => LOTERIAS.filter((l) => !l.semChance).sort((a, b) => principal(b) - principal(a)).map((l) => `${l.nome}: ${umEm(principal(l))}, aposta de ${reais(l.preco)}`);

export const GERAIS = {
  premio: 'O prêmio prescreve em 90 dias corridos a partir do sorteio. O valor divulgado pela CAIXA já vem com o Imposto de Renda de 30% descontado; prêmio pequeno, dentro da faixa de isenção, não paga.',
  horario: 'Em 2026 os sorteios são às 21h de segunda a sexta e às 11h de domingo (horário de Brasília), sem sorteio regular aos sábados. Feriados mudam o calendário: confirme no site da CAIXA.',
  acaso: 'Cada sorteio é independente. Número atrasado, número quente, sequência e datas têm exatamente a mesma chance de qualquer outra combinação. Só fazer mais jogos diferentes aumenta a chance, e o custo sobe na mesma proporção.',
  retorno: 'Na média, quem joga perde dinheiro: só uma parte da arrecadação volta em prêmios. Loteria é diversão, não investimento.',
  virada: 'A Mega da Virada é um concurso especial da Mega-Sena que não acumula: se ninguém acertar 6 números, o prêmio vai para quem acertou 5. A chance por jogo é a mesma da Mega-Sena comum. A edição de 2026 é o concurso 3100, com sorteio em 01/01/2027, às 11h.',
  bolao: 'O bolão aumenta a chance do grupo, porque junta mais jogos, mas o prêmio é dividido na mesma proporção.',
};
