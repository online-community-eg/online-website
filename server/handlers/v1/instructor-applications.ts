import { CACHE_HEADERS } from "../../cache/public-cache.ts";
import {
  assertMethod,
  enforceSubmissionRateLimit,
  parseMultipartBody,
  sendError,
  sendJson,
  type HttpRequestLike,
  type HttpResponseLike,
} from "../../http.ts";
import { getDefaultRuntime, type RuntimeContext } from "../../runtime.ts";
import { AppError } from "../../security/errors.ts";
import { verifyAntiSpam } from "../../security/anti-spam.ts";
import { extractClientIp } from "../../security/rate-limit.ts";
import { validateInstructorApplication } from "../../validation/instructor-application.ts";

export async function handleInstructorApplication(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "POST")) return;
  try {
    enforceSubmissionRateLimit(req);
    const { fields, cv } = await parseMultipartBody(req);
    const tracks = await runtime.cms.listCommittees("en", "instructor");
    const selectedTrack = tracks.find((track) => track.id === fields.primaryTrack);
    if (!selectedTrack) {
      throw new AppError("INVALID_PAYLOAD", 422, "Invalid value for field 'primaryTrack'.");
    }
    const input = validateInstructorApplication(
      { ...fields, primaryTrack: selectedTrack.name },
      cv,
      tracks.map((track) => track.name),
    );
    await verifyAntiSpam({
      honeypot: input.honeypot,
      captchaToken: input.captchaToken,
      clientIp: extractClientIp(req.headers ?? {}),
      turnstileSecretKey: runtime.config.turnstileSecretKey,
    });
    const receipt = await runtime.instructorApplications.submitInstructorApplication(input);
    sendJson(
      res,
      201,
      {
        data: { reference: receipt.reference, status: "received" },
        meta: { generatedAt: new Date().toISOString() },
      },
      CACHE_HEADERS.noStore,
    );
  } catch (err) {
    sendError("api/v1/instructor-applications", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleInstructorApplication(req, res);
}
