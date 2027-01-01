import type { Metadata } from "next";
import { notFound } from "next/navigation";
import News from "../../../src/views/News";
import JsonLd from "../../../src/components/JsonLd";
import {
  SITE_DESCRIPTION,
  breadcrumbJsonLd,
  buildPageMetadata,
  newsArticleJsonLd,
} from "../../../src/lib/seo";
import { getSeoNewsArticle } from "../../../src/lib/seo-data";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const data = await getSeoNewsArticle(decoded);
  if (!data) {
    return buildPageMetadata({
      title: "Article not found",
      description: SITE_DESCRIPTION,
      path: `/news/${decoded}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: data.article.title,
    description: data.article.excerpt || data.article.body[0] || SITE_DESCRIPTION,
    path: `/news/${encodeURIComponent(data.article.slug)}`,
    type: "article",
    image: data.article.cover?.src,
    publishedTime: data.article.publishedAt || undefined,
  });
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const data = await getSeoNewsArticle(decoded);
  if (!data) notFound();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "News", path: "/news" },
            { name: data.article.title, path: `/news/${encodeURIComponent(data.article.slug)}` },
          ]),
          newsArticleJsonLd(data.article),
        ]}
      />
      <News slug={decoded} initialArticle={data} />
    </>
  );
}
