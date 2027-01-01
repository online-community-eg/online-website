import type {
  CommitteeOperationalStatus,
  CommitteeRecord,
  CommitteeRecruitmentStatus,
  LocalizedText,
} from "../../shared/committees.ts";
import { isSafeHttpsUrl, type Locale } from "../validation/schemas.ts";
import { buildPublicMediaDescriptor } from "./media.ts";
import type {
  NotionPageObject,
  NotionPropertyValue,
  PublicCourseItem,
  PublicEventItem,
  PublicInstructorItem,
  PublicNewsItem,
} from "./types.ts";

/* ------------------------------------------------------------------ */
/* Low-level Notion property readers                                  */
/* ------------------------------------------------------------------ */

function readText(prop: NotionPropertyValue | undefined): string {
  if (!prop) return "";
  if (prop.type === "title" && Array.isArray(prop.title)) {
    return prop.title
      .map((item) => item.plain_text ?? "")
      .join("")
      .trim();
  }
  if (prop.type === "rich_text" && Array.isArray(prop.rich_text)) {
    return prop.rich_text
      .map((item) => item.plain_text ?? "")
      .join("")
      .trim();
  }
  if (prop.type === "select") return prop.select?.name?.trim() ?? "";
  if (prop.type === "status") return prop.status?.name?.trim() ?? "";
  if (prop.type === "url") return prop.url?.trim() ?? "";
  if (prop.type === "email") return prop.email?.trim() ?? "";
  if (prop.type === "phone_number") return prop.phone_number?.trim() ?? "";
  return "";
}

function readCheckbox(prop: NotionPropertyValue | undefined): boolean {
  return prop?.type === "checkbox" && prop.checkbox === true;
}

function readNumber(prop: NotionPropertyValue | undefined): number | undefined {
  return prop?.type === "number" && typeof prop.number === "number" && Number.isFinite(prop.number)
    ? prop.number
    : undefined;
}

function readMultiSelect(prop: NotionPropertyValue | undefined): string[] {
  if (!prop || prop.type !== "multi_select" || !Array.isArray(prop.multi_select)) return [];
  return prop.multi_select.map((opt) => (opt.name ?? "").trim()).filter(Boolean);
}

function readList(prop: NotionPropertyValue | undefined): string[] {
  if (!prop) return [];
  if (prop.type === "multi_select") return readMultiSelect(prop);
  const text = readText(prop);
  if (!text) return [];
  return text
    .split(/\r?\n+/)
    .map((line) => line.replace(/^[-*•\u2022]\s*/, "").trim())
    .filter(Boolean);
}

