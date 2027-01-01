import type { Metadata } from "next";
import Courses from "../../src/views/Courses";
import JsonLd from "../../src/components/JsonLd";
import { breadcrumbJsonLd, buildPageMetadata } from "../../src/lib/seo";
import { getSeoCourses } from "../../src/lib/seo-data";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "Courses",
  description: "Explore practical courses currently open for registration at ONLINE.",
  path: "/courses",
});

export default async function CoursesPage() {
  const initialCourses = await getSeoCourses();
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Courses", path: "/courses" },
        ])}
      />
      <Courses initialCourses={initialCourses} />
    </>
  );
}
