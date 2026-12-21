import { dbCommitBatch, dbGet } from './db';
import { compressExercisePhoto } from './exercisePhoto';

export type PhysioStatus = 'attended' | 'missed' | 'not-scheduled';
export type PhysioLocation = {
  latitude: number;
  longitude: number;
  accuracy: number;
  capturedAt: string;
};
export type PhysioRecord = {
  status: PhysioStatus;
  photo?: string;
  photoTakenAt?: string;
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

export async function compressPhysioPhoto(file: File): Promise<string> {
  if (file.size > 30 * 1024 * 1024) throw new Error('A foto deve ter até 30 MB.');
  try {
    return await compressExercisePhoto(file);
  } catch {
    throw new Error('Não foi possível abrir a foto. Tente tirar outra.');
  }
}
