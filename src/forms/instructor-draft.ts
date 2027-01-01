import {
  EMPTY_INSTRUCTOR_DRAFT,
  INSTRUCTOR_DRAFT_STORAGE_KEY,
  INSTRUCTOR_DRAFT_TTL_MS,
  type InstructorDraftValues,
} from "../../shared/instructor-application.ts";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface StoredDraftEnvelope {
  version: 1;
  savedAt: number;
  values: InstructorDraftValues;
}

const ALLOWED_KEYS = Object.keys(EMPTY_INSTRUCTOR_DRAFT) as (keyof InstructorDraftValues)[];

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function sanitize(raw: Record<string, unknown>): InstructorDraftValues {
  const out = { ...EMPTY_INSTRUCTOR_DRAFT };
  for (const key of ALLOWED_KEYS) {
    out[key] = typeof raw[key] === "string" ? (raw[key] as string) : "";
  }
  if (out.faculty !== "Other") out.facultyOther = "";
  if (out.university !== "Other") out.universityOther = "";
  if (out.department !== "Other") out.departmentOther = "";
  if (out.primaryTrack !== "Other") out.primaryTrackOther = "";
  if (out.previousTeaching !== "Yes") out.teachingDetails = "";
  return out;
}

export function loadInstructorDraft(options?: {
  storage?: StorageLike | null;
  now?: number;
}): { values: InstructorDraftValues; savedAt: number } | null {
  const storage = options && "storage" in options ? options.storage : defaultStorage();
  if (!storage) return null;
  const now = options?.now ?? Date.now();
  try {
    const raw = storage.getItem(INSTRUCTOR_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDraftEnvelope>;
    if (
      parsed.version !== 1 ||
      typeof parsed.savedAt !== "number" ||
      !Number.isFinite(parsed.savedAt) ||
      !parsed.values ||
      typeof parsed.values !== "object"
    ) {
      storage.removeItem(INSTRUCTOR_DRAFT_STORAGE_KEY);
      return null;
    }
    if (now - parsed.savedAt > INSTRUCTOR_DRAFT_TTL_MS || parsed.savedAt > now + 60_000) {
      storage.removeItem(INSTRUCTOR_DRAFT_STORAGE_KEY);
      return null;
    }
    return {
      values: sanitize(parsed.values as unknown as Record<string, unknown>),
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function saveInstructorDraft(
  values: InstructorDraftValues,
  options?: { storage?: StorageLike | null; now?: number },
): number | null {
  const storage = options && "storage" in options ? options.storage : defaultStorage();
  if (!storage) return null;
  const savedAt = options?.now ?? Date.now();
  try {
    const envelope: StoredDraftEnvelope = {
      version: 1,
      savedAt,
      values: sanitize(values as unknown as Record<string, unknown>),
    };
    storage.setItem(INSTRUCTOR_DRAFT_STORAGE_KEY, JSON.stringify(envelope));
    return savedAt;
  } catch {
    return null;
  }
}

export function clearInstructorDraft(options?: { storage?: StorageLike | null }): void {
  const storage = options && "storage" in options ? options.storage : defaultStorage();
  if (!storage) return;
  try {
    storage.removeItem(INSTRUCTOR_DRAFT_STORAGE_KEY);
  } catch {
    /* ignore unavailable storage */
  }
}
