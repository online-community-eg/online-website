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
import { getDefaultRuntime, type RuntimeContext } from "../../runtime.ts";
import { verifyAntiSpam } from "../../security/anti-spam.ts";
import { AppError } from "../../security/errors.ts";
import { extractClientIp } from "../../security/rate-limit.ts";
import { validateCourseRegistration } from "../../validation/course-registration.ts";

function getContentType(headers: HttpRequestLike["headers"]): string {
  if (!headers) return "";
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === "content-type") {
      return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
    }
  }
  return "";
}

export async function handleCourseRegistration(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "POST")) return;
  try {
    enforceSubmissionRateLimit(req);
    const contentType = getContentType(req.headers);
    if (!contentType.toLowerCase().includes("application/json")) {
      throw new AppError("INVALID_PAYLOAD", 415, "Expected application/json request body.");
    }
    const fields = await parseJsonBody(req);
    const input = validateCourseRegistration(fields);
    await verifyAntiSpam({
      honeypot: input.honeypot,
      captchaToken: input.captchaToken,
      clientIp: extractClientIp(req.headers ?? {}),
      turnstileSecretKey: runtime.config.turnstileSecretKey,
    });
    const receipt = await runtime.courseRegistrations.submitCourseRegistration(input);
    sendJson(
      res,
      201,
      {
        data: {
          reference: receipt.reference,
          courseCount: receipt.courseCount,
          status: "received",
        },
        meta: { generatedAt: new Date().toISOString() },
      },
      CACHE_HEADERS.noStore,
    );
  } catch (err) {
    sendError("api/v1/course-registrations", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleCourseRegistration(req, res);
}
