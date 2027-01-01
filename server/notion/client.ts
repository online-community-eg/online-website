import {
  getMissingIntegrationConfig,
  type IntegrationName,
  type ServerConfig,
} from "../config/env.ts";
import { AppError } from "../security/errors.ts";
import type { NotionDataSourceSchema, NotionPageObject, NotionQueryResult } from "./types.ts";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface NotionClientOptions {
  config: ServerConfig;
  fetcher?: FetchLike;
  timeoutMs?: number;
  maxRetries?: number;
  sleep?: (ms: number) => Promise<void>;
}

export interface QueryDataSourceOptions {
  filter?: Record<string, unknown>;
  sorts?: Record<string, unknown>[];
  /**
   * Explicit allowlist of property names to retrieve via `?filter_properties=`.
   * Required on API version `2026-12-01` (which otherwise returns only `title`),
   * and ensures private fields are never transferred over the wire.
   */
  properties?: readonly string[];
  pageSize?: number;
  maxPages?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_MAX_PAGES = 10;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(header: string | null): number {
  if (!header) return 500;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds > 0) return Math.min(seconds * 1000, 3000);
  return 500;
}

function mapUpstreamStatus(
  status: number,
  context: { integration: IntegrationName },
): AppError {
  if (status === 401 || status === 403 || status === 404) {
    return new AppError(
      "UPSTREAM_ACCESS_DENIED",
      502,
      "The configured content integration does not have access to the requested resource.",
      { integration: context.integration, upstreamStatus: status },
    );
  }
  if (status === 429) {
    return new AppError(
      "UPSTREAM_UNAVAILABLE",
      503,
      "The content service is busy right now. Please try again shortly.",
      { integration: context.integration, upstreamStatus: status },
    );
  }
  return new AppError(
    "UPSTREAM_UNAVAILABLE",
    503,
    "The content service is temporarily unavailable.",
    { integration: context.integration, upstreamStatus: status },
  );
}

/**
 * Single centralized upstream HTTP client.
 * - Reads `API_BASE_URL` and `API_VERSION` strictly from server config (never hardcoded).
 * - Uses the scoped token for each of the three integrations (`publicContent`, `formIntake`, `studentRegistration`).
 * - Blocks write/upload operations on read-only `publicContent`.
 * - Applies timeouts, safe retries on 429/5xx, pagination, and normalized errors.
 */
