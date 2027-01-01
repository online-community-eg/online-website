import { siteConfig } from "../config/site";

export interface CourseRegistrationPayload {
  fullName: string;
  email: string;
  phone: string;
  university: string;
  universityOther: string;
  faculty: string;
  facultyOther: string;
  department: string;
  departmentOther: string;
  academicYear: string;
  courseIds: string[];
  dataConsent: true;
  website?: string;
}

export type CourseRegistrationErrorReason =
  | "invalid"
  | "full"
  | "ineligible"
  | "rate_limited"
  | "disabled"
  | "not_configured"
  | "access_denied"
  | "unavailable";

export class CourseRegistrationSubmitError extends Error {
  readonly reason: CourseRegistrationErrorReason;
  readonly serverMessage?: string;

  constructor(reason: CourseRegistrationErrorReason, serverMessage?: string) {
    super(serverMessage ?? reason);
    this.name = "CourseRegistrationSubmitError";
    this.reason = reason;
    this.serverMessage = serverMessage;
  }
}

/** Submits a Course Registration to `POST /api/v1/course-registrations`. */
export async function submitCourseRegistration(
  payload: CourseRegistrationPayload,
): Promise<{ reference: string; courseCount: number }> {
  const base = siteConfig.apiBaseUrl.replace(/\/+$/, "");
  let response: Response;
  try {
    response = await fetch(`${base}/v1/course-registrations`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      credentials: "same-origin",
      body: JSON.stringify(payload),
    });
  } catch {
    throw new CourseRegistrationSubmitError("unavailable");
  }

  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? ((await response.json()) as {
        data?: { reference?: string; courseCount?: number };
        error?: { code?: string; message?: string };
      })
    : undefined;

  if (!response.ok) {
    const code = body?.error?.code;
    const message = body?.error?.message;
    if (response.status === 429 || code === "RATE_LIMITED") {
      throw new CourseRegistrationSubmitError("rate_limited", message);
    }
    if (code === "CAPACITY_FULL") {
      throw new CourseRegistrationSubmitError("full", message);
    }
    if (code === "COURSE_INELIGIBLE") {
      throw new CourseRegistrationSubmitError("ineligible", message);
    }
    if (code === "INTEGRATION_DISABLED") {
      throw new CourseRegistrationSubmitError("disabled", message);
    }
    if (code === "MISSING_CONFIGURATION") {
      throw new CourseRegistrationSubmitError("not_configured", message);
    }
    if (code === "UPSTREAM_ACCESS_DENIED") {
      throw new CourseRegistrationSubmitError("access_denied", message);
    }
    if (
      response.status === 400 ||
      response.status === 413 ||
      response.status === 415 ||
      response.status === 422
    ) {
      throw new CourseRegistrationSubmitError("invalid", message);
    }
    throw new CourseRegistrationSubmitError("unavailable", message);
  }

  const reference = body?.data?.reference;
  if (!reference) throw new CourseRegistrationSubmitError("unavailable");
  return { reference, courseCount: body?.data?.courseCount ?? payload.courseIds.length };
}
