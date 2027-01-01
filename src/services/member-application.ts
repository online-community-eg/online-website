import { siteConfig } from "../config/site";

export interface MemberApplicationPayload {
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
  cv: File;
  dataConsent: true;
  website?: string;
}

export type MemberApplicationErrorReason =
  | "invalid"
  | "rate_limited"
  | "duplicate"
  | "access_denied"
  | "unavailable";

export class MemberApplicationSubmitError extends Error {
  readonly reason: MemberApplicationErrorReason;
  readonly serverMessage?: string;

  constructor(reason: MemberApplicationErrorReason, serverMessage?: string) {
    super(serverMessage ?? reason);
    this.name = "MemberApplicationSubmitError";
    this.reason = reason;
    this.serverMessage = serverMessage;
  }
}

/** Submits a Member Application to `POST /api/v1/applications`. */
export async function submitMemberApplication(
  payload: MemberApplicationPayload,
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
    response = await fetch(`${base}/v1/applications`, {
      method: "POST",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      body: form,
    });
  } catch {
    throw new MemberApplicationSubmitError("unavailable");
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
      throw new MemberApplicationSubmitError("rate_limited", message);
    }
    if (response.status === 409 || code === "DUPLICATE_SUBMISSION") {
      throw new MemberApplicationSubmitError("duplicate", message);
    }
    if (code === "UPSTREAM_ACCESS_DENIED") {
      throw new MemberApplicationSubmitError("access_denied", message);
    }
    if (
      response.status === 400 ||
      response.status === 413 ||
      response.status === 415 ||
      response.status === 422
    ) {
      throw new MemberApplicationSubmitError("invalid", message);
    }
    throw new MemberApplicationSubmitError("unavailable", message);
  }

  const reference = body?.data?.reference;
  if (!reference) throw new MemberApplicationSubmitError("unavailable");
  return { reference };
}
