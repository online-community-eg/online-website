import type { Metadata } from "next";
import Courses from "../../../src/views/Courses";

export const metadata: Metadata = {
  title: "Course",
};

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Courses id={decodeURIComponent(id)} />;
}
