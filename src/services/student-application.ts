import { siteConfig } from "../config/site";

export interface StudentApplicationPayload {
  fullName: string;
  whatsAppNumber: string;
  email: string;
  university: string;
  universityOther: string;
  faculty: string;
  facultyOther: string;
  department: string;
  departmentOther: string;
  academicYear: string;
  firstLearningTrack: string;
  firstLearningTrackOther: string;
  secondLearningTrack: string;
  secondLearningTrackOther: string;
  dataConsent: true;
  website?: string;
}

export type StudentApplicationErrorReason =
  | "invalid"
  | "rate_limited"
  | "not_configured"
  | "access_denied"
  | "unavailable";

export class StudentApplicationSubmitError extends Error {
  readonly reason: StudentApplicationErrorReason;
  readonly serverMessage?: string;

  constructor(reason: StudentApplicationErrorReason, serverMessage?: string) {
    super(serverMessage ?? reason);
    this.name = "StudentApplicationSubmitError";
    this.reason = reason;
    this.serverMessage = serverMessage;
  }
}

/**
 * Submits a Student Application strictly to `POST /api/v1/student-applications`
 * (dedicated `Students` data source, completely separate from Member,
 * Instructor, and Course Registration endpoints).
 */
export async function submitStudentApplication(
  payload: StudentApplicationPayload,
): Promise<{ reference: string }> {
  const base = siteConfig.apiBaseUrl.replace(/\/+$/, "");
  let response: Response;
  try {
    response = await fetch(`${base}/v1/student-applications`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      credentials: "same-origin",
      body: JSON.stringify(payload),
    });
  } catch {
    throw new StudentApplicationSubmitError("unavailable");
  }

  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? ((await response.json()) as {
        data?: { reference?: string };
        error?: { code?: string; message?: string };
      })
    : undefined;

  if (!response.ok) {
    const code = body?.error?.code;
    const message = body?.error?.message;
    if (response.status === 429 || code === "RATE_LIMITED") {
      throw new StudentApplicationSubmitError("rate_limited", message);
    }
    if (code === "MISSING_CONFIGURATION") {
      throw new StudentApplicationSubmitError("not_configured", message);
    }
    if (code === "UPSTREAM_ACCESS_DENIED") {
      throw new StudentApplicationSubmitError("access_denied", message);
    }
    if (response.status === 400 || response.status === 413 || response.status === 415 || response.status === 422) {
      throw new StudentApplicationSubmitError("invalid", message);
    }
    throw new StudentApplicationSubmitError("unavailable", message);
  }

  const reference = body?.data?.reference;
  if (!reference) throw new StudentApplicationSubmitError("unavailable");
  return { reference };
}
