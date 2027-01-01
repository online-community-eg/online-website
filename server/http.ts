import { AppError, safeLogError, toPublicErrorEnvelope } from "./security/errors.ts";
import {
  extractClientIp,
  publicApiRateLimiter,
  submissionRateLimiter,
} from "./security/rate-limit.ts";
import { MAX_MULTIPART_BODY_BYTES, type ParsedCvFile } from "./validation/pdf.ts";

export interface HttpRequestLike {
  method?: string;
  url?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  on?: (event: string, listener: (chunk?: unknown) => void) => void;
}

export interface HttpResponseLike {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

export function setSecurityHeaders(res: HttpResponseLike): void {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
}

export function sendJson(
  res: HttpResponseLike,
  status: number,
  body: unknown,
  cacheControl = "no-store",
): void {
  setSecurityHeaders(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cacheControl);
  res.end(JSON.stringify(body));
}

export function sendRedirect(
  res: HttpResponseLike,
  location: string,
  cacheControl = "private, max-age=120",
): void {
  setSecurityHeaders(res);
  res.statusCode = 302;
  res.setHeader("Location", location);
  res.setHeader("Cache-Control", cacheControl);
  res.end("");
}

export function sendError(scope: string, res: HttpResponseLike, err: unknown): void {
  safeLogError(scope, err);
  const { status, body } = toPublicErrorEnvelope(err);
  if (err instanceof AppError && err.code === "RATE_LIMITED" && err.logContext?.retryAfterSec) {
    res.setHeader("Retry-After", String(err.logContext.retryAfterSec));
  }
  sendJson(res, status, body, "no-store");
}

export function assertMethod(
  req: HttpRequestLike,
  res: HttpResponseLike,
  allowed: "GET" | "POST",
): boolean {
  if (req.method === allowed) return true;
  res.setHeader("Allow", allowed);
  sendJson(
    res,
    405,
    { error: { code: "INVALID_METHOD", message: `Only ${allowed} requests are supported.` } },
    "no-store",
  );
  return false;
}

export function getSearchParams(req: HttpRequestLike): URLSearchParams {
  const url = new URL(req.url ?? "/", "http://localhost");
  return url.searchParams;
}

export function enforcePublicRateLimit(req: HttpRequestLike): void {
  publicApiRateLimiter.assertAllowed(extractClientIp(req.headers ?? {}));
}

export function enforceSubmissionRateLimit(req: HttpRequestLike): void {
  submissionRateLimiter.assertAllowed(extractClientIp(req.headers ?? {}));
}

async function readRawBody(req: HttpRequestLike, maxBytes: number): Promise<Uint8Array> {
  if (typeof req.body === "string") return new TextEncoder().encode(req.body);
  if (req.body instanceof Uint8Array) return req.body;
  if (!req.on) return new Uint8Array();

  return new Promise<Uint8Array>((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    req.on!("data", (chunk: unknown) => {
      const buf =
        typeof chunk === "string"
          ? new TextEncoder().encode(chunk)
          : chunk instanceof Uint8Array
            ? chunk
            : new Uint8Array();
      total += buf.byteLength;
      if (total > maxBytes) {
        reject(
          new AppError("INVALID_PAYLOAD", 413, "Request payload exceeds the maximum allowed size."),
        );
        return;
      }
      chunks.push(buf);
    });
    req.on!("end", () => {
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const part of chunks) {
        merged.set(part, offset);
        offset += part.byteLength;
      }
      resolve(merged);
    });
    req.on!("error", () =>
      reject(new AppError("INVALID_PAYLOAD", 400, "Could not read request body.")),
    );
  });
}

function getHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string,
): string {
  if (!headers) return "";
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
  }
  return "";
}

export async function parseJsonBody(req: HttpRequestLike): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === "object" && !(req.body instanceof Uint8Array)) {
    return req.body as Record<string, unknown>;
  }
  const bytes = await readRawBody(req, 512 * 1024);
  if (bytes.byteLength === 0) {
    throw new AppError("INVALID_PAYLOAD", 400, "Request body is required.");
  }
  try {
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8").decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("not object");
    }
    return parsed as Record<string, unknown>;
  } catch {
    throw new AppError("INVALID_PAYLOAD", 400, "Request body must be valid JSON.");
  }
}

export async function parseMultipartBody(
  req: HttpRequestLike,
): Promise<{ fields: Record<string, unknown>; cv: ParsedCvFile | null }> {
  const contentType = getHeader(req.headers, "content-type");
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    throw new AppError("INVALID_PAYLOAD", 415, "Expected multipart/form-data request body.");
  }
  const bytes = await readRawBody(req, MAX_MULTIPART_BODY_BYTES);
  const request = new Request("http://localhost/upload", {
    method: "POST",
    headers: { "content-type": contentType },
    body: new Uint8Array(bytes),
  });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new AppError("INVALID_PAYLOAD", 400, "Could not parse multipart form submission.");
  }

  const fields: Record<string, unknown> = {};
  let cv: ParsedCvFile | null = null;

  for (const [key, value] of form.entries()) {
    if (typeof value === "string") {
      fields[key] = value;
    } else if (key === "cv") {
      const arrayBuf = await value.arrayBuffer();
      cv = {
        filename: value.name || "cv.pdf",
        mimeType: value.type || "",
        size: value.size,
        bytes: new Uint8Array(arrayBuf),
      };
    }
  }

  return { fields, cv };
}
