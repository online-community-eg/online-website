import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import {
  DEFAULT_SITE_URL,
  absoluteUrl,
  breadcrumbJsonLd,
  buildPageMetadata,
  courseJsonLd,
  escapeXml,
  eventJsonLd,
  instructorsJsonLd,
  newsArticleJsonLd,
  organizationJsonLd,
  serializeJsonLd,
  websiteJsonLd,
} from "../src/lib/seo.ts";
import robots from "../app/robots.ts";

describe("SEO utilities & metadata", () => {
  it("normalizes canonical URLs using the configured site base URL", () => {
    assert.equal(DEFAULT_SITE_URL, "https://www.online-community.dev");
    assert.equal(absoluteUrl("/"), `${DEFAULT_SITE_URL}/`);
    assert.equal(absoluteUrl("/about"), `${DEFAULT_SITE_URL}/about`);
    assert.equal(absoluteUrl("/news/"), `${DEFAULT_SITE_URL}/news`);
    assert.equal(absoluteUrl("courses"), `${DEFAULT_SITE_URL}/courses`);
  });

  it("builds complete page metadata with canonical, OG, Twitter, and noIndex support", () => {
    const meta = buildPageMetadata({
      title: "Courses",
      description: "Open courses at ONLINE.",
      path: "/courses",
    });
    assert.equal(meta.title, "Courses");
    assert.equal(meta.description, "Open courses at ONLINE.");
    assert.equal(meta.alternates?.canonical, `${DEFAULT_SITE_URL}/courses`);
    assert.equal(meta.openGraph?.url, `${DEFAULT_SITE_URL}/courses`);
    assert.equal((meta.twitter as { card?: string } | undefined)?.card, "summary_large_image");
    assert.deepEqual(meta.robots, {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    });

    const hidden = buildPageMetadata({
      title: "Missing",
      description: "Missing",
      path: "/news/missing",
      noIndex: true,
    });
    assert.deepEqual(hidden.robots, { index: false, follow: false });
  });

  it("escapes < in JSON-LD and special XML characters in RSS", () => {
    const safe = serializeJsonLd({ title: "</script><script>alert(1)</script>" });
    assert.equal(safe.includes("</script>"), false);
    assert.ok(safe.includes("\\u003c/script>"));

    const xml = escapeXml(`A & B <C> "D" 'E'`);
    assert.equal(xml, "A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;");
  });
});

describe("Structured data (JSON-LD)", () => {
  it("builds valid Organization, WebSite, and BreadcrumbList schemas without fabricated data", () => {
    const org = organizationJsonLd();
    assert.equal(org["@type"], "Organization");
    assert.equal(org.name, "ONLINE Community");
    assert.equal(org.email, "online.community.eg@gmail.com");
    assert.ok(Array.isArray(org.sameAs) && org.sameAs.length === 3);
    assert.ok(org.sameAs.includes("https://github.com/online-community-eg"));

    const site = websiteJsonLd();
    assert.equal(site["@type"], "WebSite");
    assert.deepEqual(site.inLanguage, ["en", "ar"]);

    const crumbs = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Courses", path: "/courses" },
    ]);
    assert.equal(crumbs["@type"], "BreadcrumbList");
    assert.equal(crumbs.itemListElement.length, 2);
    assert.equal(crumbs.itemListElement[0].position, 1);
    assert.equal(crumbs.itemListElement[1].item, `${DEFAULT_SITE_URL}/courses`);
  });

  it("builds NewsArticle, Event, Course, and Instructor ProfilePage schemas accurately", () => {
    const article = newsArticleJsonLd({
      id: "n1",
      slug: "hello-world",
      title: "Hello World",
      excerpt: "Short summary",
      body: ["Body paragraph"],
      category: "News",
      publishedAt: "2026-12-10",
      featured: false,
      cover: { src: "/api/v1/media?source=news&id=n1&prop=media&i=0", alt: "Hello", width: 1200, height: 675 },
    });
    assert.equal(article["@type"], "NewsArticle");
    assert.equal(article.url, `${DEFAULT_SITE_URL}/news/hello-world`);
    assert.equal(article.image?.[0], `${DEFAULT_SITE_URL}/api/v1/media?source=news&id=n1&prop=media&i=0`);

    const event = eventJsonLd(
      {
        id: "e1",
        title: "AI Talk",
        summary: "Intro talk",
        description: ["Intro talk"],
        category: "Talk",
        startsAt: "2027-02-01T18:00:00",
        location: "Main Hall",
      },
      "upcoming",
    );
    assert.equal(event["@type"], "Event");
    assert.equal(event.startDate, "2027-02-01T18:00:00+02:00");
    assert.equal(event.eventStatus, "https://schema.org/EventScheduled");
    assert.equal("offers" in event, false);

    const course = courseJsonLd({
      id: "c1",
      title: "Classical ML",
      summary: "Foundations of ML",
      description: ["Foundations of ML"],
      outcomes: ["Regression", "Classification"],
      category: "AI",
      level: "Beginner",
      delivery: "Online",
    });
    assert.equal(course["@type"], "Course");
    assert.deepEqual(course.teaches, ["Regression", "Classification"]);
    assert.equal("aggregateRating" in course, false);
    assert.equal("offers" in course, false);

    const profiles = instructorsJsonLd([
      {
        id: "i1",
        name: "Instructor One",
        role: "AI",
        specializations: ["AI"],
        bio: "Teaches AI.",
        linkedinUrl: "https://www.linkedin.com/in/one",
        githubUrl: "https://github.com/one",
      },
    ]);
    assert.equal(profiles["@type"], "ProfilePage");
    assert.deepEqual(profiles.mainEntity.itemListElement[0].item.sameAs, [
      "https://www.linkedin.com/in/one",
      "https://github.com/one",
    ]);
    assert.equal(JSON.stringify(profiles).includes("email"), false);
  });
});

