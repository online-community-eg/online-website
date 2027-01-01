export type CommitteeLang = "ar" | "en";
export type CommitteeAudience = "public" | "student" | "instructor";

export type LocalizedText = {
  en: string;
  ar: string;
};

export type CommitteeOperationalStatus = "active" | "inactive" | "unknown";
export type CommitteeRecruitmentStatus = "open" | "closed" | "unknown";

/**
 * Normalized, public-safe committee record produced server-side before
 * audience filtering and localization. Contains no private HR, owner,
 * member, or raw Notion fields.
 */
export interface CommitteeRecord {
  id: string;
  name: LocalizedText;
  shortDescription: LocalizedText;
  fullDescription: LocalizedText;
  responsibilities: LocalizedText[];
  requiredSkills: LocalizedText[];
  activities: LocalizedText[];
  operationalStatus: CommitteeOperationalStatus;
  studentRecruitmentStatus: CommitteeRecruitmentStatus;
  publicListing: boolean;
  instructorFormListing: boolean;
  sortOrder: number;
}

/** Localized committee track returned by GET /api/v1/committees. */
export interface CommitteeTrack {
  id: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  responsibilities: string[];
  requiredSkills: string[];
  activities: string[];
  operationalStatus: CommitteeOperationalStatus;
  studentRecruitmentStatus: CommitteeRecruitmentStatus;
  sortOrder: number;
}

export interface CommitteesApiResponse {
  lang: CommitteeLang;
  audience: CommitteeAudience;
  committees: CommitteeTrack[];
  meta: {
    count: number;
    generatedAt: string;
  };
}

export type CommitteesApiErrorCode =
  | "INVALID_METHOD"
  | "INVALID_QUERY"
  | "MISSING_CONFIGURATION"
  | "NOTION_PERMISSION_DENIED"
  | "NOTION_UNAVAILABLE"
  | "SCHEMA_MISMATCH";

export interface CommitteesApiErrorResponse {
  error: {
    code: CommitteesApiErrorCode;
    message: string;
  };
}

export interface ParsedCommitteesQuery {
  lang: CommitteeLang;
  audience: CommitteeAudience;
}

export type QueryParseResult =
  | { ok: true; value: ParsedCommitteesQuery }
  | { ok: false; message: string };

export type TrackValidationResult =
  | { ok: true; validIds: string[] }
  | { ok: false; reason: "empty" | "duplicate" | "ineligible"; invalidIds: string[] };

export const COMMITTEE_LANGS: readonly CommitteeLang[] = ["en", "ar"];
export const COMMITTEE_AUDIENCES: readonly CommitteeAudience[] = [
  "public",
  "student",
  "instructor",
];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Extracts and validates a Notion data source UUID from `collection://<uuid>` or `<uuid>`. */
export function extractDataSourceId(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const candidate = trimmed.startsWith("collection://")
    ? trimmed.slice("collection://".length)
    : trimmed;
  return UUID_PATTERN.test(candidate) ? candidate.toLowerCase() : null;
}

export function parseCommitteesQuery(params: URLSearchParams): QueryParseResult {
  const langs = params.getAll("lang");
  const audiences = params.getAll("audience");

  if (langs.length > 1) {
    return { ok: false, message: "Query parameter 'lang' must only be provided once." };
  }
  if (audiences.length > 1) {
    return { ok: false, message: "Query parameter 'audience' must only be provided once." };
  }

  const rawLang = langs.length === 1 ? langs[0].trim() : "en";
  const rawAudience = audiences.length === 1 ? audiences[0].trim() : "public";

  if (!COMMITTEE_LANGS.includes(rawLang as CommitteeLang)) {
    return {
      ok: false,
      message: "Query parameter 'lang' must be 'ar' or 'en'.",
    };
  }
  if (!COMMITTEE_AUDIENCES.includes(rawAudience as CommitteeAudience)) {
    return {
      ok: false,
      message: "Query parameter 'audience' must be 'public', 'student', or 'instructor'.",
    };
  }

  return {
    ok: true,
    value: {
      lang: rawLang as CommitteeLang,
      audience: rawAudience as CommitteeAudience,
    },
  };
}

/**
 * Authoritative audience visibility rules:
 * - public: active AND publicly listed
 * - student: active, publicly listed, open for recruitment, and not Media, PR, or HR
 * - instructor: ALL committees/tracks, including Active and Inactive
 */
