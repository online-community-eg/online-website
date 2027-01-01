import {
  getMissingIntegrationConfig,
  loadServerConfig,
  type ServerConfig,
} from "../../config/env.ts";
import { CACHE_HEADERS } from "../../cache/public-cache.ts";
import {
  assertMethod,
  sendJson,
  type HttpRequestLike,
  type HttpResponseLike,
} from "../../http.ts";

/**
 * Reports service health and boolean integration readiness ONLY.
 * Never returns tokens, client IDs, database IDs, upstream URLs, or config values.
 */
export async function handleHealth(
  req: HttpRequestLike,
  res: HttpResponseLike,
  config: ServerConfig = loadServerConfig(),
): Promise<void> {
  if (!assertMethod(req, res, "GET")) return;

  const ready = {
    publicNews: getMissingIntegrationConfig(config, "publicContent", ["news"]).length === 0,
    publicEvents: getMissingIntegrationConfig(config, "publicContent", ["events"]).length === 0,
    publicCourses: getMissingIntegrationConfig(config, "publicContent", ["courses"]).length === 0,
    publicInstructors:
      getMissingIntegrationConfig(config, "publicContent", ["instructors"]).length === 0,
    committees:
      getMissingIntegrationConfig(config, "publicContent", ["committees"]).length === 0,
    memberApplications:
      getMissingIntegrationConfig(config, "formIntake", ["hrPipeline"]).length === 0,
    instructorApplications:
      getMissingIntegrationConfig(config, "formIntake", ["instructorApplications"]).length === 0,
    studentApplications:
      getMissingIntegrationConfig(config, "studentRegistration", ["students"]).length === 0,
    courseRegistration:
      getMissingIntegrationConfig(config, "studentRegistration", [
        "students",
        "enrollments",
        "courses",
      ]).length === 0,
  };

  sendJson(
    res,
    200,
    {
      data: { status: "ok", integrations: ready },
      meta: { generatedAt: new Date().toISOString() },
    },
    CACHE_HEADERS.noStore,
  );
}

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleHealth(req, res);
}
