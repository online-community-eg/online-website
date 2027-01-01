import { defaultPublicCache } from "./cache/public-cache.ts";
import { loadServerConfig, type EnvSource, type ServerConfig } from "./config/env.ts";
import { createNotionClient, type FetchLike } from "./notion/client.ts";
import { createCourseRegistrationService } from "./notion/course-registration.ts";
import { createInstructorApplicationService } from "./notion/instructor-application.ts";
import { createMemberApplicationService } from "./notion/member-application.ts";
import { createCmsService, type CmsService } from "./notion/queries.ts";
import { createStudentApplicationService } from "./notion/student-application.ts";

export interface RuntimeContext {
  config: ServerConfig;
  cms: CmsService;
  memberApplications: ReturnType<typeof createMemberApplicationService>;
  instructorApplications: ReturnType<typeof createInstructorApplicationService>;
  studentApplications: ReturnType<typeof createStudentApplicationService>;
  courseRegistrations: ReturnType<typeof createCourseRegistrationService>;
}

/**
 * Wires one centralized upstream HTTP client across public read-only CMS access
 * and the four strictly isolated application/registration services.
 */
export function createRuntime(
  env: EnvSource = process.env,
  options?: {
    fetcher?: FetchLike;
    cache?: ReturnType<typeof import("./cache/public-cache.ts").createPublicCache>;
  },
): RuntimeContext {
  const config = loadServerConfig(env);
  const client = createNotionClient({ config, fetcher: options?.fetcher });
  const cms = createCmsService({
    config,
    client,
    cache: options?.cache ?? defaultPublicCache,
  });
  const memberApplications = createMemberApplicationService({ config, client });
  const instructorApplications = createInstructorApplicationService({ config, client });
  const studentApplications = createStudentApplicationService({ config, client });
  const courseRegistrations = createCourseRegistrationService({ config, client });

  return {
    config,
    cms,
    memberApplications,
    instructorApplications,
    studentApplications,
    courseRegistrations,
  };
}

let cachedDefault: RuntimeContext | null = null;

export function getDefaultRuntime(): RuntimeContext {
  if (!cachedDefault) cachedDefault = createRuntime(process.env);
  return cachedDefault;
}
