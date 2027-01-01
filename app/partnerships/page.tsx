import type { Metadata } from "next";
import Partnerships from "../../src/views/Partnerships";

export const metadata: Metadata = {
  title: "Partnerships",
};

export default function PartnershipsPage() {
  return <Partnerships />;
}
