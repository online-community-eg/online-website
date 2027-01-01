import { pick, type Lang } from "../i18n";
import {
  isApprovedProfile,
  isOpenCourse,
  isPublicEvent,
  isPublishedNews,
  isSafeHttpsUrl,
} from "./policy";
import type {
  CommunityEvent,
  ContentService,
  ContentSource,
  Course,
  CourseRecord,
  EventRecord,
  Media,
  NewsArticle,
  NewsRecord,
  ProfileRecord,
  PublicProfile,
  SourceMedia,
} from "./types";
import { siteConfig } from "../config/site";

const imageBase = "/images/";

function toMedia(media: SourceMedia | undefined, lang: Lang): Media | undefined {
  if (!media || !/^[a-z0-9-]+$/.test(media.file)) return undefined;
  const full = `${imageBase}${media.file}-${media.width}.webp`;
  return {
    src: full,
    srcSet: media.small
      ? `${imageBase}${media.file}-${media.small}.webp ${media.small}w, ${full} ${media.width}w`
      : undefined,
    alt: pick(media.alt, lang),
    width: media.width,
    height: media.height,
  };
}

const toArticle = (r: NewsRecord, lang: Lang): NewsArticle => ({
  slug: r.slug,
  title: pick(r.title, lang),
  excerpt: pick(r.excerpt, lang),
  body: r.body.map((p) => pick(p, lang)),
  category: pick(r.category, lang),
  publishedAt: r.publishedAt,
  cover: toMedia(r.cover, lang),
});

const toEvent = (r: EventRecord, lang: Lang): CommunityEvent => ({
  id: r.id,
  title: pick(r.title, lang),
  summary: pick(r.summary, lang),
  description: r.description.map((p) => pick(p, lang)),
  category: pick(r.category, lang),
  startsAt: r.startsAt,
  endsAt: r.endsAt,
  location: r.location && pick(r.location, lang),
  cover: toMedia(r.cover, lang),
  registrationUrl: isSafeHttpsUrl(r.registrationUrl) ? r.registrationUrl : undefined,
});

const toCourse = (r: CourseRecord, lang: Lang): Course => ({
  id: r.id,
  title: pick(r.title, lang),
  summary: pick(r.summary, lang),
  description: r.description.map((p) => pick(p, lang)),
  outcomes: r.outcomes.map((p) => pick(p, lang)),
  category: pick(r.category, lang),
  level: pick(r.level, lang),
  delivery: pick(r.delivery, lang),
  schedule: r.schedule && pick(r.schedule, lang),
  capacity: r.capacity,
});

const toProfile = (r: ProfileRecord, lang: Lang): PublicProfile => ({
  id: r.id,
  name: pick(r.name, lang),
  role: pick(r.role, lang),
  bio: pick(r.bio, lang),
  photo: toMedia(r.photo, lang),
});

const isUpcoming = (r: EventRecord) =>
  Date.parse(r.endsAt ?? r.startsAt) >= Date.now() && r.status !== "Completed";

/**
 * Applies the public publication policy and maps source records to view
 * models. Any provider only needs to implement `ContentSource`.
 */
export function createContentService(source: ContentSource): ContentService {
  const news = async () =>
    (await source.news())
      .filter(isPublishedNews)
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const events = async () => (await source.events()).filter(isPublicEvent);
  const courses = async () => (await source.courses()).filter(isOpenCourse);

  const eventsIn = async (scope: "upcoming" | "past") =>
    (await events())
      .filter((r) => (scope === "upcoming" ? isUpcoming(r) : !isUpcoming(r)))
      .sort(
        (a, b) =>
          (scope === "upcoming" ? 1 : -1) * (Date.parse(a.startsAt) - Date.parse(b.startsAt)),
      );

  return {
    async getHome(lang) {
      const [n, e, c] = await Promise.all([news(), eventsIn("upcoming"), courses()]);
      return {
        news: n.slice(0, 3).map((r) => toArticle(r, lang)),
        events: e.slice(0, 3).map((r) => toEvent(r, lang)),
        courses: c.slice(0, 3).map((r) => toCourse(r, lang)),
      };
    },
    async listNews(lang, page) {
      const all = await news();
      const size = siteConfig.newsPageSize;
      return {
        items: all.slice(0, page * size).map((r) => toArticle(r, lang)),
        page,
        hasMore: all.length > page * size,
      };
    },
    async getArticle(lang, slug) {
      const all = await news();
      const record = all.find((r) => r.slug === slug);
      if (!record) return null;
      const related = [
        ...all.filter(
          (r) => r.slug !== slug && pick(r.category, "en") === pick(record.category, "en"),
        ),
        ...all.filter(
          (r) => r.slug !== slug && pick(r.category, "en") !== pick(record.category, "en"),
        ),
      ];
      return {
        article: toArticle(record, lang),
        related: related.slice(0, 3).map((r) => toArticle(r, lang)),
      };
    },
    async listEvents(lang, scope) {
      return (await eventsIn(scope)).map((r) => toEvent(r, lang));
    },
    async getEvent(lang, id) {
      const record = (await events()).find((r) => r.id === id);
      return record
        ? { event: toEvent(record, lang), scope: isUpcoming(record) ? "upcoming" : "past" }
        : null;
    },
    async listOpenCourses(lang) {
      return (await courses()).map((r) => toCourse(r, lang));
    },
    async getCourse(lang, id) {
      const record = (await courses()).find((r) => r.id === id);
      return record ? toCourse(record, lang) : null;
    },
    async listInstructors(lang) {
      return (await source.instructors()).filter(isApprovedProfile).map((r) => toProfile(r, lang));
    },
    async listLeadership(lang) {
      return (await source.leadership()).filter(isApprovedProfile).map((r) => toProfile(r, lang));
    },
  };
}