const STUDENT_EXCLUDED_COMMITTEE_NAMES = new Set([
  "media",
  "media committee",
  "pr",
  "pr committee",
  "public relations",
  "public relations pr",
  "public relations committee",
  "public relations committee pr",
  "human resources",
  "human resources hr",
  "human resources committee",
  "human resources committee hr",
  "hr",
  "hr committee",
  "الإعلام",
  "لجنة الإعلام",
  "العلاقات العامة",
  "لجنة العلاقات العامة",
  "الموارد البشرية",
  "لجنة الموارد البشرية",
]);

function isExcludedFromStudentTracks(name: string): boolean {
  const normalized = name
    .trim()
    .toLocaleLowerCase()
    .replace(/[().]/g, "")
    .replace(/\s+/g, " ");
  return STUDENT_EXCLUDED_COMMITTEE_NAMES.has(normalized);
}

export function isTrackVisibleToAudience(
  record: CommitteeRecord,
  audience: CommitteeAudience,
): boolean {
  switch (audience) {
    case "public":
      return record.operationalStatus === "active" && record.publicListing === true;
    case "student":
      return (
        record.operationalStatus === "active" &&
        record.publicListing === true &&
        record.studentRecruitmentStatus === "open" &&
        !isExcludedFromStudentTracks(record.name.en) &&
        !isExcludedFromStudentTracks(record.name.ar)
      );
    case "instructor":
      return true;
  }
}

/**
 * Defense-in-depth check applied on localized tracks received from the API.
 * Visibility flags were already enforced server-side.
 */
export function isTrackEligibleForAudience(
  track: CommitteeTrack,
  audience: CommitteeAudience,
): boolean {
  switch (audience) {
    case "public":
      return track.operationalStatus === "active";
    case "student":
      return (
        track.operationalStatus === "active" &&
        track.studentRecruitmentStatus === "open" &&
        !isExcludedFromStudentTracks(track.name)
      );
    case "instructor":
      return true;
  }
}

export function filterCommitteesByAudience(
  records: CommitteeRecord[],
  audience: CommitteeAudience,
): CommitteeRecord[] {
  return records.filter((record) => isTrackVisibleToAudience(record, audience));
}

export function filterCommitteeTracksByAudience(
  tracks: CommitteeTrack[],
  audience: CommitteeAudience,
): CommitteeTrack[] {
  return tracks.filter((track) => isTrackEligibleForAudience(track, audience));
}

function pickLocalized(value: LocalizedText, lang: CommitteeLang): string {
  const preferred = value[lang].trim();
  if (preferred) return preferred;
  const fallback = lang === "ar" ? value.en : value.ar;
  return fallback.trim();
}

export function localizeCommitteeRecord(
  record: CommitteeRecord,
  lang: CommitteeLang,
): CommitteeTrack {
  return {
    id: record.id,
    name: pickLocalized(record.name, lang),
    shortDescription: pickLocalized(record.shortDescription, lang),
    fullDescription: pickLocalized(record.fullDescription, lang),
    responsibilities: record.responsibilities
      .map((item) => pickLocalized(item, lang))
      .filter(Boolean),
    requiredSkills: record.requiredSkills.map((item) => pickLocalized(item, lang)).filter(Boolean),
    activities: record.activities.map((item) => pickLocalized(item, lang)).filter(Boolean),
    operationalStatus: record.operationalStatus,
    studentRecruitmentStatus: record.studentRecruitmentStatus,
    sortOrder: record.sortOrder,
  };
}

export function getCommitteesForAudience(
  records: CommitteeRecord[],
  lang: CommitteeLang,
  audience: CommitteeAudience,
): CommitteeTrack[] {
  const locale = lang === "ar" ? "ar" : "en";
  return filterCommitteesByAudience(records, audience)
    .map((record) => localizeCommitteeRecord(record, locale))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, locale));
}

/**
 * Re-validates user-selected track IDs against the authoritative records
 * for the requested application audience. Rejects empty, duplicate,
 * inactive, unlisted, or closed tracks (depending on audience).
 */
export function validateSelectedTracks(
  records: CommitteeRecord[],
  selectedIds: string[],
  audience: "student" | "instructor",
): TrackValidationResult {
  const cleaned = selectedIds.map((id) => id.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    return { ok: false, reason: "empty", invalidIds: [] };
  }

  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const id of cleaned) {
    if (seen.has(id)) duplicates.push(id);
    seen.add(id);
  }
  if (duplicates.length > 0) {
    return { ok: false, reason: "duplicate", invalidIds: duplicates };
  }

  const eligible = new Set(filterCommitteesByAudience(records, audience).map((r) => r.id));
  const invalidIds = cleaned.filter((id) => !eligible.has(id));
  if (invalidIds.length > 0) {
    return { ok: false, reason: "ineligible", invalidIds };
  }

  return { ok: true, validIds: cleaned };
}
