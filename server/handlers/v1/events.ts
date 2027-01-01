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
import { parseLocaleParam, parseScopeParam } from "../../validation/schemas.ts";

export async function handleEventsList(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;
  try {
    enforcePublicRateLimit(req);
    const params = getSearchParams(req);
    const locale = parseLocaleParam(params);
    const scope = parseScopeParam(params);
    const events = await runtime.cms.listEvents(scope, locale);
    sendJson(
      res,
      200,
      {
        data: events,
        meta: {
          locale,
          scope,
          count: events.length,
          generatedAt: new Date().toISOString(),
        },
      },
      CACHE_HEADERS.events,
    );
  } catch (err) {
    sendError("api/v1/events", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleEventsList(req, res);
}
