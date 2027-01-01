import { CACHE_HEADERS } from "../../cache/public-cache.ts";
import {
  assertMethod,
  enforceSubmissionRateLimit,
  parseJsonBody,
  sendError,
  sendJson,
  type HttpRequestLike,
  type HttpResponseLike,
} from "../../http.ts";
import { getDefaultRuntime } from "../../runtime.ts";
import type { PublicCourseItem } from "../../notion/types.ts";
import { verifyAntiSpam } from "../../security/anti-spam.ts";
import { AppError } from "../../security/errors.ts";
import { extractClientIp } from "../../security/rate-limit.ts";
import { validateStudentApplicationPayload } from "../../validation/student-application.ts";

export interface StudentApplicationHandlerDeps {
  turnstileSecretKey?: string | null;
  listOpenCourses: () => Promise<PublicCourseItem[]>;
  submitStudentApplication: (
    input: ReturnType<typeof validateStudentApplicationPayload>,
  ) => Promise<{ reference: string; outcome: "created" | "updated" }>;
}

function getDefaultDeps(): StudentApplicationHandlerDeps {
  const runtime = getDefaultRuntime();
  return {
    turnstileSecretKey: runtime.config.turnstileSecretKey,
    listOpenCourses: () => runtime.cms.listOpenCourses(),
    submitStudentApplication: runtime.studentApplications.submitStudentApplication,
  };
}

function resolveCourseTitle(
  raw: unknown,
  courses: PublicCourseItem[],
  field: string,
  optional = false,
): string {
  if (typeof raw !== "string") {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid or missing field '${field}'.`);
  }
  const id = raw.trim();
  if (!id && optional) return "";
  const course = courses.find((candidate) => candidate.id === id);
  if (!course) {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid option for field '${field}'.`);
  }
  return course.title;
}

function getContentType(headers: HttpRequestLike["headers"]): string {
  if (!headers) return "";
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === "content-type") {
      return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
    }
  }
  return "";
}

export async function handleStudentApplication(
  req: HttpRequestLike,
  res: HttpResponseLike,
  deps: StudentApplicationHandlerDeps = getDefaultDeps(),
): Promise<void> {
  if (!assertMethod(req, res, "POST")) return;
  try {
    enforceSubmissionRateLimit(req);
    const contentType = getContentType(req.headers);
    if (!contentType.toLowerCase().includes("application/json")) {
      throw new AppError("INVALID_PAYLOAD", 415, "Expected application/json request body.");
    }

    const rawBody = await parseJsonBody(req);
    const courses = await deps.listOpenCourses();
    const normalizedBody = {
      ...rawBody,
      firstLearningTrack: resolveCourseTitle(
        rawBody.firstLearningTrack,
        courses,
        "firstLearningTrack",
      ),
      secondLearningTrack: resolveCourseTitle(
        rawBody.secondLearningTrack ?? "",
        courses,
        "secondLearningTrack",
        true,
      ),
    };
    const input = validateStudentApplicationPayload(
      normalizedBody,
      courses.map((course) => course.title),
    );
    await verifyAntiSpam({
      honeypot: input.honeypot,
      captchaToken: input.captchaToken,
      clientIp: extractClientIp(req.headers ?? {}),
      turnstileSecretKey: deps.turnstileSecretKey,
    });

    const receipt = await deps.submitStudentApplication(input);
    sendJson(
      res,
      receipt.outcome === "created" ? 201 : 200,
      {
        data: {
          reference: receipt.reference,
          status: "received",
        },
        meta: { generatedAt: new Date().toISOString() },
      },
      CACHE_HEADERS.noStore,
    );
  } catch (err) {
    sendError("api/v1/student-applications", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleStudentApplication(req, res);
}
