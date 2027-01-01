/**
 * Centralized server-only environment configuration using exact canonical names.
 * Never import this file from `src/` or expose values via `VITE_*`.
 * Never print or log token values.
 */

export type EnvSource = Record<string, string | undefined>;

export type IntegrationName = "publicContent" | "formIntake" | "studentRegistration";

export interface DataSourceIds {
  news: string | null;
  events: string | null;
  courses: string | null;
  instructors: string | null;
  committees: string | null;
  hrPipeline: string | null;
  instructorApplications: string | null;
  students: string | null;
  enrollments: string | null;
}

export interface ServerConfig {
  apiBaseUrl: string | null;
  apiVersion: string | null;
  /** Reserved OAuth client IDs (optional; not required for server-to-server token auth). */
  clientIds: Record<IntegrationName, string | null>;
  tokens: Record<IntegrationName, string | null>;
  dataSources: DataSourceIds;
  turnstileSecretKey: string | null;
}

const COMPACT_UUID_RE = /^[0-9a-f]{32}$/i;
const DASHED_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const API_VERSION_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Accepts `<32-hex>`, `<uuid>`, or `collection://<uuid>`, returning canonical dashed lowercase UUID. */
export function normalizeDataSourceId(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withoutPrefix = trimmed.startsWith("collection://")
    ? trimmed.slice("collection://".length)
    : trimmed;
  if (DASHED_UUID_RE.test(withoutPrefix)) return withoutPrefix.toLowerCase();
  if (COMPACT_UUID_RE.test(withoutPrefix)) {
    const h = withoutPrefix.toLowerCase();
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  return null;
}

function readOptionalUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function readOptionalString(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

function readOptionalVersion(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  return trimmed && API_VERSION_RE.test(trimmed) ? trimmed : null;
}

export const TOKEN_ENV_NAMES: Record<IntegrationName, string> = {
  publicContent: "PUBLIC_CONTENT_API_TOKEN",
  formIntake: "FORM_INTAKE_API_TOKEN",
  studentRegistration: "STUDENT_REGISTRATION_API_TOKEN",
};

export const DATA_SOURCE_ENV_NAMES: Record<keyof DataSourceIds, string> = {
  news: "DS_NEWS",
  events: "DS_EVENTS",
  courses: "DS_COURSES",
  instructors: "DS_INSTRUCTORS",
  committees: "COMMITTEES",
  hrPipeline: "DS_HR_PIPELINE",
  instructorApplications: "DS_INSTRUCTOR_APPLICATIONS",
  students: "DS_STUDENTS",
  enrollments: "DS_ENROLLMENTS",
};

/**
 * Loads strictly the canonical environment variable names with zero aliases.
 * CLIENT_ID values are stored if provided but are never required to initialize clients.
 * `DS_MEMBERS` is intentionally absent — Members is internal to HR.
 */
export function loadServerConfig(env: EnvSource = process.env): ServerConfig {
  return {
    apiBaseUrl: readOptionalUrl(env.API_BASE_URL),
    apiVersion: readOptionalVersion(env.API_VERSION),
    clientIds: {
      publicContent: readOptionalString(env.PUBLIC_CONTENT_CLIENT_ID),
      formIntake: readOptionalString(env.FORM_INTAKE_CLIENT_ID),
      studentRegistration: readOptionalString(env.STUDENT_REGISTRATION_CLIENT_ID),
    },
    tokens: {
      publicContent: readOptionalString(env.PUBLIC_CONTENT_API_TOKEN),
      formIntake: readOptionalString(env.FORM_INTAKE_API_TOKEN),
      studentRegistration: readOptionalString(env.STUDENT_REGISTRATION_API_TOKEN),
    },
    dataSources: {
      news: normalizeDataSourceId(env.DS_NEWS),
      events: normalizeDataSourceId(env.DS_EVENTS),
      courses: normalizeDataSourceId(env.DS_COURSES),
      instructors: normalizeDataSourceId(env.DS_INSTRUCTORS),
      committees: normalizeDataSourceId(env.COMMITTEES),
      hrPipeline: normalizeDataSourceId(env.DS_HR_PIPELINE),
      instructorApplications: normalizeDataSourceId(env.DS_INSTRUCTOR_APPLICATIONS),
      students: normalizeDataSourceId(env.DS_STUDENTS),
      enrollments: normalizeDataSourceId(env.DS_ENROLLMENTS),
    },
    turnstileSecretKey: readOptionalString(env.TURNSTILE_SECRET_KEY),
  };
}

/**
 * Validates required server settings for an integration and returns missing
 * canonical variable names without ever including secret values.
 */
export function getMissingIntegrationConfig(
  config: ServerConfig,
  integration: IntegrationName,
  requiredSources: (keyof DataSourceIds)[],
): string[] {
  const missing: string[] = [];
  if (!config.apiBaseUrl) missing.push("API_BASE_URL");
  if (!config.apiVersion) missing.push("API_VERSION");
  if (!config.tokens[integration]) missing.push(TOKEN_ENV_NAMES[integration]);
  for (const key of requiredSources) {
    if (!config.dataSources[key]) missing.push(DATA_SOURCE_ENV_NAMES[key]);
  }
  return missing;
}
