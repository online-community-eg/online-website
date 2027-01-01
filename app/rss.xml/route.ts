import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, absoluteUrl, escapeXml } from "../../src/lib/seo";
import { getSeoNewsList } from "../../src/lib/seo-data";

export const revalidate = 300;

/** Public RSS 2.0 feed of published Website news only. Never includes drafts or private items. */
export async function GET(): Promise<Response> {
  const news = await getSeoNewsList(1, 50);

  const itemsXml = news.items
    .map((article) => {
      const link = absoluteUrl(`/news/${encodeURIComponent(article.slug)}`);
      const pubDate = article.publishedAt && Number.isFinite(Date.parse(article.publishedAt))
        ? new Date(article.publishedAt).toUTCString()
        : "";
      const description = article.excerpt || article.body[0] || "";

      return [
        "    <item>",
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <description>${escapeXml(description)}</description>`,
        ...(article.category ? [`      <category>${escapeXml(article.category)}</category>`] : []),
        ...(pubDate ? [`      <pubDate>${escapeXml(pubDate)}</pubDate>`] : []),
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(`${SITE_NAME} — ${SITE_TAGLINE}`)}</title>`,
    `    <link>${escapeXml(absoluteUrl("/news"))}</link>`,
    `    <description>${escapeXml(SITE_DESCRIPTION)}</description>`,
    "    <language>en</language>",
    `    <atom:link href="${escapeXml(absoluteUrl("/rss.xml"))}" rel="self" type="application/rss+xml" />`,
    ...(itemsXml ? [itemsXml] : []),
    "  </channel>",
    "</rss>",
  ].join("\n");

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
