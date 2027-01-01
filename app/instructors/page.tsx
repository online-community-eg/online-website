import type { Metadata } from "next";
import Instructors from "../../src/views/Instructors";
import JsonLd from "../../src/components/JsonLd";
import { breadcrumbJsonLd, buildPageMetadata, instructorsJsonLd } from "../../src/lib/seo";
import { getSeoInstructors } from "../../src/lib/seo-data";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "Instructors",
  description: "Meet approved instructors teaching with ONLINE and explore community committees.",
  path: "/instructors",
});

export default async function InstructorsPage() {
  const initialInstructors = await getSeoInstructors();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Instructors", path: "/instructors" },
          ]),
          instructorsJsonLd(initialInstructors),
        ]}
      />
      <Instructors initialInstructors={initialInstructors} />
    </>
  );
}
