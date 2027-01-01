import type { Metadata } from "next";
import Events from "../../src/views/Events";

export const metadata: Metadata = {
  title: "Events",
};

export default function EventsPage() {
  return <Events />;
}
