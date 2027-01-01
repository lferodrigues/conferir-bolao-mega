// GET /api/limpeza: apaga do banco os bolões com mais de 90 dias.
// Chamada uma vez por dia pelo Vercel Cron (veja vercel.json).
import { SignJWT, importPKCS8 } from 'jose';

const BANCO = process.env.FIREBASE_DATABASE_URL || 'https://confere-mega-sena-default-rtdb.firebaseio.com';

async function acesso(conta) {
  const chave = await importPKCS8(conta.private_key, 'RS256');
  const jwt = await new SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(conta.client_email).setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt().setExpirationTime('10m').sign(chave);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  if (!r.ok) throw new Error('Conta de serviço recusada: ' + r.status);
  return (await r.json()).access_token;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ erro: 'Não autorizado.' });
  }
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return res.status(200).json({ ok: false, motivo: 'FIREBASE_SERVICE_ACCOUNT não configurada.' });

  try {
    const token = await acesso(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT));
    const banco = async (caminho, opcoes = {}) => {
      const r = await fetch(`${BANCO}/${caminho}`, { ...opcoes, headers: { Authorization: `Bearer ${token}` } });
      if (!r.ok) throw new Error(`banco ${r.status}`);
      return r.json();
    };
    const pessoas = Object.keys((await banco('boloes.json?shallow=true')) || {});
    let apagados = 0;
    for (const uid of pessoas) {
      const velhos = await banco(`boloes/${encodeURIComponent(uid)}.json?orderBy="expiraEm"&endAt=${Date.now()}`);
      const ids = Object.keys(velhos || {});
      if (!ids.length) continue;
      const caminhos = {};
      for (const id of ids) {
        // Tira também o acesso de quem recebeu o bolão.
        for (const m of Object.keys((await banco(`membros/${encodeURIComponent(uid)}/${encodeURIComponent(id)}.json`)) || {})) {
          caminhos[`comigo/${m}/${id}`] = null;
        }
        caminhos[`membros/${uid}/${id}`] = null;
        caminhos[`boloes/${uid}/${id}`] = null;
        caminhos[`arquivos/${uid}/${id}`] = null;
        if (velhos[id].visita) caminhos[`visitas/${velhos[id].visita}`] = null;
        caminhos[`conteudos/${uid}/${id}`] = null;
      }
      await banco('.json', { method: 'PATCH', body: JSON.stringify(caminhos) });
      apagados += ids.length;
    }
    return res.status(200).json({ ok: true, apagados });
  } catch (e) {
    console.error('limpeza', e.message);
    return res.status(500).json({ ok: false, erro: e.message });
  }
}
