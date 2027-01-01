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
import { verifyAntiSpam } from "../../security/anti-spam.ts";
import { extractClientIp } from "../../security/rate-limit.ts";
import { validateMemberApplication } from "../../validation/member-application.ts";

export async function handleMembershipApplication(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "POST")) return;
  try {
    enforceSubmissionRateLimit(req);
    const { fields, cv } = await parseMultipartBody(req);
    const input = validateMemberApplication(fields, cv);
    await verifyAntiSpam({
      honeypot: input.honeypot,
      captchaToken: input.captchaToken,
      clientIp: extractClientIp(req.headers ?? {}),
      turnstileSecretKey: runtime.config.turnstileSecretKey,
    });
    const receipt = await runtime.memberApplications.submitMemberApplication(input);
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
    sendError("api/v1/applications", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleMembershipApplication(req, res);
}
