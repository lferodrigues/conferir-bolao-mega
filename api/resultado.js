// GET /api/resultado?loteria=mega&concurso=3100
// Tenta a CAIXA e, se ela não responder ao servidor, um espelho público.
import { consultar } from '../src/comum/resultado.js';
import { LOTERIAS } from '../src/comum/loterias.js';

export default async function handler(req, res) {
  const lot = String(req.query.loteria || 'mega');
  const pedido = String(req.query.concurso ?? '');
  if (!LOTERIAS.some((l) => l.id === lot)) return res.status(400).json({ erro: 'Loteria desconhecida.' });
  if (pedido && !/^\d{1,5}$/.test(pedido)) return res.status(400).json({ erro: 'Número de concurso inválido.' });
  const concurso = pedido ? Number(pedido) : null;

  for (const fonte of ['caixa', 'espelho']) {
    try {
      const r = await consultar(fonte, lot, concurso, 4500);
      res.setHeader('Cache-Control', r.situacao === 'sorteado' && concurso ? 's-maxage=600, stale-while-revalidate=3600' : 's-maxage=60');
      return res.status(200).json(r);
    } catch (e) {
      console.warn('fonte falhou', fonte, lot, e.message);
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(502).json({ erro: 'As fontes de resultado não responderam agora. Tente de novo em alguns minutos ou digite o resultado.' });
}
