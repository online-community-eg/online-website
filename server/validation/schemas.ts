import { AppError } from "../security/errors.ts";

export type Locale = "ar" | "en";
export type EventScope = "upcoming" | "past";
export type Audience = "public" | "student" | "instructor";

const LOCALES: readonly Locale[] = ["en", "ar"];
const SCOPES: readonly EventScope[] = ["upcoming", "past"];
const AUDIENCES: readonly Audience[] = ["public", "student", "instructor"];

export function parseLocaleParam(params: URLSearchParams, fallback: Locale = "en"): Locale {
  const all = params.getAll("lang");
  if (all.length === 0) return fallback;
  if (all.length > 1) {
    throw new AppError("INVALID_QUERY", 400, "Query parameter 'lang' must only be provided once.");
  }
  const value = all[0].trim();
  if (!LOCALES.includes(value as Locale)) {
    throw new AppError("INVALID_QUERY", 400, "Query parameter 'lang' must be 'ar' or 'en'.");
  }
  return value as Locale;
}

export function parseScopeParam(
  params: URLSearchParams,
  fallback: EventScope = "upcoming",
): EventScope {
  const all = params.getAll("scope");
  if (all.length === 0) return fallback;
  if (all.length > 1) {
    throw new AppError("INVALID_QUERY", 400, "Query parameter 'scope' must only be provided once.");
  }
  const value = all[0].trim();
  if (!SCOPES.includes(value as EventScope)) {
    throw new AppError(
      "INVALID_QUERY",
      400,
      "Query parameter 'scope' must be 'upcoming' or 'past'.",
    );
  }
  return value as EventScope;
}

export function parseAudienceParam(
  params: URLSearchParams,
  fallback: Audience = "public",
): Audience {
  const all = params.getAll("audience");
  if (all.length === 0) return fallback;
  if (all.length > 1) {
    throw new AppError(
      "INVALID_QUERY",
      400,
      "Query parameter 'audience' must only be provided once.",
    );
  }
  const value = all[0].trim();
  if (!AUDIENCES.includes(value as Audience)) {
    throw new AppError(
      "INVALID_QUERY",
      400,
      "Query parameter 'audience' must be 'public', 'student', or 'instructor'.",
    );
  }
  return value as Audience;
}

export function parsePositiveIntParam(
  params: URLSearchParams,
  name: string,
  fallback: number,
  max: number,
): number {
  const all = params.getAll(name);
  if (all.length === 0) return fallback;
  if (all.length > 1) {
    throw new AppError(
      "INVALID_QUERY",
      400,
      `Query parameter '${name}' must only be provided once.`,
    );
  }
  const raw = all[0].trim();
  if (!/^\d+$/.test(raw)) {
    throw new AppError(
      "INVALID_QUERY",
      400,
      `Query parameter '${name}' must be a positive integer.`,
    );
  }
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num < 1 || num > max) {
    throw new AppError(
      "INVALID_QUERY",
      400,
      `Query parameter '${name}' must be between 1 and ${max}.`,
    );
  }
  return num;
}

export function isValidSlugOrId(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 160 && /^[a-zA-Z0-9_-]+$/.test(trimmed);
}

export function isSafeHttpsUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

const ARABIC_DIGITS = /[٠-٩]/g;

export function normalizeDigits(value: string): string {
  return value.replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  return /^\+?\d{8,15}$/.test(normalizeDigits(value).replace(/[\s()-]/g, ""));
}

export function countNameTokens(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}
