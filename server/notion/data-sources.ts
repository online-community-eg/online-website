import {
  getMissingIntegrationConfig,
  type DataSourceIds,
  type IntegrationName,
  type ServerConfig,
} from "../config/env.ts";
import { AppError } from "../security/errors.ts";

export interface DataSourceBinding {
  key: keyof DataSourceIds;
  id: string;
  integration: IntegrationName;
}

/**
 * Enforced least-privilege integration permission matrix.
 * Prevents any accidental cross-integration access in server code.
 * Note: `Members` is strictly excluded from all website integrations.
 */
export const INTEGRATION_DATA_SOURCE_ACCESS: Record<
  IntegrationName,
  readonly (keyof DataSourceIds)[]
> = {
  publicContent: ["news", "events", "courses", "instructors", "committees"],
  formIntake: ["hrPipeline", "instructorApplications", "committees"],
  studentRegistration: ["students", "courses", "enrollments"],
};

export function isIntegrationAllowedDataSource(
  integration: IntegrationName,
  key: keyof DataSourceIds,
): boolean {
  return INTEGRATION_DATA_SOURCE_ACCESS[integration].includes(key);
}

/**
 * Resolves a configured data-source ID for the requested integration scope.
 * Enforces both the permission matrix and missing-variable validation.
 */
export function requireDataSource(
  config: ServerConfig,
  integration: IntegrationName,
  key: keyof DataSourceIds,
): DataSourceBinding {
  if (!isIntegrationAllowedDataSource(integration, key)) {
    throw new AppError(
      "UPSTREAM_ACCESS_DENIED",
      403,
      `Integration '${integration}' is not permitted to access '${key}'.`,
      { integration, source: key },
    );
  }
  const missing = getMissingIntegrationConfig(config, integration, [key]);
  if (missing.length > 0) {
    throw new AppError(
      "MISSING_CONFIGURATION",
      503,
      `Integration is missing required server configuration: ${missing.join(", ")}.`,
      { integration, source: key },
    );
  }
  return {
    key,
    id: config.dataSources[key] as string,
    integration,
  };
}
