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

export async function handleHome(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;
  try {
    enforcePublicRateLimit(req);
    const locale = parseLocaleParam(getSearchParams(req));
    const payload = await runtime.cms.getHome(locale);
    sendJson(res, 200, payload, CACHE_HEADERS.home);
  } catch (err) {
    sendError("api/v1/home", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleHome(req, res);
}
