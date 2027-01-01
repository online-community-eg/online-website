import {
  COURSE_REG_DRAFT_STORAGE_KEY,
  COURSE_REG_DRAFT_TTL_MS,
  COURSE_REG_MAX_COURSES,
  EMPTY_COURSE_REG_DRAFT,
  type CourseRegistrationDraftValues,
} from "../../shared/course-registration.ts";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface StoredDraftEnvelope {
  version: 1;
  savedAt: number;
  values: CourseRegistrationDraftValues;
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function sanitize(raw: Record<string, unknown>): CourseRegistrationDraftValues {
  const courseIds = Array.isArray(raw.courseIds)
    ? Array.from(
        new Set(
          raw.courseIds.filter((v): v is string => typeof v === "string" && v.trim().length > 0),
        ),
      ).slice(0, COURSE_REG_MAX_COURSES)
    : [];
  const out: CourseRegistrationDraftValues = {
    fullName: typeof raw.fullName === "string" ? raw.fullName : "",
    email: typeof raw.email === "string" ? raw.email : "",
    phone: typeof raw.phone === "string" ? raw.phone : "",
    university: typeof raw.university === "string" ? raw.university : "",
    universityOther: typeof raw.universityOther === "string" ? raw.universityOther : "",
    faculty: typeof raw.faculty === "string" ? raw.faculty : "",
    facultyOther: typeof raw.facultyOther === "string" ? raw.facultyOther : "",
    department: typeof raw.department === "string" ? raw.department : "",
    departmentOther: typeof raw.departmentOther === "string" ? raw.departmentOther : "",
    academicYear: typeof raw.academicYear === "string" ? raw.academicYear : "",
    courseIds,
  };
  if (out.university !== "Other") out.universityOther = "";
  if (out.faculty !== "Other") out.facultyOther = "";
  if (out.department !== "Other") out.departmentOther = "";
  return out;
}

export function loadCourseRegDraft(options?: {
  storage?: StorageLike | null;
  now?: number;
}): { values: CourseRegistrationDraftValues; savedAt: number } | null {
  const storage = options && "storage" in options ? options.storage : defaultStorage();
  if (!storage) return null;
  const now = options?.now ?? Date.now();
  try {
    const raw = storage.getItem(COURSE_REG_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDraftEnvelope>;
    if (
      parsed.version !== 1 ||
      typeof parsed.savedAt !== "number" ||
      !Number.isFinite(parsed.savedAt) ||
      !parsed.values ||
      typeof parsed.values !== "object"
    ) {
      storage.removeItem(COURSE_REG_DRAFT_STORAGE_KEY);
      return null;
    }
    if (now - parsed.savedAt > COURSE_REG_DRAFT_TTL_MS || parsed.savedAt > now + 60_000) {
      storage.removeItem(COURSE_REG_DRAFT_STORAGE_KEY);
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

export function saveCourseRegDraft(
  values: CourseRegistrationDraftValues,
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
    storage.setItem(COURSE_REG_DRAFT_STORAGE_KEY, JSON.stringify(envelope));
    return savedAt;
  } catch {
    return null;
  }
}

export function clearCourseRegDraft(options?: { storage?: StorageLike | null }): void {
  const storage = options && "storage" in options ? options.storage : defaultStorage();
  if (!storage) return;
  try {
    storage.removeItem(COURSE_REG_DRAFT_STORAGE_KEY);
  } catch {
    /* ignore unavailable storage */
  }
}

export { EMPTY_COURSE_REG_DRAFT };
