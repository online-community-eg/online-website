import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Events from "../../../src/views/Events";
import JsonLd from "../../../src/components/JsonLd";
import {
  SITE_DESCRIPTION,
  breadcrumbJsonLd,
  buildPageMetadata,
  eventJsonLd,
} from "../../../src/lib/seo";
import { getSeoEvent, getSeoEvents } from "../../../src/lib/seo-data";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  if (decoded === "past") {
    return buildPageMetadata({
      title: "Past Events",
      description: "Archive of past public workshops, talks, and sessions hosted by ONLINE.",
      path: "/events/past",
    });
  }
  const data = await getSeoEvent(decoded);
  if (!data) {
    return buildPageMetadata({
      title: "Event not found",
      description: SITE_DESCRIPTION,
      path: `/events/${decoded}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: data.event.title,
    description: data.event.summary || data.event.description[0] || SITE_DESCRIPTION,
    path: `/events/${encodeURIComponent(data.event.id)}`,
    image: data.event.cover?.src,
  });
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  if (decoded === "past") {
    const pastEvents = await getSeoEvents("past");
    return (
      <>
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Events", path: "/events" },
            { name: "Past Events", path: "/events/past" },
          ])}
        />
        <Events id="past" initialEvents={pastEvents} />
      </>
    );
  }
  const data = await getSeoEvent(decoded);
  if (!data) notFound();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Events", path: "/events" },
            { name: data.event.title, path: `/events/${encodeURIComponent(data.event.id)}` },
          ]),
          eventJsonLd(data.event, data.scope),
        ]}
      />
      <Events id={decoded} initialEvent={data} />
    </>
  );
}
