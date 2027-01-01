import type { Metadata } from "next";
import News from "../../src/views/News";

export const metadata: Metadata = {
  title: "News",
};

export default function NewsPage() {
  return <News />;
}
