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
import { parseLocaleParam } from "../../../validation/schemas.ts";

export async function handleOpenCourses(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;
  try {
    enforcePublicRateLimit(req);
    const locale = parseLocaleParam(getSearchParams(req));
    const courses = await runtime.cms.listOpenCourses();
    sendJson(
      res,
      200,
      {
        data: courses,
        meta: {
          locale,
          count: courses.length,
          generatedAt: new Date().toISOString(),
        },
      },
      CACHE_HEADERS.courses,
    );
  } catch (err) {
    sendError("api/v1/courses/open-for-registration", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleOpenCourses(req, res);
}
