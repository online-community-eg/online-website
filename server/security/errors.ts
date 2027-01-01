export type PublicErrorCode =
  | "INVALID_METHOD"
  | "INVALID_QUERY"
  | "INVALID_PAYLOAD"
  | "INVALID_FILE"
  | "MISSING_CONSENT"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "SPAM_CHECK_FAILED"
  | "DUPLICATE_SUBMISSION"
  | "CAPACITY_FULL"
  | "TRACK_INELIGIBLE"
  | "COURSE_INELIGIBLE"
  | "MISSING_CONFIGURATION"
  | "INTEGRATION_DISABLED"
  | "UPSTREAM_ACCESS_DENIED"
  | "UPSTREAM_UNAVAILABLE"
  | "SCHEMA_MISMATCH"
  | "INTERNAL_ERROR";

export interface ApiErrorEnvelope {
  error: {
    code: PublicErrorCode;
    message: string;
  };
}

export class AppError extends Error {
  readonly code: PublicErrorCode;
  readonly httpStatus: number;
  readonly logContext?: Record<string, string | number | boolean | undefined>;

  constructor(
    code: PublicErrorCode,
    httpStatus: number,
    publicMessage: string,
    logContext?: Record<string, string | number | boolean | undefined>,
  ) {
    super(publicMessage);
    this.name = "AppError";
    this.code = code;
    this.httpStatus = httpStatus;
    this.logContext = logContext;
  }
}

export function toPublicErrorEnvelope(err: unknown): {
  status: number;
  body: ApiErrorEnvelope;
} {
  if (err instanceof AppError) {
    return {
      status: err.httpStatus,
      body: { error: { code: err.code, message: err.message } },
    };
  }
  return {
    status: 500,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred. Please try again later.",
      },
    },
  };
}

const REDACTED_KEYS = /token|secret|authorization|cookie|email|phone|password|cv|file|name/i;

/** Structured server logger that strips PII and credentials before writing. */
export function safeLogError(
  scope: string,
  err: unknown,
  extra?: Record<string, string | number | boolean | undefined>,
): void {
  const safeExtra: Record<string, string | number | boolean | undefined> = {};
  for (const [k, v] of Object.entries(extra ?? {})) {
    if (!REDACTED_KEYS.test(k)) safeExtra[k] = v;
  }
  if (err instanceof AppError) {
    const safeCtx: Record<string, string | number | boolean | undefined> = {};
    for (const [k, v] of Object.entries(err.logContext ?? {})) {
      if (!REDACTED_KEYS.test(k)) safeCtx[k] = v;
    }
    console.error(
      JSON.stringify({
        level: "error",
        scope,
        code: err.code,
        status: err.httpStatus,
        ...safeCtx,
        ...safeExtra,
      }),
    );
    return;
  }
  console.error(
    JSON.stringify({
      level: "error",
      scope,
      code: "INTERNAL_ERROR",
      errorName: err instanceof Error ? err.name : typeof err,
      ...safeExtra,
    }),
  );
}
