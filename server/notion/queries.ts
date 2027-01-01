import {
  getCommitteesForAudience,
  validateSelectedTracks,
  type CommitteeAudience,
  type CommitteeRecord,
  type CommitteeTrack,
  type TrackValidationResult,
} from "../../shared/committees.ts";
import { CACHE_TTLS, defaultPublicCache, type PublicCacheOptions } from "../cache/public-cache.ts";
import type { ServerConfig } from "../config/env.ts";
import { AppError } from "../security/errors.ts";
import type { EventScope, Locale } from "../validation/schemas.ts";
import type { NotionClient } from "./client.ts";
import { requireDataSource } from "./data-sources.ts";
import { getFileUrlAtIndex, getPublicNotionPropertyName, type PublicMediaSource } from "./media.ts";
import {
  COMMITTEE_QUERY_PROPERTIES,
  COURSE_QUERY_PROPERTIES,
  EVENT_QUERY_PROPERTIES,
  INSTRUCTOR_QUERY_PROPERTIES,
  NEWS_QUERY_PROPERTIES,
  isOpenCoursePage,
  isPublicInstructorPage,
  isPublicWebsiteEvent,
  isPublishedWebsiteNews,
  isUpcomingEventPage,
  mapCommitteePage,
  mapCoursePage,
  mapEventPage,
  mapInstructorPage,
  mapNewsPage,
} from "./property-mappers.ts";
import type {
  NotionPageObject,
  PublicCourseItem,
  PublicEventItem,
  PublicHomeResponse,
  PublicInstructorItem,
  PublicNewsItem,
} from "./types.ts";

export interface PublicContentQueriesOptions {
  config: ServerConfig;
  client: NotionClient;
  cache?: ReturnType<typeof import("../cache/public-cache.ts").createPublicCache>;
  now?: () => number;
}

/**
 * Strictly read-only service scoped exclusively to the `PUBLIC_CONTENT` integration.
 * Never reads or writes HR Pipeline, Instructor Applications, Students, Enrollments, or Members.
 */
