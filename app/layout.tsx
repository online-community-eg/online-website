import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../src/index.css";
import AppShell from "../src/components/AppShell";

const SITE_DESCRIPTION =
  "Student-led technology, research and learning community at the Faculty of Computers and Artificial Intelligence, Capital University.";

export const metadata: Metadata = {
  title: {
    default: "ONLINE — Learn. Build. Connect.",
    template: "%s | ONLINE",
  },
  description: SITE_DESCRIPTION,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon-64.png", type: "image/png" }],
    apple: [{ url: "/icon-192.png", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    title: "ONLINE — Learn. Build. Connect.",
    description: SITE_DESCRIPTION,
    siteName: "ONLINE",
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
        <AppShell>{children}</AppShell>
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
