import {
  EMPTY_STUDENT_DRAFT,
  STUDENT_DRAFT_STORAGE_KEY,
  STUDENT_DRAFT_TTL_MS,
  type StudentDraftValues,
} from "../../shared/student-application.ts";

export interface StudentStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface StoredStudentDraft {
  version: 1;
  savedAt: number;
  values: StudentDraftValues;
}

const ALLOWED_KEYS = Object.keys(EMPTY_STUDENT_DRAFT) as (keyof StudentDraftValues)[];

function sanitizeValues(raw: Record<string, unknown>): StudentDraftValues {
  const out = { ...EMPTY_STUDENT_DRAFT } as Record<keyof StudentDraftValues, string>;
  for (const key of ALLOWED_KEYS) {
    const val = raw[key];
    out[key] = typeof val === "string" ? val : "";
  }
  // Never preserve stale conditional Other values or duplicate second track.
  if (out.university !== "Other") out.universityOther = "";
  if (out.faculty !== "Other") out.facultyOther = "";
  if (out.department !== "Other") out.departmentOther = "";
  if (out.firstLearningTrack !== "Other") out.firstLearningTrackOther = "";
  if (out.secondLearningTrack && out.secondLearningTrack === out.firstLearningTrack) {
    out.secondLearningTrack = "";
    out.secondLearningTrackOther = "";
  }
  if (out.secondLearningTrack !== "Other") out.secondLearningTrackOther = "";
  return out;
}

function getDefaultStorage(): StudentStorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadStudentDraft(options?: {
  storage?: StudentStorageLike | null;
  now?: number;
}): { values: StudentDraftValues; savedAt: number } | null {
  const storage = options && "storage" in options ? options.storage : getDefaultStorage();
  if (!storage) return null;
  const now = options?.now ?? Date.now();
  try {
    const raw = storage.getItem(STUDENT_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredStudentDraft>;
    if (
      parsed.version !== 1 ||
      typeof parsed.savedAt !== "number" ||
      !Number.isFinite(parsed.savedAt) ||
      !parsed.values ||
      typeof parsed.values !== "object"
    ) {
      storage.removeItem(STUDENT_DRAFT_STORAGE_KEY);
      return null;
    }
    if (now - parsed.savedAt > STUDENT_DRAFT_TTL_MS || parsed.savedAt > now + 60_000) {
      storage.removeItem(STUDENT_DRAFT_STORAGE_KEY);
      return null;
    }
    return {
      values: sanitizeValues(parsed.values as unknown as Record<string, unknown>),
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function saveStudentDraft(
  values: StudentDraftValues,
  options?: { storage?: StudentStorageLike | null; now?: number },
): number | null {
  const storage = options && "storage" in options ? options.storage : getDefaultStorage();
  if (!storage) return null;
  const savedAt = options?.now ?? Date.now();
  try {
    const sanitized = sanitizeValues(values as unknown as Record<string, unknown>);
    const envelope: StoredStudentDraft = { version: 1, savedAt, values: sanitized };
    storage.setItem(STUDENT_DRAFT_STORAGE_KEY, JSON.stringify(envelope));
    return savedAt;
  } catch {
    return null;
  }
}

export function clearStudentDraft(options?: { storage?: StudentStorageLike | null }): void {
  const storage = options && "storage" in options ? options.storage : getDefaultStorage();
  if (!storage) return;
  try {
    storage.removeItem(STUDENT_DRAFT_STORAGE_KEY);
  } catch {
    /* ignore unavailable storage */
  }
}
