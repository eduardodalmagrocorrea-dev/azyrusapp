import { dbCommitBatch, dbGet } from './db';

export type PhysioStatus = 'attended' | 'missed' | 'not-scheduled';
export type PhysioLocation = {
  latitude: number;
  longitude: number;
  accuracy: number;
  capturedAt: string;
};
export type PhotoProof = {
  version: 1;
  id: string;
  date: string;
  status: PhysioStatus;
  capturedAt: string;
  photoHash: string;
  signature: string;
};

export type PhysioRecord = {
  status: PhysioStatus;
  photo?: string;
  photoTakenAt?: string; // legacy timestamp, not certified
  proof?: PhotoProof;
  location?: PhysioLocation;
  note: string;
  recordedAt: string;
};
export type PhysioRecords = Record<string, PhysioRecord>;
const KEY = 'physiotherapy-records-v1';

export const statusLabels: Record<PhysioStatus, string> = {
  attended: 'Fui',
  missed: 'Não fui',
  'not-scheduled': 'Sem sessão',
};

export function loadPhysioRecords() {
  return dbGet<PhysioRecords>(KEY);
}

export async function savePhysioRecords(before: PhysioRecords | undefined, next: PhysioRecords) {
  // Finalized records cannot be replaced or deleted through this app.
  for (const [date, record] of Object.entries(before ?? {})) {
    if (record.proof && JSON.stringify(next[date]) !== JSON.stringify(record)) {
      throw new Error('O registro certificado está fechado e não pode ser alterado.');
    }
  }
  // Same optimistic transaction as existing AZYRUS collections. Photos are
  // compressed JPEG strings, so JSON comparison includes the actual photo.
  await dbCommitBatch([{ key: KEY, before, after: next }]);
}

export async function capturePhysioLocation(): Promise<PhysioLocation> {
  if (!navigator.geolocation) throw new Error('Localização não disponível neste aparelho.');
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(p => resolve({
      latitude: p.coords.latitude,
      longitude: p.coords.longitude,
      accuracy: p.coords.accuracy,
      capturedAt: new Date(p.timestamp).toISOString(),
    }), () => reject(new Error('Não foi possível obter a localização. Verifique a permissão ou continue sem GPS.')), {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 15000,
    });
  });
}

export async function hashPhysioPhoto(photo: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(photo));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function requestProof(body: Record<string, unknown>) {
  const response = await fetch('/api/physio-proof', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    cache: 'no-store', body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Não foi possível certificar o horário.');
  return data;
}

export async function certifyPhysioPhoto(photo: string, date: string, status: PhysioStatus): Promise<PhotoProof> {
  const photoHash = await hashPhysioPhoto(photo);
  const { proof } = await requestProof({ action: 'issue', photoHash, date, status });
  if (!proof || proof.date !== date || proof.status !== status || proof.photoHash !== photoHash ||
    proof.version !== 1 || !Number.isFinite(Date.parse(proof.capturedAt)) || !proof.signature) {
    throw new Error('Não foi possível certificar o horário. Tire outra foto.');
  }
  return proof as PhotoProof;
}

export async function verifyPhysioPhoto(photo: string, date: string, status: PhysioStatus, proof: PhotoProof): Promise<boolean> {
  const photoHash = await hashPhysioPhoto(photo);
  if (proof.photoHash !== photoHash || proof.date !== date || proof.status !== status) return false;
  const data = await requestProof({ action: 'verify', photoHash, date, status, proof });
  return data.valid === true;
}

export function certifiedTime(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium',
  }).format(new Date(value));
}

// Copy only a live camera frame; no file input or gallery.
export function takeCameraFrame(video: HTMLVideoElement): string {
  if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) throw new Error('Aguarde a câmera ficar pronta.');
  const scale = Math.min(1, 1200 / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Não foi possível capturar a imagem.');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const photo = canvas.toDataURL('image/jpeg', 0.78);
  if (!photo.startsWith('data:image/jpeg;')) throw new Error('Não foi possível capturar a imagem.');
  return photo;
}