export function createNotionClient(options: NotionClientOptions) {
  const { config } = options;
  const fetcher = options.fetcher ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const sleep = options.sleep ?? defaultSleep;

  function assertWritable(integration: IntegrationName): void {
    if (integration === "publicContent") {
      throw new AppError(
        "UPSTREAM_ACCESS_DENIED",
        403,
        "The PUBLIC_CONTENT integration is read-only and cannot write records or upload files.",
        { integration },
      );
    }
  }

  function requireBaseAndToken(integration: IntegrationName): {
    baseUrl: string;
    version: string;
    token: string;
  } {
    const missing = getMissingIntegrationConfig(config, integration, []);
    if (missing.length > 0) {
      throw new AppError(
        "MISSING_CONFIGURATION",
        503,
        `Server configuration is incomplete (${missing.join(", ")}).`,
        { integration },
      );
    }
    return {
      baseUrl: config.apiBaseUrl as string,
      version: config.apiVersion as string,
      token: config.tokens[integration] as string,
    };
  }

  async function requestJson<T>(
    integration: IntegrationName,
    path: string,
    init: { method: "GET" | "POST" | "PATCH"; body?: unknown },
  ): Promise<T> {
    const { baseUrl, version, token } = requireBaseAndToken(integration);
    const url = `${baseUrl}${path}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      "Notion-Version": version,
      "Content-Type": "application/json",
    };

    const bodyText = init.body === undefined ? undefined : JSON.stringify(init.body);
    let lastError: AppError | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      let response: Response;
      try {
        response = await fetcher(url, {
          method: init.method,
          headers,
          body: bodyText,
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (err) {
        lastError = new AppError(
          "UPSTREAM_UNAVAILABLE",
          503,
          "Unable to reach the content service.",
          {
            integration,
            timedOut: err instanceof Error && err.name === "TimeoutError",
          },
        );
        if (attempt < maxRetries && init.method === "GET") {
          await sleep(250 * (attempt + 1));
          continue;
        }
        throw lastError;
      }

      if (response.ok) {
        return (await response.json()) as T;
      }

      const retryable = response.status === 429 || response.status >= 500;
      const canRetry = retryable && attempt < maxRetries && init.method !== "PATCH";
      if (canRetry) {
        const waitMs =
          response.status === 429
            ? parseRetryAfterMs(response.headers.get("retry-after"))
            : 250 * (attempt + 1);
        await sleep(waitMs);
        continue;
      }

      throw mapUpstreamStatus(response.status, { integration });
    }

    throw lastError ?? new AppError("UPSTREAM_UNAVAILABLE", 503, "Content service unavailable.");
  }

  return {
    getDataSourceSchema(
      integration: IntegrationName,
      dataSourceId: string,
    ): Promise<NotionDataSourceSchema> {
      return requestJson<NotionDataSourceSchema>(integration, `/v1/data_sources/${dataSourceId}`, {
        method: "GET",
      });
    },

    async queryDataSourceAll(
      integration: IntegrationName,
      dataSourceId: string,
      query: QueryDataSourceOptions = {},
    ): Promise<NotionPageObject[]> {
      const pageSize = Math.min(Math.max(query.pageSize ?? 100, 1), 100);
      const maxPages = Math.min(Math.max(query.maxPages ?? DEFAULT_MAX_PAGES, 1), 25);
      const results: NotionPageObject[] = [];
      let cursor: string | undefined;
      let pagesFetched = 0;

      const queryString =
        query.properties && query.properties.length > 0
          ? `?${query.properties.map((name) => `filter_properties=${encodeURIComponent(name)}`).join("&")}`
          : "";

      do {
        const payload: Record<string, unknown> = { page_size: pageSize };
        if (query.filter) payload.filter = query.filter;
        if (query.sorts) payload.sorts = query.sorts;
        if (cursor) payload.start_cursor = cursor;

        const res = await requestJson<NotionQueryResult>(
          integration,
          `/v1/data_sources/${dataSourceId}/query${queryString}`,
          { method: "POST", body: payload },
        );

        for (const page of res.results ?? []) {
          if (!page.archived && !page.in_trash) results.push(page);
        }

        cursor = res.has_more && res.next_cursor ? res.next_cursor : undefined;
        pagesFetched += 1;
      } while (cursor && pagesFetched < maxPages);

      return results;
    },

    getPage(integration: IntegrationName, pageId: string): Promise<NotionPageObject> {
      return requestJson<NotionPageObject>(integration, `/v1/pages/${pageId}`, { method: "GET" });
    },

    async createPage(
      integration: IntegrationName,
      dataSourceId: string,
      properties: Record<string, unknown>,
    ): Promise<NotionPageObject> {
      assertWritable(integration);
      return requestJson<NotionPageObject>(integration, `/v1/pages`, {
        method: "POST",
        body: {
          parent: { type: "data_source_id", data_source_id: dataSourceId },
          properties,
        },
      });
    },

    async updatePage(
      integration: IntegrationName,
      pageId: string,
      properties: Record<string, unknown>,
    ): Promise<NotionPageObject> {
      assertWritable(integration);
      return requestJson<NotionPageObject>(integration, `/v1/pages/${pageId}`, {
        method: "PATCH",
        body: { properties },
      });
    },

    /**
     * Uploads a validated PDF file through the single-part File Upload API.
     * Allowed only for `formIntake` (CV uploads stay private).
     */
    async uploadFile(
      integration: IntegrationName,
      file: { filename: string; mimeType: string; bytes: Uint8Array },
    ): Promise<{ id: string }> {
      if (integration !== "formIntake") {
        throw new AppError(
          "UPSTREAM_ACCESS_DENIED",
          403,
          `Integration '${integration}' is not permitted to upload CV files.`,
          { integration },
        );
      }
      const { baseUrl, version, token } = requireBaseAndToken(integration);
      const safeName = file.filename.replace(/[^\w.-]/g, "_").slice(0, 120) || "resume.pdf";

      const created = await requestJson<{ id?: string }>(integration, `/v1/file_uploads`, {
        method: "POST",
        body: {
          mode: "single_part",
          filename: safeName,
          content_type: file.mimeType || "application/pdf",
        },
      });
      if (!created.id) {
        throw new AppError("UPSTREAM_UNAVAILABLE", 503, "Unable to initialize secure CV upload.", {
          integration,
        });
      }

      const form = new FormData();
      form.append(
        "file",
        new Blob([new Uint8Array(file.bytes)], { type: file.mimeType || "application/pdf" }),
        safeName,
      );

      let sendRes: Response;
      try {
        sendRes = await fetcher(`${baseUrl}/v1/file_uploads/${encodeURIComponent(created.id)}/send`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Notion-Version": version,
          },
          body: form,
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch {
        throw new AppError("UPSTREAM_UNAVAILABLE", 503, "Unable to complete CV upload.", {
          integration,
        });
      }

      if (!sendRes.ok) {
        throw mapUpstreamStatus(sendRes.status, { integration });
      }
      return { id: created.id };
    },
  };
}

export type NotionClient = ReturnType<typeof createNotionClient>;
