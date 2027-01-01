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
import { AppError } from "../../../security/errors.ts";
import { isValidSlugOrId, parseLocaleParam } from "../../../validation/schemas.ts";

function extractId(req: HttpRequestLike): string {
  const fromQuery = req.query?.id;
  if (typeof fromQuery === "string" && fromQuery.trim()) return fromQuery.trim();
  const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
  const parts = pathname.split("/").filter(Boolean);
  return decodeURIComponent(parts[parts.length - 1] ?? "");
}

export async function handleCourseDetail(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;
  try {
    enforcePublicRateLimit(req);
    const locale = parseLocaleParam(getSearchParams(req));
    const id = extractId(req);
    if (!isValidSlugOrId(id)) {
      throw new AppError("INVALID_QUERY", 400, "Invalid course identifier.");
    }
    const course = await runtime.cms.getOpenCourseById(id);
    if (!course) {
      throw new AppError("NOT_FOUND", 404, "Course is not open for registration.");
    }
    sendJson(
      res,
      200,
      {
        data: course,
        meta: { locale, generatedAt: new Date().toISOString() },
      },
      CACHE_HEADERS.courses,
    );
  } catch (err) {
    sendError("api/v1/courses/[id]", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleCourseDetail(req, res);
}
