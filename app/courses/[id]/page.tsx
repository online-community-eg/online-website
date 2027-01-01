import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Courses from "../../../src/views/Courses";
import JsonLd from "../../../src/components/JsonLd";
import {
  SITE_DESCRIPTION,
  breadcrumbJsonLd,
  buildPageMetadata,
  courseJsonLd,
} from "../../../src/lib/seo";
import { getSeoCourse } from "../../../src/lib/seo-data";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  const course = await getSeoCourse(decoded);
  if (!course) {
    return buildPageMetadata({
      title: "Course not found",
      description: SITE_DESCRIPTION,
      path: `/courses/${decoded}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: course.title,
    description: course.summary || course.description[0] || SITE_DESCRIPTION,
    path: `/courses/${encodeURIComponent(course.id)}`,
    image: course.cover?.src,
  });
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);
  const course = await getSeoCourse(decoded);
  if (!course) notFound();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Courses", path: "/courses" },
            { name: course.title, path: `/courses/${encodeURIComponent(course.id)}` },
          ]),
          courseJsonLd(course),
        ]}
      />
      <Courses id={decoded} initialCourse={course} />
    </>
  );
}
