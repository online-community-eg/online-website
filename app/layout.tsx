import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "../src/index.css";
import AppShell from "../src/components/AppShell";
import JsonLd from "../src/components/JsonLd";
import {
  IS_PREVIEW_DEPLOY,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  absoluteUrl,
  organizationJsonLd,
  websiteJsonLd,
} from "../src/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: absoluteUrl("/"),
    types: {
      "application/rss+xml": absoluteUrl("/rss.xml"),
    },
  },
  robots: IS_PREVIEW_DEPLOY
    ? { index: false, follow: false }
    : { index: true, follow: true, googleBot: { index: true, follow: true } },
  icons: {
    icon: [{ url: "/icon-64.png", type: "image/png" }],
    apple: [{ url: "/icon-192.png", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    url: absoluteUrl("/"),
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    images: [{ url: absoluteUrl("/opengraph-image"), width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [absoluteUrl("/opengraph-image")],
  },
};

export const viewport: Viewport = {
  themeColor: "#0B2239",
  width: "device-width",
  initialScale: 1,
};

const LANG_INIT_SCRIPT = `
try {
  if (localStorage.getItem("online:lang") === "ar") {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
  }
} catch (e) {}
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_INIT_SCRIPT }} />
      </head>
      <body>
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        <AppShell>{children}</AppShell>
        <Analytics />
        <SpeedInsights />
        <noscript>
          <div
            style={{
              minHeight: "100vh",
              display: "grid",
              placeItems: "center",
              background: "#0b2239",
              color: "#fff",
              fontFamily: "system-ui, sans-serif",
              textAlign: "center",
              padding: "2rem",
            }}
          >
            <div>
              <p
                style={{
                  fontSize: "18vw",
                  fontWeight: 800,
                  lineHeight: 0.8,
                  letterSpacing: "-0.02em",
                  margin: 0,
                  color: "#eaf6fd",
                }}
              >
                ONLINE
              </p>
              <p style={{ margin: "2rem 0 0.5rem", fontSize: "1.25rem" }}>
                Learn. Build. Connect. · نتعلّم. نبني. نتواصل.
              </p>
              <p style={{ color: "#c3e3f7" }}>
                Please enable JavaScript to explore the site. · يرجى تفعيل JavaScript لتصفّح الموقع.
              </p>
              <p>
                <a style={{ color: "#4daae3" }} href="mailto:online.community.eg@gmail.com">
                  online.community.eg@gmail.com
                </a>
              </p>
            </div>
          </div>
        </noscript>
      </body>
    </html>
  );
}