export function createCmsService(options: PublicContentQueriesOptions) {
  const { config, client } = options;
  const cache = options.cache ?? defaultPublicCache;
  const now = options.now ?? (() => Date.now());

  async function listRawNews(): Promise<NotionPageObject[]> {
    const binding = requireDataSource(config, "publicContent", "news");
    return cache.getOrLoad(`notion:news:raw`, CACHE_TTLS.newsMs, () =>
      client.queryDataSourceAll(binding.integration, binding.id, {
        properties: NEWS_QUERY_PROPERTIES,
        filter: {
          and: [
            { property: "Status", status: { equals: "Published" } },
            { property: "Channel", multi_select: { contains: "Website" } },
          ],
        },
        sorts: [{ property: "Publish Date", direction: "descending" }],
      }),
    );
  }

  async function listRawEvents(): Promise<NotionPageObject[]> {
    const binding = requireDataSource(config, "publicContent", "events");
    return cache.getOrLoad(`notion:events:raw`, CACHE_TTLS.eventsMs, () =>
      client.queryDataSourceAll(binding.integration, binding.id, {
        properties: EVENT_QUERY_PROPERTIES,
        filter: {
          and: [
            { property: "Public Event", checkbox: { equals: true } },
            { property: "Status", status: { does_not_equal: "Cancelled" } },
          ],
        },
      }),
    );
  }

  async function listRawCourses(): Promise<NotionPageObject[]> {
    const binding = requireDataSource(config, "publicContent", "courses");
    return cache.getOrLoad(`notion:courses:publicContent:raw`, CACHE_TTLS.coursesMs, () =>
      client.queryDataSourceAll(binding.integration, binding.id, {
        properties: COURSE_QUERY_PROPERTIES,
        filter: {
          and: [
            { property: "Public Listing", checkbox: { equals: true } },
            { property: "Status", status: { equals: "Registration Open" } },
          ],
        },
      }),
    );
  }

  async function listRawInstructors(): Promise<NotionPageObject[]> {
    const binding = requireDataSource(config, "publicContent", "instructors");
    return cache.getOrLoad(`notion:instructors:raw`, CACHE_TTLS.instructorsMs, () =>
      client.queryDataSourceAll(binding.integration, binding.id, {
        properties: INSTRUCTOR_QUERY_PROPERTIES,
        filter: {
          and: [
            { property: "Public Profile", checkbox: { equals: true } },
            { property: "Instructor Status", status: { equals: "Active" } },
          ],
        },
      }),
    );
  }

  async function listRawCommittees(): Promise<CommitteeRecord[]> {
    const binding = requireDataSource(config, "publicContent", "committees");
    return cache.getOrLoad(`notion:committees:raw`, CACHE_TTLS.committeesMs, async () => {
      const pages = await client.queryDataSourceAll(binding.integration, binding.id, {
        properties: COMMITTEE_QUERY_PROPERTIES,
      });
      return pages
        .map((page) => mapCommitteePage(page))
        .filter((item): item is CommitteeRecord => item !== null);
    });
  }

  async function listNews(
    locale: Locale,
    page: number,
    limit: number,
  ): Promise<{ items: PublicNewsItem[]; hasMore: boolean; total: number }> {
    const raw = await listRawNews();
    const mapped = raw
      .map((p) => mapNewsPage(p, locale))
      .filter((item): item is PublicNewsItem => item !== null)
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

    const start = (page - 1) * limit;
    return {
      items: mapped.slice(start, start + limit),
      hasMore: mapped.length > start + limit,
      total: mapped.length,
    };
  }

  async function getNewsBySlugOrId(
    slugOrId: string,
    locale: Locale,
  ): Promise<{ article: PublicNewsItem; related: PublicNewsItem[] } | null> {
    const raw = await listRawNews();
    const mapped = raw
      .map((p) => mapNewsPage(p, locale))
      .filter((item): item is PublicNewsItem => item !== null)
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

    const normalizedTarget = slugOrId.trim().toLowerCase();
    const article = mapped.find(
      (item) =>
        item.slug.toLowerCase() === normalizedTarget ||
        item.id.toLowerCase() === normalizedTarget ||
        item.id.replace(/-/g, "").toLowerCase() === normalizedTarget.replace(/-/g, ""),
    );
    if (!article) return null;

    const others = mapped.filter((item) => item.id !== article.id);
    const related = [
      ...others.filter((item) => item.category === article.category),
      ...others.filter((item) => item.category !== article.category),
    ].slice(0, 3);

    return { article, related };
  }

  async function listEvents(scope: EventScope, locale: Locale): Promise<PublicEventItem[]> {
    const raw = await listRawEvents();
    const currentMs = now();
    return raw
      .filter((page) =>
        scope === "upcoming"
          ? isUpcomingEventPage(page, currentMs)
          : !isUpcomingEventPage(page, currentMs),
      )
      .map((page) => mapEventPage(page, locale))
      .filter((item): item is PublicEventItem => item !== null)
      .sort(
        (a, b) =>
          (scope === "upcoming" ? 1 : -1) * (Date.parse(a.startsAt) - Date.parse(b.startsAt)),
      );
  }

  async function getEventById(
    id: string,
    locale: Locale,
  ): Promise<{ event: PublicEventItem; scope: EventScope } | null> {
    const raw = await listRawEvents();
    const target = id.trim().toLowerCase().replace(/-/g, "");
    const page = raw.find((p) => p.id.toLowerCase().replace(/-/g, "") === target);
    if (!page) return null;
    const event = mapEventPage(page, locale);
    if (!event) return null;
    return {
      event,
      scope: isUpcomingEventPage(page, now()) ? "upcoming" : "past",
    };
  }

  async function listOpenCourses(): Promise<PublicCourseItem[]> {
    const raw = await listRawCourses();
    return raw
      .map((page) => mapCoursePage(page))
      .filter((item): item is PublicCourseItem => item !== null);
  }

  async function getOpenCourseById(id: string): Promise<PublicCourseItem | null> {
    const courses = await listOpenCourses();
    const target = id.trim().toLowerCase().replace(/-/g, "");
    return courses.find((c) => c.id.toLowerCase().replace(/-/g, "") === target) ?? null;
  }

  async function listInstructors(locale: Locale): Promise<PublicInstructorItem[]> {
    const raw = await listRawInstructors();
    return raw
      .map((page) => mapInstructorPage(page, locale))
      .filter((item): item is PublicInstructorItem => item !== null);
  }

  async function listCommittees(
    locale: Locale,
    audience: CommitteeAudience,
  ): Promise<CommitteeTrack[]> {
    const records = await listRawCommittees();
    return getCommitteesForAudience(records, locale, audience);
  }

  async function validateSubmittedTracks(
    trackIds: string[],
    audience: "student" | "instructor",
  ): Promise<TrackValidationResult> {
    const records = await listRawCommittees();
    return validateSelectedTracks(records, trackIds, audience);
  }

  async function getHome(locale: Locale): Promise<PublicHomeResponse> {
    const [newsRes, eventsRes, coursesRes, committeesRes] = await Promise.allSettled([
      listNews(locale, 1, 12),
      listEvents("upcoming", locale),
      listOpenCourses(),
      listCommittees(locale, "public"),
    ]);

    const newsItems =
      newsRes.status === "fulfilled"
        ? [
            ...newsRes.value.items.filter((a) => a.featured),
            ...newsRes.value.items.filter((a) => !a.featured),
          ].slice(0, 3)
        : [];

    const reasonOf = (res: PromiseSettledResult<unknown>) =>
      res.status === "rejected"
        ? res.reason instanceof AppError
          ? res.reason.code
          : "UPSTREAM_UNAVAILABLE"
        : undefined;

    return {
      data: {
        news: newsItems,
        events: eventsRes.status === "fulfilled" ? eventsRes.value.slice(0, 3) : [],
        courses: coursesRes.status === "fulfilled" ? coursesRes.value.slice(0, 3) : [],
        committees: committeesRes.status === "fulfilled" ? committeesRes.value.slice(0, 6) : [],
      },
      meta: {
        locale,
        generatedAt: new Date(now()).toISOString(),
        sources: {
          news: { available: newsRes.status === "fulfilled", reason: reasonOf(newsRes) },
          events: { available: eventsRes.status === "fulfilled", reason: reasonOf(eventsRes) },
          courses: { available: coursesRes.status === "fulfilled", reason: reasonOf(coursesRes) },
          committees: {
            available: committeesRes.status === "fulfilled",
            reason: reasonOf(committeesRes),
          },
        },
      },
    };
  }

  /**
   * Resolves a fresh signed URL ONLY for public, approved, published records.
   * Refuses access to drafts, unlisted records, private sources, or CVs.
   */
  async function resolvePublicMediaUrl(
    source: PublicMediaSource,
    pageId: string,
    index: number,
  ): Promise<string | null> {
    requireDataSource(config, "publicContent", source);
    const page = await client.getPage("publicContent", pageId);
    const allowed =
      source === "news"
        ? isPublishedWebsiteNews(page)
        : source === "events"
          ? isPublicWebsiteEvent(page)
          : source === "courses"
            ? isOpenCoursePage(page).open
            : isPublicInstructorPage(page);
    if (!allowed) return null;

    const notionPropName = getPublicNotionPropertyName(source);
    return getFileUrlAtIndex(page.properties?.[notionPropName], index);
  }

  return {
    getHome,
    listNews,
    getNewsBySlugOrId,
    listEvents,
    getEventById,
    listOpenCourses,
    getOpenCourseById,
    listInstructors,
    listCommittees,
    validateSubmittedTracks,
    resolvePublicMediaUrl,
  };
}

export type CmsService = ReturnType<typeof createCmsService>;
export type { PublicCacheOptions };
