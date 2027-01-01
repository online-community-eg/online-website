import {
  filterCommitteeTracksByAudience,
  type CommitteeAudience,
  type CommitteeTrack,
  type CommitteesApiErrorCode,
} from "../../shared/committees";
import { siteConfig } from "../config/site";
import type { Lang } from "../i18n";

export type {
  CommitteeAudience,
  CommitteeOperationalStatus,
  CommitteeRecruitmentStatus,
  CommitteeTrack,
  CommitteesApiErrorCode,
} from "../../shared/committees";

export class CommitteesFetchError extends Error {
  readonly code?: CommitteesApiErrorCode | string;
  readonly status?: number;

  constructor(message: string, options?: { code?: string; status?: number }) {
    super(message);
    this.name = "CommitteesFetchError";
    this.code = options?.code;
    this.status = options?.status;
  }
}

function isValidTrack(value: unknown): value is CommitteeTrack {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.shortDescription === "string" &&
    typeof item.fullDescription === "string" &&
    Array.isArray(item.responsibilities) &&
    Array.isArray(item.requiredSkills) &&
    Array.isArray(item.activities) &&
    (item.operationalStatus === "active" ||
      item.operationalStatus === "inactive" ||
      item.operationalStatus === "unknown") &&
    (item.studentRecruitmentStatus === "open" ||
      item.studentRecruitmentStatus === "closed" ||
      item.studentRecruitmentStatus === "unknown") &&
    typeof item.sortOrder === "number"
  );
}

/**
 * Fetches localized committee tracks from ONLINE's backend API.
 * Never calls Notion directly or exposes Notion credentials to the browser.
 * Applies defense-in-depth audience filtering on the returned list.
 */
export async function fetchCommittees(
  lang: Lang,
  audience: CommitteeAudience,
  signal?: AbortSignal,
): Promise<CommitteeTrack[]> {
  const base = siteConfig.apiBaseUrl.replace(/\/+$/, "");
  const params = new URLSearchParams({ lang, audience });
  const response = await fetch(`${base}/v1/committees?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "same-origin",
    signal,
  });

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new CommitteesFetchError("Unexpected response format from committees API.", {
      status: response.status,
    });
  }

  const body = (await response.json()) as {
    data?: unknown;
    error?: { code?: string; message?: string };
  };

  if (!response.ok) {
    throw new CommitteesFetchError(body.error?.message ?? "Failed to load committees.", {
      code: body.error?.code,
      status: response.status,
    });
  }

  if (!Array.isArray(body.data) || !body.data.every(isValidTrack)) {
    throw new CommitteesFetchError("Invalid committees payload received from server.", {
      status: response.status,
    });
  }

  return filterCommitteeTracksByAudience(body.data, audience);
}
