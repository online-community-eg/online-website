import type { Metadata } from "next";
import Events from "../../../src/views/Events";

export const metadata: Metadata = {
  title: "Event",
};

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Events id={decodeURIComponent(id)} />;
}
