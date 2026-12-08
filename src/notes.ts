import type { Note } from './types';

const isNote = (note: unknown): note is Note =>
  !!note && typeof note === 'object' && ['id', 'title', 'content', 'createdAt', 'updatedAt']
    .every(key => typeof (note as Record<string, unknown>)[key] === 'string');

export function loadPreviousNotes(): Note[] {
  const raw = localStorage.getItem('azyrus-notes-v1');
  const notes: unknown = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(notes) || !notes.every(isNote)) throw new Error('Não foi possível ler as notas existentes.');
  return notes;
}

const draftPrefix = 'azyrus-note-draft:';
type Draft = { note: Note; previousVersions: (string | null)[] };

function readDraft(key: string): Draft | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const draft = JSON.parse(raw);
  if (!isNote(draft?.note) || !Array.isArray(draft.previousVersions) ||
    !draft.previousVersions.every((version: unknown) => version === null || typeof version === 'string')) return null;
  return draft;
}

// Keep pending edits available if iOS closes the app before IndexedDB commits.
export function rememberNoteDraft(previous: Note, note: Note) {
  const key = draftPrefix + note.id;
  try {
    const pending = readDraft(key);
    const previousVersions = pending?.note.updatedAt === previous.updatedAt
      ? pending.previousVersions
      : [];
    localStorage.setItem(key, JSON.stringify({
      note,
      previousVersions: [...previousVersions, previous.id ? previous.updatedAt : null],
    }));
  } catch {
    // IndexedDB still saves the edit when localStorage is unavailable.
  }
}

export function forgetNoteDraft(id: string, saved?: Note) {
  try {
    const key = draftPrefix + id;
    if (!saved || JSON.stringify(readDraft(key)?.note) === JSON.stringify(saved)) {
      localStorage.removeItem(key);
    }
  } catch {
    // A matching draft can be cleaned up after the next successful load.
  }
}

export function recoverNoteDrafts(notes: Note[]): Note[] {
  const recovered = new Map(notes.map(note => [note.id, note]));
  let changed = false;
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(draftPrefix)) continue;
      try {
        const draft = readDraft(key);
        if (!draft || key !== draftPrefix + draft.note.id) continue;
        const stored = recovered.get(draft.note.id);
        if (draft.previousVersions.includes(stored?.updatedAt ?? null)) {
          recovered.set(draft.note.id, draft.note);
          changed = true;
        }
      } catch {
        // A damaged draft should never block access to other notes.
      }
    }
  } catch {
    // IndexedDB remains the primary store.
  }
  return changed ? [...recovered.values()] : notes;
}
