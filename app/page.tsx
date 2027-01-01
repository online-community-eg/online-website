import type { Metadata } from "next";
import Home from "../src/views/Home";
import { SITE_DESCRIPTION, buildPageMetadata } from "../src/lib/seo";
import { getSeoHome } from "../src/lib/seo-data";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "ONLINE — Learn. Build. Connect.",
  description: SITE_DESCRIPTION,
  path: "/",
});

export default async function HomePage() {
  const initialHome = await getSeoHome();
  return <Home initialHome={initialHome} />;
}
