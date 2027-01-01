import { CACHE_HEADERS } from "../../cache/public-cache.ts";
import {
  assertMethod,
  enforcePublicRateLimit,
  getSearchParams,
  sendError,
  sendJson,
  type HttpRequestLike,
  type HttpResponseLike,
} from "../../http.ts";
import { getDefaultRuntime, type RuntimeContext } from "../../runtime.ts";
import { parseLocaleParam } from "../../validation/schemas.ts";

export async function handleInstructors(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;
  try {
    enforcePublicRateLimit(req);
    const locale = parseLocaleParam(getSearchParams(req));
    const instructors = await runtime.cms.listInstructors(locale);
    sendJson(
      res,
      200,
      {
        data: instructors,
        meta: {
          locale,
          count: instructors.length,
          generatedAt: new Date().toISOString(),
        },
      },
      CACHE_HEADERS.instructors,
    );
  } catch (err) {
    sendError("api/v1/instructors", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleInstructors(req, res);
}
