import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export const PROOF_TIMEZONE = 'America/Sao_Paulo';

export type ProofStatus = 'attended' | 'missed' | 'not-scheduled';

export type PhotoProof = {
  version: 1;
  id: string;
  date: string;
  status: ProofStatus;
  capturedAt: string;
  photoHash: string;
  signature: string;
};

export function proofDate(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PROOF_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find(p => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function validStatus(value: unknown): value is ProofStatus {
  return value === 'attended' || value === 'missed' || value === 'not-scheduled';
}

export function validHash(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
}

function proofKey(secret: string) {
  if (Buffer.byteLength(secret) < 32) throw new Error('Certificação indisponível');
  return createHmac('sha256', secret).update('AZYRUS:physio-proof:key:v1').digest();
}

function sign(proof: Omit<PhotoProof, 'signature'>, secret: string) {
  const message = JSON.stringify([
    'AZYRUS:physio-proof:v1', proof.version, proof.id, proof.date, proof.status, proof.capturedAt, proof.photoHash,
  ]);
  return createHmac('sha256', proofKey(secret)).update(message).digest('base64url');
}

// The caller cannot provide a timestamp. Production callers use the server clock.
export function issuePhotoProof(photoHash: string, date: string, status: ProofStatus, secret: string, now = new Date()): PhotoProof {
  if (!validHash(photoHash) || !validStatus(status) || date !== proofDate(now)) throw new Error('Registro deve corresponder ao dia atual (horário de Brasília).');
  const proof: Omit<PhotoProof, 'signature'> = {
    version: 1, id: randomUUID(), date, status, capturedAt: now.toISOString(), photoHash,
  };
  return { ...proof, signature: sign(proof, secret) };
}

export function verifyPhotoProof(value: unknown, photoHash: string, date: string, status: ProofStatus, secret: string): boolean {
  if (!value || typeof value !== 'object' || !validHash(photoHash) || !validStatus(status)) return false;
  const p = value as PhotoProof;
  if (p.version !== 1 || typeof p.id !== 'string' || !/^[a-f0-9-]{36}$/.test(p.id) ||
    p.date !== date || p.status !== status || p.photoHash !== photoHash ||
    typeof p.capturedAt !== 'string' || !Number.isFinite(Date.parse(p.capturedAt)) ||
    new Date(p.capturedAt).toISOString() !== p.capturedAt || proofDate(new Date(p.capturedAt)) !== p.date ||
    typeof p.signature !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(p.signature)) return false;
  const expected = Buffer.from(sign(p, secret));
  const actual = Buffer.from(p.signature);
  return actual.length === expected.length && timingSafeEqual(expected, actual);
}
