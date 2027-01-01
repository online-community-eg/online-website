import type { Metadata } from "next";
import News from "../../src/views/News";
import JsonLd from "../../src/components/JsonLd";
import { breadcrumbJsonLd, buildPageMetadata } from "../../src/lib/seo";
import { getSeoNewsList } from "../../src/lib/seo-data";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "News & Media",
  description: "Published stories, announcements, and community updates from ONLINE.",
  path: "/news",
});

export default async function NewsPage() {
  const initial = await getSeoNewsList(1, 12);
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "News", path: "/news" },
        ])}
      />
      <News initialList={{ items: initial.items, page: 1, hasMore: initial.hasMore }} />
    </>
  );
}
