import type { Metadata } from "next";
import StudentApplicationPage from "../../../src/views/StudentApplicationPage";

export const metadata: Metadata = {
  title: "Join as a Learner",
};

export default function ApplyStudentPage() {
  return <StudentApplicationPage />;
}
