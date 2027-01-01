import "server-only";
import { cache } from "react";
import { getDefaultRuntime } from "../../server/runtime.ts";
import type {
  PublicCourseItem,
  PublicEventItem,
  PublicInstructorItem,
  PublicNewsItem,
} from "../../server/notion/types.ts";

/**
 * Memoized, server-only read helpers for Next.js Server Components,
 * `generateMetadata`, `sitemap.ts`, `llms.txt`, and `rss.xml`.
 * Strictly scoped to PUBLIC_CONTENT and fails gracefully so builds never
 * leak secrets or crash when Notion is temporarily unavailable.
 */

export const getSeoHome = cache(async () => {
  try {
    const res = await getDefaultRuntime().cms.getHome("en");
    return {
      news: res.data.news,
      events: res.data.events,
      courses: res.data.courses,
      committees: res.data.committees,
    };
  } catch {
    return { news: [], events: [], courses: [], committees: [] };
  }
});

export const getSeoNewsList = cache(async (page = 1, limit = 12): Promise<{
  items: PublicNewsItem[];
  hasMore: boolean;
  total: number;
}> => {
  try {
    return await getDefaultRuntime().cms.listNews("en", page, limit);
  } catch {
    return { items: [], hasMore: false, total: 0 };
  }
});

export const getSeoNewsArticle = cache(
  async (
    slugOrId: string,
  ): Promise<{ article: PublicNewsItem; related: PublicNewsItem[] } | null> => {
    try {
      return await getDefaultRuntime().cms.getNewsBySlugOrId(slugOrId, "en");
    } catch {
      return null;
    }
  },
);

export const getSeoEvents = cache(
  async (scope: "upcoming" | "past"): Promise<PublicEventItem[]> => {
    try {
      return await getDefaultRuntime().cms.listEvents(scope, "en");
    } catch {
      return [];
    }
  },
);

export const getSeoEvent = cache(
  async (id: string): Promise<{ event: PublicEventItem; scope: "upcoming" | "past" } | null> => {
    try {
      return await getDefaultRuntime().cms.getEventById(id, "en");
    } catch {
      return null;
    }
  },
);

export const getSeoCourses = cache(async (): Promise<PublicCourseItem[]> => {
  try {
    return await getDefaultRuntime().cms.listOpenCourses();
  } catch {
    return [];
  }
});

export const getSeoCourse = cache(async (id: string): Promise<PublicCourseItem | null> => {
  try {
    return await getDefaultRuntime().cms.getOpenCourseById(id);
  } catch {
    return null;
  }
});

export const getSeoInstructors = cache(async (): Promise<PublicInstructorItem[]> => {
  try {
    return await getDefaultRuntime().cms.listInstructors("en");
  } catch {
    return [];
  }
});
