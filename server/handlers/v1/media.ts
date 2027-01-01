import { CACHE_HEADERS } from "../../cache/public-cache.ts";
import { normalizeDataSourceId } from "../../config/env.ts";
import {
  assertMethod,
  enforcePublicRateLimit,
  getSearchParams,
  sendError,
  sendRedirect,
  type HttpRequestLike,
  type HttpResponseLike,
} from "../../http.ts";
import { isAllowedPublicMediaRequest } from "../../notion/media.ts";
import { getDefaultRuntime, type RuntimeContext } from "../../runtime.ts";
import { AppError } from "../../security/errors.ts";

/**
 * Refreshes signed Notion URLs server-side ONLY for published/public images.
 * Never serves CVs, candidate files, student records, or private attachments.
 */
export async function handlePublicMedia(
  req: HttpRequestLike,
  res: HttpResponseLike,
  runtime: RuntimeContext = getDefaultRuntime(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;
  try {
    enforcePublicRateLimit(req);
    const params = getSearchParams(req);
    const source = params.get("source") ?? "";
    const prop = params.get("prop") ?? "";
    const id = normalizeDataSourceId(params.get("id") ?? undefined);
    const rawIndex = params.get("i") ?? "0";
    const index = /^\d+$/.test(rawIndex) ? Number(rawIndex) : -1;

    if (!isAllowedPublicMediaRequest(source, prop) || !id || index < 0 || index > 20) {
      throw new AppError("INVALID_QUERY", 400, "Invalid public media request.");
    }

    const url = await runtime.cms.resolvePublicMediaUrl(source, id, index);
    if (!url) {
      throw new AppError("NOT_FOUND", 404, "Public media asset not found.");
    }

    sendRedirect(res, url, CACHE_HEADERS.media);
  } catch (err) {
    sendError("api/v1/media", res, err);
  }
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handlePublicMedia(req, res);
}
