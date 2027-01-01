import { siteConfig } from "../config/site";
import type { Lang } from "../i18n";
import type {
  CommunityEvent,
  ContentService,
  Course,
  EventScope,
  HomeContent,
  NewsArticle,
  Page,
  PublicProfile,
} from "./types";

interface ApiEnvelope<T, M = Record<string, unknown>> {
  data: T;
  meta?: M;
}

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
  };
}

function apiUrl(path: string, params?: Record<string, string | number>): string {
  const base = siteConfig.apiBaseUrl.replace(/\/+$/, "");
  const query = params
    ? `?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString()}`
    : "";
  return `${base}${path}${query}`;
}

async function readEnvelope<T, M = Record<string, unknown>>(
  path: string,
  params?: Record<string, string | number>,
  signal?: AbortSignal,
): Promise<ApiEnvelope<T, M> | null> {
  const response = await fetch(apiUrl(path, params), {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "same-origin",
    signal,
  });

  if (response.status === 404) return null;

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error(`Unexpected response format from ${path} (${response.status}).`);
  }

  const body = (await response.json()) as ApiEnvelope<T, M> & ApiErrorBody;
  if (!response.ok) {
    throw new Error(body.error?.message ?? `API request failed: ${response.status}`);
  }
  return body;
}

/**
 * Strictly read-only public content client calling ONLINE's relative `/api/v1/*` routes.
 * Never calls upstream database APIs directly.
 * All four form submissions live in dedicated, isolated service modules.
 */
export const apiContentService: ContentService = {
  async getHome(lang: Lang, signal?: AbortSignal): Promise<HomeContent> {
    const envelope = await readEnvelope<{
      news: NewsArticle[];
      events: CommunityEvent[];
      courses: Course[];
    }>("/v1/home", { lang }, signal);
    if (!envelope) return { news: [], events: [], courses: [] };
    return {
      news: envelope.data.news ?? [],
      events: envelope.data.events ?? [],
      courses: envelope.data.courses ?? [],
    };
  },

  async listNews(lang: Lang, page: number, signal?: AbortSignal): Promise<Page<NewsArticle>> {
    const limit = siteConfig.newsPageSize;
    const envelope = await readEnvelope<NewsArticle[], { page?: number; hasMore?: boolean }>(
      "/v1/news",
      { lang, page, limit },
      signal,
    );
    if (!envelope) return { items: [], page, hasMore: false };
    return {
      items: envelope.data ?? [],
      page: envelope.meta?.page ?? page,
      hasMore: Boolean(envelope.meta?.hasMore),
    };
  },

  async getArticle(lang: Lang, slug: string, signal?: AbortSignal) {
    const envelope = await readEnvelope<{ article: NewsArticle; related: NewsArticle[] }>(
      `/v1/news/${encodeURIComponent(slug)}`,
      { lang },
      signal,
    );
    return envelope ? envelope.data : null;
  },

  async listEvents(lang: Lang, scope: EventScope, signal?: AbortSignal): Promise<CommunityEvent[]> {
    const envelope = await readEnvelope<CommunityEvent[]>("/v1/events", { lang, scope }, signal);
    return envelope ? envelope.data : [];
  },

  async getEvent(lang: Lang, id: string, signal?: AbortSignal) {
    const envelope = await readEnvelope<{ event: CommunityEvent; scope: EventScope }>(
      `/v1/events/${encodeURIComponent(id)}`,
      { lang },
      signal,
    );
    return envelope ? envelope.data : null;
  },

  async listOpenCourses(lang: Lang, signal?: AbortSignal): Promise<Course[]> {
    const envelope = await readEnvelope<Course[]>(
      "/v1/courses/open-for-registration",
      { lang },
      signal,
    );
    return envelope ? envelope.data : [];
  },

  async getCourse(lang: Lang, id: string, signal?: AbortSignal): Promise<Course | null> {
    const envelope = await readEnvelope<Course>(
      `/v1/courses/${encodeURIComponent(id)}`,
      { lang },
      signal,
    );
    return envelope ? envelope.data : null;
  },

  async listInstructors(lang: Lang, signal?: AbortSignal): Promise<PublicProfile[]> {
    const envelope = await readEnvelope<PublicProfile[]>("/v1/instructors", { lang }, signal);
    return envelope ? envelope.data : [];
  },

  async listLeadership(): Promise<PublicProfile[]> {
    // Members database is internal to HR and must never be exposed to website integrations.
    return [];
  },
};
