import type { Metadata } from "next";
import { siteConfig, socialOrder } from "../config/site.ts";
import type {
  PublicCourseItem,
  PublicEventItem,
  PublicInstructorItem,
  PublicNewsItem,
} from "../../server/notion/types.ts";

export const DEFAULT_SITE_URL = "https://www.online-community.dev";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_SITE_URL).replace(/\/+$/, "");

/**
 * Preview deployments on Vercel set `VERCEL_ENV="preview"`.
 * Only production deployments (or local builds without VERCEL_ENV) allow indexing.
 */
export const IS_PREVIEW_DEPLOY =
  Boolean(process.env.VERCEL_ENV) && process.env.VERCEL_ENV !== "production";

export const SITE_NAME = "ONLINE";
export const SITE_TAGLINE = "Learn. Build. Connect.";
export const SITE_DESCRIPTION =
  "Student-led technology, research and learning community at the Faculty of Computers and Artificial Intelligence, Capital University.";

export function absoluteUrl(path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (clean === "/") return `${SITE_URL}/`;
  return `${SITE_URL}${clean.replace(/\/+$/, "")}`;
}

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: string;
  publishedTime?: string;
  noIndex?: boolean;
}): Metadata {
  const canonical = absoluteUrl(input.path);
  const ogImage = input.image ? absoluteUrlOrPass(input.image) : absoluteUrl("/opengraph-image");
  const shouldNoIndex = Boolean(input.noIndex) || IS_PREVIEW_DEPLOY;

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical,
    },
    robots: shouldNoIndex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true } },
    openGraph: {
      type: input.type ?? "website",
      url: canonical,
      siteName: SITE_NAME,
      title: input.title,
      description: input.description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: input.title }],
      ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [ogImage],
    },
  };
}

function absoluteUrlOrPass(value: string): string {
  if (/^https:\/\//i.test(value)) return value;
  return absoluteUrl(value);
}

/** XSS-safe JSON-LD serialization per official Next.js guidance. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function organizationJsonLd() {
  const sameAs = socialOrder
    .map((channel) => siteConfig.social[channel])
    .filter((url): url is string => Boolean(url));

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ONLINE Community",
    alternateName: "ONLINE",
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon-512.png"),
    description: SITE_DESCRIPTION,
    email: siteConfig.contactEmail,
    foundingLocation: {
      "@type": "Place",
      name: "Faculty of Computers and Artificial Intelligence, Capital University, Cairo, Egypt",
    },
    sameAs,
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ONLINE — Learn. Build. Connect.",
    url: absoluteUrl("/"),
    inLanguage: ["en", "ar"],
    description: SITE_DESCRIPTION,
    publisher: {
      "@type": "Organization",
      name: "ONLINE Community",
      url: absoluteUrl("/"),
    },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function newsArticleJsonLd(article: PublicNewsItem) {
  const url = absoluteUrl(`/news/${encodeURIComponent(article.slug)}`);
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt || article.body[0] || SITE_DESCRIPTION,
    url,
    mainEntityOfPage: url,
    ...(article.publishedAt ? { datePublished: article.publishedAt } : {}),
    ...(article.cover?.src ? { image: [absoluteUrlOrPass(article.cover.src)] } : {}),
    publisher: {
      "@type": "Organization",
      name: "ONLINE Community",
      url: absoluteUrl("/"),
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/icon-512.png"),
      },
    },
  };
}

function normalizeCairoDate(raw: string): string {
  // Preserve explicit offsets / Z; date-only strings stay ISO dates.
  if (!raw) return raw;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(raw)) return raw;
  return `${raw}+02:00`;
}

export function eventJsonLd(event: PublicEventItem, scope: "upcoming" | "past") {
  const url = absoluteUrl(`/events/${encodeURIComponent(event.id)}`);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.summary || event.description[0] || SITE_DESCRIPTION,
    startDate: normalizeCairoDate(event.startsAt),
    ...(event.endsAt ? { endDate: normalizeCairoDate(event.endsAt) } : {}),
    eventStatus:
      scope === "upcoming"
        ? "https://schema.org/EventScheduled"
        : "https://schema.org/EventCompleted",
    ...(event.location
      ? {
          location: {
            "@type": "Place",
            name: event.location,
          },
        }
      : {}),
    ...(event.cover?.src ? { image: [absoluteUrlOrPass(event.cover.src)] } : {}),
    url,
    organizer: {
      "@type": "Organization",
      name: "ONLINE Community",
      url: absoluteUrl("/"),
    },
  };
}

export function courseJsonLd(course: PublicCourseItem) {
  const url = absoluteUrl(`/courses/${encodeURIComponent(course.id)}`);
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.summary || course.description[0] || SITE_DESCRIPTION,
    url,
    provider: {
      "@type": "Organization",
      name: "ONLINE Community",
      sameAs: absoluteUrl("/"),
    },
    ...(course.level ? { educationalLevel: course.level } : {}),
    ...(course.outcomes.length > 0 ? { teaches: course.outcomes } : {}),
  };
}

export function instructorsJsonLd(instructors: PublicInstructorItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: "Instructors | ONLINE",
    url: absoluteUrl("/instructors"),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: instructors.map((instructor, idx) => {
        const sameAs = [instructor.linkedinUrl, instructor.githubUrl, instructor.portfolioUrl].filter(
          (u): u is string => Boolean(u),
        );
        return {
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Person",
            name: instructor.name,
            jobTitle: instructor.role,
            ...(instructor.bio ? { description: instructor.bio } : {}),
            ...(instructor.photo?.src ? { image: absoluteUrlOrPass(instructor.photo.src) } : {}),
            ...(sameAs.length > 0 ? { sameAs } : {}),
            memberOf: {
              "@type": "Organization",
              name: "ONLINE Community",
              url: absoluteUrl("/"),
            },
          },
        };
      }),
    },
  };
}
