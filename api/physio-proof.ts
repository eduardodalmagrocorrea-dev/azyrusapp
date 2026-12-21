import { sameOrigin, session } from './lib/security.js';
import { issuePhotoProof, verifyPhotoProof, validHash, validStatus, proofDate } from './lib/physio-proof.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
  if (!sameOrigin(req) || !session(req)) return res.status(401).json({ error: 'Acesso expirado. Entre no AZYRUS novamente.' });
  const secret = process.env.AUTH_SECRET || '';
  if (Buffer.byteLength(secret) < 32) return res.status(503).json({ error: 'Certificação de horário indisponível.' });
  const { action, photoHash, date, status, proof } = req.body ?? {};
  if (!validHash(photoHash) || !validStatus(status) || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'Registro inválido.' });
  }
  if (action === 'issue') {
    // Time is determined exclusively on the server, as soon as the photo hash arrives.
    const now = new Date();
    if (date !== proofDate(now)) return res.status(400).json({ error: 'Só é possível certificar a foto do dia atual, no horário de Brasília.' });
    return res.status(200).json({ proof: issuePhotoProof(photoHash, date, status, secret, now) });
  }
  if (action === 'verify') {
    return res.status(200).json({ valid: verifyPhotoProof(proof, photoHash, date, status, secret) });
  }
  return res.status(400).json({ error: 'Ação inválida.' });
}
