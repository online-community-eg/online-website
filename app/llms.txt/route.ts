import { siteConfig } from "../../src/config/site";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, absoluteUrl } from "../../src/lib/seo";
import {
  getSeoCourses,
  getSeoEvents,
  getSeoInstructors,
  getSeoNewsList,
} from "../../src/lib/seo-data";

export const revalidate = 300;

/** Supplementary discovery document describing ONLINE's public resources for AI systems. */
export async function GET(): Promise<Response> {
  const [news, upcomingEvents, courses, instructors] = await Promise.all([
    getSeoNewsList(1, 20),
    getSeoEvents("upcoming"),
    getSeoCourses(),
    getSeoInstructors(),
  ]);

  const lines: string[] = [
    `# ${SITE_NAME} — ${SITE_TAGLINE}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "ONLINE is a student-led technology, research, and learning community founded at the Faculty of Computers and Artificial Intelligence, Capital University (Cairo, Egypt), expanding across Egypt through accessible learning, mentorship, research, and collaborative projects.",
    "",
    "## Core Public Pages",
    `- [Home](${absoluteUrl("/")}): Community overview, committees, latest news, upcoming events, and open courses.`,
    `- [About](${absoluteUrl("/about")}): Story, mission, vision, values, activities, and committees.`,
    `- [News & Media](${absoluteUrl("/news")}): Published articles and community updates.`,
    `- [Events](${absoluteUrl("/events")}): Public workshops, talks, and community archive.`,
    `- [Courses](${absoluteUrl("/courses")}): Courses currently open for registration.`,
    `- [Instructors](${absoluteUrl("/instructors")}): Public approved instructor profiles and committees.`,
    `- [Partnerships](${absoluteUrl("/partnerships")}): Collaboration opportunities for organizations and research groups.`,
    `- [Contact](${absoluteUrl("/contact")}): Official email and social channels.`,
    `- [Apply as a Member](${absoluteUrl("/apply/member")}): Public information about joining ONLINE.`,
    `- [Course Registration](${absoluteUrl("/courses/register")}): Registration for open courses.`,
    "",
  ];

  if (courses.length > 0) {
    lines.push("## Open Courses");
    for (const c of courses) {
      lines.push(`- [${c.title}](${absoluteUrl(`/courses/${encodeURIComponent(c.id)}`)}): ${c.summary || c.category}`);
    }
    lines.push("");
  }

  if (upcomingEvents.length > 0) {
    lines.push("## Upcoming Public Events");
    for (const e of upcomingEvents) {
      lines.push(`- [${e.title}](${absoluteUrl(`/events/${encodeURIComponent(e.id)}`)}): ${e.startsAt}${e.location ? ` — ${e.location}` : ""}`);
    }
    lines.push("");
  }

  if (news.items.length > 0) {
    lines.push("## Published News");
    for (const a of news.items) {
      lines.push(`- [${a.title}](${absoluteUrl(`/news/${encodeURIComponent(a.slug)}`)}): ${a.excerpt || a.category}`);
    }
    lines.push("");
  }

  if (instructors.length > 0) {
    lines.push("## Public Instructors");
    for (const i of instructors) {
      lines.push(`- ${i.name} — ${i.role}`);
    }
    lines.push("");
  }

  lines.push(
    "## Feeds & Machine-Readable Endpoints",
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    `- [RSS Feed](${absoluteUrl("/rss.xml")})`,
    `- [Public Home JSON](${absoluteUrl("/api/v1/home?lang=en")})`,
    `- [Public News JSON](${absoluteUrl("/api/v1/news?lang=en")})`,
    `- [Public Events JSON](${absoluteUrl("/api/v1/events?scope=upcoming&lang=en")})`,
    `- [Open Courses JSON](${absoluteUrl("/api/v1/courses/open-for-registration?lang=en")})`,
    `- [Public Instructors JSON](${absoluteUrl("/api/v1/instructors?lang=en")})`,
    "",
    "## Contact & Official Profiles",
    `- Email: ${siteConfig.contactEmail}`,
    ...(siteConfig.social.linkedin ? [`- LinkedIn: ${siteConfig.social.linkedin}`] : []),
    ...(siteConfig.social.github ? [`- GitHub: ${siteConfig.social.github}`] : []),
    ...(siteConfig.social.facebook ? [`- Facebook: ${siteConfig.social.facebook}`] : []),
    "",
    "## Privacy",
    "Private member records, student records, application submissions, CVs, and internal notes are strictly excluded from all public pages, feeds, and API endpoints.",
    "",
  );

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
