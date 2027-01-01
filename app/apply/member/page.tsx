import type { Metadata } from "next";
import MemberApplicationPage from "../../../src/views/MemberApplicationPage";
import JsonLd from "../../../src/components/JsonLd";
import { breadcrumbJsonLd, buildPageMetadata } from "../../../src/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Apply as a Member",
  description:
    "Join ONLINE as a student member — learn about why to join, committees, recruitment steps, and the membership application.",
  path: "/apply/member",
});

export default function ApplyMemberPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Apply as a Member", path: "/apply/member" },
        ])}
      />
      <MemberApplicationPage />
    </>
  );
}
