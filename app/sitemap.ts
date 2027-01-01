import type { MetadataRoute } from "next";
import { IS_PREVIEW_DEPLOY, absoluteUrl } from "../src/lib/seo";
import { getSeoCourses, getSeoEvents, getSeoNewsList } from "../src/lib/seo-data";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_PREVIEW_DEPLOY) return [];

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 1.0 },
    { path: "/about", changeFrequency: "monthly", priority: 0.8 },
    { path: "/news", changeFrequency: "daily", priority: 0.9 },
    { path: "/events", changeFrequency: "daily", priority: 0.9 },
    { path: "/courses", changeFrequency: "weekly", priority: 0.9 },
    { path: "/instructors", changeFrequency: "weekly", priority: 0.8 },
    { path: "/partnerships", changeFrequency: "monthly", priority: 0.7 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.6 },
    { path: "/apply/member", changeFrequency: "monthly", priority: 0.7 },
    { path: "/courses/register", changeFrequency: "monthly", priority: 0.6 },
  ];

  const [news, upcomingEvents, pastEvents, courses] = await Promise.all([
    getSeoNewsList(1, 100),
    getSeoEvents("upcoming"),
    getSeoEvents("past"),
    getSeoCourses(),
  ]);

  const newsEntries: MetadataRoute.Sitemap = news.items.map((article) => ({
    url: absoluteUrl(`/news/${encodeURIComponent(article.slug)}`),
    lastModified: article.publishedAt ? new Date(article.publishedAt) : undefined,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const eventEntries: MetadataRoute.Sitemap = [...upcomingEvents, ...pastEvents].map((event) => ({
    url: absoluteUrl(`/events/${encodeURIComponent(event.id)}`),
    lastModified: event.startsAt ? new Date(event.startsAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const courseEntries: MetadataRoute.Sitemap = courses.map((course) => ({
    url: absoluteUrl(`/courses/${encodeURIComponent(course.id)}`),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [
    ...staticRoutes.map((route) => ({
      url: absoluteUrl(route.path),
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...newsEntries,
    ...eventEntries,
    ...courseEntries,
  ];
}
