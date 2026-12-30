// GET /api/resultado?concurso=3100
// Tenta a CAIXA e, se ela não responder ao servidor, um espelho público.
import { consultar, daCaixa, doEspelho, URL_CAIXA, URL_ESPELHO } from '../src/comum/resultado.js';

export default async function handler(req, res) {
  const pedido = String(req.query.concurso ?? '');
  if (pedido && !/^\d{1,5}$/.test(pedido)) return res.status(400).json({ erro: 'Número de concurso inválido.' });
  const concurso = pedido ? Number(pedido) : null;

  for (const [base, traduzir] of [[URL_CAIXA, daCaixa], [URL_ESPELHO, doEspelho]]) {
    try {
      const r = await consultar(base, traduzir, concurso, 4500);
      res.setHeader('Cache-Control', r.situacao === 'sorteado' && concurso ? 's-maxage=600, stale-while-revalidate=3600' : 's-maxage=60');
      return res.status(200).json(r);
    } catch (e) {
      console.warn('fonte falhou', base, e.message);
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(502).json({ erro: 'As fontes de resultado não responderam agora. Tente de novo em alguns minutos ou digite as dezenas.' });
}
