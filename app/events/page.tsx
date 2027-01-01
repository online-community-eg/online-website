import type { Metadata } from "next";
import Events from "../../src/views/Events";
import JsonLd from "../../src/components/JsonLd";
import { breadcrumbJsonLd, buildPageMetadata } from "../../src/lib/seo";
import { getSeoEvents } from "../../src/lib/seo-data";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "Events",
  description: "Public workshops, talks, and community events organized by ONLINE.",
  path: "/events",
});

export default async function EventsPage() {
  const initialEvents = await getSeoEvents("upcoming");
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Events", path: "/events" },
        ])}
      />
      <Events initialEvents={initialEvents} />
    </>
  );
}
