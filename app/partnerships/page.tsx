import type { Metadata } from "next";
import Partnerships from "../../src/views/Partnerships";
import JsonLd from "../../src/components/JsonLd";
import { breadcrumbJsonLd, buildPageMetadata } from "../../src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Partnerships",
  description:
    "Partner with ONLINE for workshops, mentorship, research collaboration, student challenges, and learning resources.",
  path: "/partnerships",
});

export default function PartnershipsPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Partnerships", path: "/partnerships" },
        ])}
      />
      <Partnerships />
    </>
  );
}
