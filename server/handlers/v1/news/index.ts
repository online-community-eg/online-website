import { CACHE_HEADERS } from "../../../cache/public-cache.ts";
import {
  assertMethod,
  enforcePublicRateLimit,
  getSearchParams,
  sendError,
  sendJson,
  type HttpRequestLike,
  type HttpResponseLike,
} from "../../../http.ts";
import { getDefaultRuntime, type RuntimeContext } from "../../../runtime.ts";
import { parseLocaleParam, parsePositiveIntParam } from "../../../validation/schemas.ts";

export async function handleNewsList(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;
  try {
    enforcePublicRateLimit(req);
    const params = getSearchParams(req);
    const locale = parseLocaleParam(params);
    const page = parsePositiveIntParam(params, "page", 1, 100);
    const limit = parsePositiveIntParam(params, "limit", 12, 50);
    const result = await runtime.cms.listNews(locale, page, limit);
    sendJson(
      res,
      200,
      {
        data: result.items,
        meta: {
          locale,
          page,
          limit,
          hasMore: result.hasMore,
          total: result.total,
          generatedAt: new Date().toISOString(),
        },
      },
      CACHE_HEADERS.news,
    );
  } catch (err) {
    sendError("api/v1/news", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleNewsList(req, res);
}
