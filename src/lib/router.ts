/**
 * Route builder for Next.js App Router path URLs.
 * Preserves the exact `href(...)` call signature used across ONLINE components.
 */
export function href(...segments: string[]): string {
  const [first = "", ...rest] = segments;
  if (!first || first === "home") return "/";
  const encoded = [first, ...rest].map((part) => encodeURIComponent(part));
  return `/${encoded.join("/")}`.replace(/\/+/g, "/").replace(/\/$/, "") || "/";
}

export type PageKey =
  | "home"
  | "about"
  | "news"
  | "events"
  | "courses"
  | "instructors"
  | "apply-student"
  | "apply-instructor"
  | "partnerships"
  | "contact"
  | "not-found";

/** Derives the active nav/page key from a Next.js pathname. */
export function pathnameToPageKey(pathname: string | null | undefined): PageKey {
  const clean = (pathname ?? "/").replace(/\/+$/, "") || "/";
  if (clean === "/") return "home";
  if (clean === "/about") return "about";
  if (clean === "/news" || clean.startsWith("/news/")) return "news";
  if (clean === "/events" || clean.startsWith("/events/")) return "events";
  if (clean === "/courses" || clean.startsWith("/courses/")) return "courses";
  if (clean === "/instructors") return "instructors";
  if (clean === "/apply/student") return "apply-student";
  if (clean === "/apply/instructor") return "apply-instructor";
  if (clean === "/partnerships") return "partnerships";
  if (clean === "/contact") return "contact";
  return "not-found";
}
