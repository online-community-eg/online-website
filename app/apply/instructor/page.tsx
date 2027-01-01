import type { Metadata } from "next";
import InstructorApplicationPage from "../../../src/views/InstructorApplicationPage";

export const metadata: Metadata = {
  title: "Teach with ONLINE",
};

export default function ApplyInstructorPage() {
  return <InstructorApplicationPage />;
}
