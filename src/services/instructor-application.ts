import { siteConfig } from "../config/site";

export interface InstructorApplicationPayload {
  firstName?: string;
  lastName: string;
  whatsappNumber: string;
  email: string;
  faculty: string;
  facultyOther?: string;
  university: string;
  universityOther?: string;
  academicStatus: string;
  department: string;
  departmentOther?: string;
  linkedinProfile: string;
  github?: string;
  portfolio?: string;
  primaryTrack: string;
  primaryTrackOther?: string;
  coreTechStack: string;
  topProjects?: string;
  additionalComments?: string;
  previousTeaching: string;
  teachingDetails?: string;
  deliveryMode: string;
  weeklyCommitment: string;
  cv: File;
  dataConsent: true;
  website?: string;
}

export type InstructorApplicationErrorReason =
  | "invalid"
  | "rate_limited"
  | "duplicate"
  | "access_denied"
  | "unavailable";

export class InstructorApplicationSubmitError extends Error {
  readonly reason: InstructorApplicationErrorReason;
  readonly serverMessage?: string;

  constructor(reason: InstructorApplicationErrorReason, serverMessage?: string) {
    super(serverMessage ?? reason);
    this.name = "InstructorApplicationSubmitError";
    this.reason = reason;
    this.serverMessage = serverMessage;
  }
}

/** Submits an Instructor Application to `POST /api/v1/instructor-applications`. */
export async function submitInstructorApplication(
  payload: InstructorApplicationPayload,
): Promise<{ reference: string }> {
  const form = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    if (value instanceof File) form.append("cv", value);
    else form.append(key, String(value));
  }

  const base = siteConfig.apiBaseUrl.replace(/\/+$/, "");
  let response: Response;
  try {
    response = await fetch(`${base}/v1/instructor-applications`, {
      method: "POST",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      body: form,
    });
  } catch {
    throw new InstructorApplicationSubmitError("unavailable");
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
      throw new InstructorApplicationSubmitError("rate_limited", message);
    }
    if (response.status === 409 || code === "DUPLICATE_SUBMISSION") {
      throw new InstructorApplicationSubmitError("duplicate", message);
    }
    if (code === "UPSTREAM_ACCESS_DENIED") {
      throw new InstructorApplicationSubmitError("access_denied", message);
    }
    if (response.status === 400 || response.status === 413 || response.status === 415 || response.status === 422) {
      throw new InstructorApplicationSubmitError("invalid", message);
    }
    throw new InstructorApplicationSubmitError("unavailable", message);
  }

  const reference = body?.data?.reference;
  if (!reference) throw new InstructorApplicationSubmitError("unavailable");
  return { reference };
}
