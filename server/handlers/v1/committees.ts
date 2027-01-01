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
import { parseAudienceParam, parseLocaleParam } from "../../validation/schemas.ts";

export async function handleCommittees(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;
  try {
    enforcePublicRateLimit(req);
    const params = getSearchParams(req);
    const locale = parseLocaleParam(params);
    const audience = parseAudienceParam(params);
    const tracks = await runtime.cms.listCommittees(locale, audience);
    sendJson(
      res,
      200,
      {
        data: tracks,
        meta: {
          locale,
          audience,
          count: tracks.length,
          generatedAt: new Date().toISOString(),
        },
      },
      CACHE_HEADERS.committees,
    );
  } catch (err) {
    sendError("api/v1/committees", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleCommittees(req, res);
}
