/**
 * Independent contract for the ONLINE Member Application Form.
 * Destination: `DS_HR_PIPELINE` via `FORM_INTAKE`.
 */

export const MEMBER_FACULTY_OPTIONS = [
  "Faculty of Computers and Artificial Intelligence",
  "Faculty of Engineering",
  "Faculty of Science",
  "Other",
] as const;

export const MEMBER_UNIVERSITY_OPTIONS = [
  "Capital University",
  "Helwan National University",
  "Cairo University",
  "Ain Shams University",
  "Other",
] as const;

export const MEMBER_ACADEMIC_STATUS_OPTIONS = [
  "Level 1",
  "Level 2",
  "Level 3",
  "Level 4",
  "Graduate",
] as const;

export const MEMBER_DEPARTMENT_OPTIONS = [
  "Computer Science (CS)",
  "Artificial Intelligence (AI)",
  "Information Systems (IS)",
  "Information Technology (IT)",
  "Software Engineering (SE)",
  "Other",
] as const;

export const MEMBER_PRIMARY_TRACK_OPTIONS = [
  "Classical Machine Learning",
  "Deep Learning",
  "Computer Vision",
  "Agentic AI",
  "Data Science",
  "Data Analysis",
  "Software Engineering",
  "System Design",
  "Backend Development",
  "Frontend Development",
  "Full Stack Development",
  "Mobile App Development",
  "Cloud Computing",
  "DevOps",
  "Cybersecurity",
  "Other",
] as const;

export type MemberFacultyOption = (typeof MEMBER_FACULTY_OPTIONS)[number];
export type MemberUniversityOption = (typeof MEMBER_UNIVERSITY_OPTIONS)[number];
export type MemberAcademicStatusOption = (typeof MEMBER_ACADEMIC_STATUS_OPTIONS)[number];
export type MemberDepartmentOption = (typeof MEMBER_DEPARTMENT_OPTIONS)[number];
export type MemberPrimaryTrackOption = (typeof MEMBER_PRIMARY_TRACK_OPTIONS)[number];

/** Exact case-sensitive Notion property names for HR Pipeline. */
export const HR_PIPELINE_PROPERTIES = {
  title: "Applicant",
  firstName: "First Name",
  lastName: "Last Name",
  whatsappNumber: "WhatsApp Number",
  email: "Email",
  faculty: "Faculty",
  facultyOther: "Faculty Other",
  university: "University",
  universityOther: "University Other",
  academicStatus: "Academic Status / Year",
  department: "Department / Major",
  departmentOther: "Department / Major Other",
  linkedinProfile: "LinkedIn Profile",
  github: "GitHub",
  portfolio: "Portfolio / Personal Website",
  resume: "Resume / CV Upload",
  primaryTrack: "Primary Track Applying For",
  primaryTrackOther: "Primary Track Other",
  coreTechStack: "Core Tech Stack & Tools",
  topProjects: "Top 1–2 Projects",
  additionalComments: "Additional Comments",
  dataConsent: "Data Consent",
} as const;

export const MEMBER_DRAFT_STORAGE_KEY = "online:draft:member:v1";
export const MEMBER_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MEMBER_MAX_CV_BYTES = 5 * 1024 * 1024;

export interface MemberDraftValues {
  firstName: string;
  lastName: string;
  whatsappNumber: string;
  email: string;
  faculty: string;
  facultyOther: string;
  university: string;
  universityOther: string;
  academicStatus: string;
  department: string;
  departmentOther: string;
  linkedinProfile: string;
  github: string;
  portfolio: string;
  primaryTrack: string;
  primaryTrackOther: string;
  coreTechStack: string;
  topProjects: string;
  additionalComments: string;
}

export const EMPTY_MEMBER_DRAFT: MemberDraftValues = {
  firstName: "",
  lastName: "",
  whatsappNumber: "",
  email: "",
  faculty: "",
  facultyOther: "",
  university: "",
  universityOther: "",
  academicStatus: "",
  department: "",
  departmentOther: "",
  linkedinProfile: "",
  github: "",
  portfolio: "",
  primaryTrack: "",
  primaryTrackOther: "",
  coreTechStack: "",
  topProjects: "",
  additionalComments: "",
};

const ARABIC_INDIC_RE = /[٠-٩]/g;

export function composeMemberApplicantName(firstName: string | undefined, lastName: string): string {
  const first = (firstName ?? "").trim();
  const last = lastName.trim();
  return first ? `${first} ${last}` : last;
}

export function normalizeMemberDigits(value: string): string {
  return value.replace(ARABIC_INDIC_RE, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function normalizeMemberWebUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https:\/\//i.test(trimmed)) {
    return null;
  }
  const candidate = /^https:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") return null;
    if (!parsed.hostname || !parsed.hostname.includes(".")) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeMemberLinkedInUrl(raw: string): string | null {
  const normalized = normalizeMemberWebUrl(raw);
  if (!normalized) return null;
  const parsed = new URL(normalized);
  const host = parsed.hostname.toLowerCase();
  if (host !== "linkedin.com" && !host.endsWith(".linkedin.com")) return null;
  if (!/^\/(?:in|pub|company)\/[^/]+/i.test(parsed.pathname)) return null;
  return normalized;
}

export function normalizeMemberGitHubUrl(raw: string): string | null {
  const normalized = normalizeMemberWebUrl(raw);
  if (!normalized) return null;
  const parsed = new URL(normalized);
  const host = parsed.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") return null;
  if (!/^\/[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\/.*)?$/.test(parsed.pathname)) return null;
  return normalized;
}

export function isValidMemberEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidMemberWhatsapp(value: string): boolean {
  return /^\+?\d{8,15}$/.test(normalizeMemberDigits(value).replace(/[\s()-]/g, ""));
}

export function isMemberOption<T extends string>(options: readonly T[], value: string): value is T {
  return (options as readonly string[]).includes(value);
}
