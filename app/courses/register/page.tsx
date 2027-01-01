import type { Metadata } from "next";
import CourseRegistrationPage from "../../../src/views/CourseRegistrationPage";
import JsonLd from "../../../src/components/JsonLd";
import { breadcrumbJsonLd, buildPageMetadata } from "../../../src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Course Registration",
  description: "Register for one or two courses currently open at ONLINE.",
  path: "/courses/register",
});

export default async function CoursesRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  const { course } = await searchParams;
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Courses", path: "/courses" },
          { name: "Course Registration", path: "/courses/register" },
        ])}
      />
      <CourseRegistrationPage courseId={course} />
    </>
  );
}
