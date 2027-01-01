import type { Metadata } from "next";
import Courses from "../../src/views/Courses";

export const metadata: Metadata = {
  title: "Courses",
};

export default function CoursesPage() {
  return <Courses />;
}
