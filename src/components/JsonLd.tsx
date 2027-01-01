import { serializeJsonLd } from "../lib/seo";

/** Renders XSS-safe JSON-LD structured data per official Next.js guidance. */
export default function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