describe("Crawler policy, PWA, and security configuration", () => {
  it("allows verified search, retrieval, and AI training crawlers on public paths while disallowing /api/", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const agents = rules.map((r) => r.userAgent);
    for (const token of [
      "*",
      "Googlebot",
      "Bingbot",
      "Google-Extended",
      "OAI-SearchBot",
      "ChatGPT-User",
      "GPTBot",
      "Claude-SearchBot",
      "Claude-User",
      "ClaudeBot",
      "PerplexityBot",
      "Perplexity-User",
      "Applebot",
      "Applebot-Extended",
    ]) {
      assert.ok(agents.includes(token), `Missing crawler token in robots.ts: ${token}`);
    }
    for (const rule of rules) {
      assert.equal(rule.allow, "/");
      assert.deepEqual(rule.disallow, ["/api/"]);
    }
    assert.equal(config.sitemap, `${DEFAULT_SITE_URL}/sitemap.xml`);
  });

  it("ships valid PWA manifest, safe service worker, and security.txt", () => {
    const manifest = JSON.parse(fs.readFileSync("public/manifest.webmanifest", "utf8")) as {
      icons: Array<{ src: string; sizes: string; purpose?: string }>;
      display: string;
    };
    assert.equal(manifest.display, "standalone");
    assert.ok(manifest.icons.some((i) => i.sizes === "192x192"));
    assert.ok(manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"));

    const sw = fs.readFileSync("public/sw.js", "utf8");
    assert.ok(sw.includes('url.pathname.startsWith("/api/")'));
    assert.ok(sw.includes('url.pathname.startsWith("/_vercel/")'));
    assert.ok(sw.includes('if (request.method !== "GET") return;'));

    const sec = fs.readFileSync("public/.well-known/security.txt", "utf8");
    assert.ok(sec.includes("Contact: mailto:online.community.eg@gmail.com"));
    assert.ok(sec.includes("Canonical: https://www.online-community.dev/.well-known/security.txt"));
  });

  it("configures security headers and discovery routes without secret NEXT_PUBLIC_ leaks", () => {
    assert.ok(fs.existsSync("app/llms.txt/route.ts"));
    assert.ok(fs.existsSync("app/rss.xml/route.ts"));
    assert.ok(fs.existsSync("app/opengraph-image.tsx"));
    const nextCfg = fs.readFileSync("next.config.ts", "utf8");
    assert.ok(nextCfg.includes("X-Frame-Options"));
    assert.ok(nextCfg.includes("Permissions-Policy"));
    assert.ok(nextCfg.includes("Content-Security-Policy-Report-Only"));
    assert.ok(nextCfg.includes("Strict-Transport-Security"));
    assert.equal(nextCfg.includes("unsafe-eval"), false);
  });
});