function toParagraphs(raw: string): string[] {
  return raw
    .split(/\r?\n{2,}|\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function pickText(locale: Locale, preferred: string, fallback: string, neutral = ""): string {
  return preferred.trim() || fallback.trim() || neutral.trim();
}

function slugifyFallback(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "").toLowerCase();
}

/* ------------------------------------------------------------------ */
/* Verified schema: PR & Content (NOTION_DS_NEWS)                     */
/* ------------------------------------------------------------------ */

export function isPublishedWebsiteNews(page: NotionPageObject): boolean {
  const props = page.properties;
  if (!props || page.archived || page.in_trash) return false;
  const status = readText(props["Status"]);
  const channels = readMultiSelect(props["Channel"]);
  return status === "Published" && channels.includes("Website");
}

export function mapNewsPage(page: NotionPageObject, locale: Locale): PublicNewsItem | null {
  if (!isPublishedWebsiteNews(page)) return null;
  const props = page.properties ?? {};
  const title = readText(props["Content Title"]);
  if (!title) return null;

  const excerptEn = readText(props["Excerpt English"]);
  const excerptAr = readText(props["Excerpt Arabic"]);
  const copyEn = readText(props["Copy English"]);
  const copyAr = readText(props["Copy Arabic"]);
  const slugRaw = readText(props["Website Slug"]);
  const slug = slugRaw && /^[a-zA-Z0-9_-]+$/.test(slugRaw) ? slugRaw : slugifyFallback(page.id);
  const publishedAt =
    props["Publish Date"]?.type === "date" && props["Publish Date"].date?.start
      ? props["Publish Date"].date.start
      : (page.created_time ?? "");

  return {
    id: page.id,
    slug,
    title,
    excerpt:
      locale === "ar"
        ? pickText(locale, excerptAr, excerptEn)
        : pickText(locale, excerptEn, excerptAr),
    body: toParagraphs(
      locale === "ar" ? pickText(locale, copyAr, copyEn) : pickText(locale, copyEn, copyAr),
    ),
    category: readText(props["Content Type"]) || (locale === "ar" ? "أخبار" : "News"),
    publishedAt,
    featured: readCheckbox(props["Featured"]),
    cover: buildPublicMediaDescriptor("news", page.id, props["Media"], title, {
      width: 1200,
      height: 675,
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Verified schema: Events (NOTION_DS_EVENTS)                         */
/* ------------------------------------------------------------------ */

export function isPublicWebsiteEvent(page: NotionPageObject): boolean {
  const props = page.properties;
  if (!props || page.archived || page.in_trash) return false;
  return readCheckbox(props["Public Event"]) && readText(props["Status"]) !== "Cancelled";
}

export function isUpcomingEventPage(page: NotionPageObject, nowMs = Date.now()): boolean {
  const props = page.properties ?? {};
  const status = readText(props["Status"]);
  if (status === "Completed") return false;
  const endStr =
    props["End"]?.type === "date" ? (props["End"].date?.start ?? undefined) : undefined;
  const startStr =
    props["Start"]?.type === "date" ? (props["Start"].date?.start ?? undefined) : undefined;
  const refTime = Date.parse(endStr ?? startStr ?? "");
  return Number.isFinite(refTime) && refTime >= nowMs;
}

export function mapEventPage(page: NotionPageObject, locale: Locale): PublicEventItem | null {
  if (!isPublicWebsiteEvent(page)) return null;
  const props = page.properties ?? {};
  const fallbackTitle = readText(props["Event"]);
  const title =
    locale === "ar"
      ? pickText(
          locale,
          readText(props["Event Title Arabic"]),
          readText(props["Event Title English"]),
          fallbackTitle,
        )
      : pickText(
          locale,
          readText(props["Event Title English"]),
          readText(props["Event Title Arabic"]),
          fallbackTitle,
        );
  if (!title) return null;

  const startStr = props["Start"]?.type === "date" ? (props["Start"].date?.start ?? "") : "";
  if (!startStr) return null;

  const endStr =
    props["End"]?.type === "date" && props["End"].date?.start ? props["End"].date.start : undefined;
  const neutralDesc = readText(props["Description"]);
  const desc =
    locale === "ar"
      ? pickText(
          locale,
          readText(props["Description Arabic"]),
          readText(props["Description English"]),
          neutralDesc,
        )
      : pickText(
          locale,
          readText(props["Description English"]),
          readText(props["Description Arabic"]),
          neutralDesc,
        );
  const paragraphs = toParagraphs(desc);
  const regUrlRaw = readText(props["Registration URL"]);

  return {
    id: page.id,
    title,
    summary: paragraphs[0] ?? "",
    description: paragraphs,
    category: readText(props["Type"]) || (locale === "ar" ? "فعالية" : "Event"),
    startsAt: startStr,
    endsAt: endStr,
    location: readText(props["Location"]) || undefined,
    cover: buildPublicMediaDescriptor("events", page.id, props["Cover"], title, {
      width: 1200,
      height: 675,
    }),
    registrationUrl: isSafeHttpsUrl(regUrlRaw) ? regUrlRaw : undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Verified schema: Courses (NOTION_DS_COURSES)                       */
/* ------------------------------------------------------------------ */

export function isOpenCoursePage(
  page: NotionPageObject,
  enrolledCount?: number,
): { open: boolean; seatsRemaining?: number } {
  const props = page.properties;
  if (!props || page.archived || page.in_trash) return { open: false };
  const publicListing = readCheckbox(props["Public Listing"]);
  const status = readText(props["Status"]);
  if (!publicListing || status !== "Registration Open") return { open: false };
  const capacity = readNumber(props["Capacity"]);
  if (capacity == null) return { open: true };
  if (enrolledCount == null) return { open: capacity > 0, seatsRemaining: undefined };
  const remaining = Math.max(0, capacity - enrolledCount);
  return { open: remaining > 0, seatsRemaining: remaining };
}

function readLearningOutcomes(prop: NotionPropertyValue | undefined): string[] {
  const text = readText(prop);
  if (!text) return [];
  return text
    .split(/[;\r\n]+/)
    .map((item) => item.replace(/^[-*•\u2022]\s*/, "").replace(/\.\s*$/, "").trim())
    .filter(Boolean);
}

export function mapCoursePage(
  page: NotionPageObject,
  enrolledCount?: number,
): PublicCourseItem | null {
  const eligibility = isOpenCoursePage(page, enrolledCount);
  if (!eligibility.open) return null;
  const props = page.properties ?? {};
  const title = readText(props["Course"]);
  if (!title) return null;

  const descriptionText = readText(props["Description"]);
  const paragraphs = toParagraphs(descriptionText);
  const startDate =
    props["Start Date"]?.type === "date"
      ? (props["Start Date"].date?.start ?? undefined)
      : undefined;
  const endDate =
    props["End Date"]?.type === "date" ? (props["End Date"].date?.start ?? undefined) : undefined;
  const schedule = startDate ? (endDate ? `${startDate} – ${endDate}` : startDate) : undefined;

  return {
    id: page.id,
    title,
    summary: paragraphs[0] ?? "",
    description: paragraphs,
    outcomes: readLearningOutcomes(props["What You'll Learn"]),
    category: readText(props["Category"]) || "General",
    level: readText(props["Level"]) || "All levels",
    delivery: readText(props["Delivery"]) || "TBA",
    schedule,
    capacity: readNumber(props["Capacity"]),
    seatsRemaining: eligibility.seatsRemaining,
    cover: buildPublicMediaDescriptor("courses", page.id, props["Thumbnail"], title, {
      width: 1200,
      height: 675,
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Verified schema: Instructors (NOTION_DS_INSTRUCTORS)               */
/* Never reads Email, Phone, Hourly Rate, Internal Notes, etc.        */
/* ------------------------------------------------------------------ */

export function isPublicInstructorPage(page: NotionPageObject): boolean {
  const props = page.properties;
  if (!props || page.archived || page.in_trash) return false;
  return readCheckbox(props["Public Profile"]) && readText(props["Instructor Status"]) === "Active";
}

export function mapInstructorPage(
  page: NotionPageObject,
  locale: Locale,
): PublicInstructorItem | null {
  if (!isPublicInstructorPage(page)) return null;
  const props = page.properties ?? {};
  const name =
    readText(props["Name"]) ||
    [readText(props["First Name"]), readText(props["Last Name"])]
      .filter(Boolean)
      .join(" ")
      .trim();
  if (!name) return null;
  const specializations = readMultiSelect(props["Specialization"]);
  const linkedinRaw = readText(props["LinkedIn Profile"]);
  const githubRaw = readText(props["GitHub"]);
  const portfolioRaw = readText(props["Portfolio / Personal Website"]);
  return {
    id: page.id,
    name,
    role:
      specializations.length > 0
        ? specializations.join(" · ")
        : locale === "ar"
          ? "مدرّب"
          : "Instructor",
    specializations,
    bio: readText(props["Bio"]),
    photo: buildPublicMediaDescriptor("instructors", page.id, props["Photo"], name, {
      width: 480,
      height: 480,
    }),
    linkedinUrl: isSafeHttpsUrl(linkedinRaw) ? linkedinRaw : undefined,
    githubUrl: isSafeHttpsUrl(githubRaw) ? githubRaw : undefined,
    portfolioUrl: isSafeHttpsUrl(portfolioRaw) ? portfolioRaw : undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Verified schema: ONLINE Committees & Tracks (COMMITTEES)           */
/* Read directly from Notion using the live verified property names.  */
/* ------------------------------------------------------------------ */

export const COMMITTEE_QUERY_PROPERTIES = [
  "Track",
  "English Name",
  "Arabic Name",
  "Short Description English",
  "Short Description Arabic",
  "Full Description English",
  "Full Description Arabic",
  "Responsibilities English",
  "Responsibilities Arabic",
  "Skills English",
  "Skills Arabic",
  "Activities English",
  "Activities Arabic",
  "Operational Status",
  "Student Recruitment Open",
  "Public Website Listing",
  "Instructor Form Listing",
  "Sort Order",
] as const;

export const NEWS_QUERY_PROPERTIES = [
  "Content Title",
  "Status",
  "Channel",
  "Excerpt English",
  "Excerpt Arabic",
  "Copy English",
  "Copy Arabic",
  "Content Type",
  "Website Slug",
  "Publish Date",
  "Featured",
  "Media",
] as const;

export const EVENT_QUERY_PROPERTIES = [
  "Event",
  "Event Title English",
  "Event Title Arabic",
  "Description",
  "Description English",
  "Description Arabic",
  "Start",
  "End",
  "Location",
  "Cover",
  "Registration URL",
  "Capacity",
  "Public Event",
  "Type",
  "Status",
] as const;

export const COURSE_QUERY_PROPERTIES = [
  "Course",
  "Description",
  "What You'll Learn",
  "Status",
  "Level",
  "Delivery",
  "Category",
  "Start Date",
  "End Date",
  "Public Listing",
  "Thumbnail",
] as const;

export const INSTRUCTOR_QUERY_PROPERTIES = [
  "Name",
  "First Name",
  "Last Name",
  "Bio",
  "Specialization",
  "Instructor Status",
  "Public Profile",
  "Photo",
  "LinkedIn Profile",
  "GitHub",
  "Portfolio / Personal Website",
] as const;

function readLocalizedTextPair(
  props: Record<string, NotionPropertyValue>,
  enProp: string,
  arProp: string,
  fallbackProp?: string,
): LocalizedText {
  const fallback = fallbackProp ? readText(props[fallbackProp]) : "";
  return {
    en: readText(props[enProp]) || fallback,
    ar: readText(props[arProp]) || fallback,
  };
}

function readLocalizedListPair(
  props: Record<string, NotionPropertyValue>,
  enProp: string,
  arProp: string,
): LocalizedText[] {
  const enItems = readList(props[enProp]);
  const arItems = readList(props[arProp]);
  const len = Math.max(enItems.length, arItems.length);
  const out: LocalizedText[] = [];
  for (let i = 0; i < len; i++) {
    const en = enItems[i] ?? "";
    const ar = arItems[i] ?? "";
    if (en || ar) out.push({ en, ar });
  }
  return out;
}

export function normalizeOperationalStatus(raw: string): CommitteeOperationalStatus {
  const value = raw.trim().toLowerCase();
  if (value === "active") return "active";
  if (value === "inactive" || value === "paused" || value === "archived") return "inactive";
  return "unknown";
}

export function normalizeRecruitmentStatus(
  prop: NotionPropertyValue | undefined,
): CommitteeRecruitmentStatus {
  if (!prop) return "unknown";
  if (prop.type === "checkbox") return prop.checkbox === true ? "open" : "closed";
  const value = readText(prop).trim().toLowerCase();
  if (value === "open" || value === "recruiting" || value === "accepting applications")
    return "open";
  if (value === "closed" || value === "paused" || value === "not recruiting") return "closed";
  return "unknown";
}

export function mapCommitteePage(page: NotionPageObject): CommitteeRecord | null {
  if (!page || page.archived || page.in_trash || !page.properties) return null;
  const props = page.properties;
  const name = readLocalizedTextPair(props, "English Name", "Arabic Name", "Track");
  if (!name.en && !name.ar) return null;

  return {
    id: page.id,
    name,
    shortDescription: readLocalizedTextPair(
      props,
      "Short Description English",
      "Short Description Arabic",
    ),
    fullDescription: readLocalizedTextPair(
      props,
      "Full Description English",
      "Full Description Arabic",
    ),
    responsibilities: readLocalizedListPair(
      props,
      "Responsibilities English",
      "Responsibilities Arabic",
    ),
    requiredSkills: readLocalizedListPair(props, "Skills English", "Skills Arabic"),
    activities: readLocalizedListPair(props, "Activities English", "Activities Arabic"),
    operationalStatus: normalizeOperationalStatus(readText(props["Operational Status"])),
    studentRecruitmentStatus: normalizeRecruitmentStatus(props["Student Recruitment Open"]),
    publicListing: readCheckbox(props["Public Website Listing"]),
    instructorFormListing: readCheckbox(props["Instructor Form Listing"]),
    sortOrder: readNumber(props["Sort Order"]) ?? Number.MAX_SAFE_INTEGER,
  };
}
