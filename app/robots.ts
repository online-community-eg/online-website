import type { MetadataRoute } from "next";
import { IS_PREVIEW_DEPLOY, SITE_URL, absoluteUrl } from "../src/lib/seo.ts";

/**
 * Crawler policy — APPROVED POLICY: ALLOW
 * Search, user-fetch, and AI training crawlers are permitted on public pages.
 * Private APIs stay disallowed here (and protected independently server-side).
 * Preview deployments are disallowed so they are never indexed as duplicates.
 */
const ALLOWED_PUBLIC_CRAWLERS = [
  "*",
  "Googlebot",
  "Bingbot",
  "Google-Extended",
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  if (IS_PREVIEW_DEPLOY) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  return {
    rules: ALLOWED_PUBLIC_CRAWLERS.map((userAgent) => ({
      userAgent,
      allow: "/",
      disallow: ["/api/"],
    })),
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE_URL,
  };
}
