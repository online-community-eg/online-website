import type { Metadata } from "next";
import News from "../../../src/views/News";

export const metadata: Metadata = {
  title: "Article",
};

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <News slug={decodeURIComponent(slug)} />;
}
