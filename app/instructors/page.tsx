import type { Metadata } from "next";
import Instructors from "../../src/views/Instructors";

export const metadata: Metadata = {
  title: "Instructors",
};

export default function InstructorsPage() {
  return <Instructors />;
}
