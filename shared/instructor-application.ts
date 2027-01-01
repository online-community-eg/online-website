/**
 * Independent contract for the ONLINE Instructor Application Form.
 * Destination: `DS_INSTRUCTOR_APPLICATIONS` via `FORM_INTAKE`.
 */

export const INSTRUCTOR_FACULTY_OPTIONS = [
  "Faculty of Computers and Artificial Intelligence",
  "Faculty of Engineering",
  "Faculty of Science",
  "Other",
] as const;

export const INSTRUCTOR_UNIVERSITY_OPTIONS = [
  "Capital University",
  "Helwan National University",
  "Cairo University",
  "Ain Shams University",
  "Other",
] as const;

export const INSTRUCTOR_ACADEMIC_STATUS_OPTIONS = [
  "Level 1",
  "Level 2",
  "Level 3",
  "Level 4",
  "Graduate",
] as const;

export const INSTRUCTOR_DEPARTMENT_OPTIONS = [
  "Computer Science (CS)",
  "Artificial Intelligence (AI)",
  "Information Systems (IS)",
  "Information Technology (IT)",
  "Software Engineering (SE)",
  "Other",
] as const;

export const INSTRUCTOR_YES_NO_OPTIONS = ["Yes", "No"] as const;

export const INSTRUCTOR_DELIVERY_MODE_OPTIONS = [
  "Online",
  "Offline (On Workspace's)",
  "Both / Hybrid",
] as const;

export const INSTRUCTOR_WEEKLY_COMMITMENT_OPTIONS = [
  "2–4 hours/week",
  "4–6 hours/week",
  "6+ hours/week",
] as const;

export type InstructorFacultyOption = (typeof INSTRUCTOR_FACULTY_OPTIONS)[number];
export type InstructorUniversityOption = (typeof INSTRUCTOR_UNIVERSITY_OPTIONS)[number];
export type InstructorAcademicStatusOption = (typeof INSTRUCTOR_ACADEMIC_STATUS_OPTIONS)[number];
export type InstructorDepartmentOption = (typeof INSTRUCTOR_DEPARTMENT_OPTIONS)[number];
export type InstructorYesNoOption = (typeof INSTRUCTOR_YES_NO_OPTIONS)[number];
export type InstructorDeliveryModeOption = (typeof INSTRUCTOR_DELIVERY_MODE_OPTIONS)[number];
export type InstructorWeeklyCommitmentOption =
  (typeof INSTRUCTOR_WEEKLY_COMMITMENT_OPTIONS)[number];

/** Exact case-sensitive Notion property names for Instructor Applications. */
export const INSTRUCTOR_APPLICATION_PROPERTIES = {
  title: "Applicant Name",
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
  previousTeaching: "Previous Teaching or Mentoring Experience",
  teachingDetails: "Teaching Experience Details",
  deliveryMode: "Preferred Session Delivery Mode",
  weeklyCommitment: "Weekly Time Commitment",
  dataConsent: "Data Consent",
} as const;

export const INSTRUCTOR_DRAFT_STORAGE_KEY = "online:draft:instructor:v1";
export const INSTRUCTOR_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const INSTRUCTOR_MAX_CV_BYTES = 5 * 1024 * 1024;

export interface InstructorDraftValues {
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
  previousTeaching: string;
  teachingDetails: string;
  deliveryMode: string;
  weeklyCommitment: string;
}

export const EMPTY_INSTRUCTOR_DRAFT: InstructorDraftValues = {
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
  previousTeaching: "",
  teachingDetails: "",
  deliveryMode: "",
  weeklyCommitment: "",
};

const ARABIC_INDIC_RE = /[٠-٩]/g;

export function composeInstructorApplicantName(
  firstName: string | undefined,
  lastName: string,
): string {
  const first = (firstName ?? "").trim();
  const last = lastName.trim();
  return first ? `${first} ${last}` : last;
}

export function normalizeInstructorDigits(value: string): string {
  return value.replace(ARABIC_INDIC_RE, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function normalizeInstructorWebUrl(raw: string): string | null {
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

export function normalizeInstructorLinkedInUrl(raw: string): string | null {
  const normalized = normalizeInstructorWebUrl(raw);
  if (!normalized) return null;
  const parsed = new URL(normalized);
  const host = parsed.hostname.toLowerCase();
  if (host !== "linkedin.com" && !host.endsWith(".linkedin.com")) return null;
  if (!/^\/(?:in|pub|company)\/[^/]+/i.test(parsed.pathname)) return null;
  return normalized;
}

export function normalizeInstructorGitHubUrl(raw: string): string | null {
  const normalized = normalizeInstructorWebUrl(raw);
  if (!normalized) return null;
  const parsed = new URL(normalized);
  const host = parsed.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") return null;
  if (!/^\/[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\/.*)?$/.test(parsed.pathname)) return null;
  return normalized;
}

export function isValidInstructorEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidInstructorWhatsapp(value: string): boolean {
  return /^\+?\d{8,15}$/.test(normalizeInstructorDigits(value).replace(/[\s()-]/g, ""));
}

export function isInstructorOption<T extends string>(
  options: readonly T[],
  value: string,
): value is T {
  return (options as readonly string[]).includes(value);
}
