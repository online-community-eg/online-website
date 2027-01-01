/**
 * Independent contract for the ONLINE Student Application Form.
 * Track choices are resolved from courses open for registration.
 */

export const STUDENT_UNIVERSITY_OPTIONS = [
  "Capital University",
  "Helwan National University",
  "Cairo University",
  "Ain Shams University",
  "Other",
] as const;

export const STUDENT_FACULTY_OPTIONS = [
  "Faculty of Computers and Artificial Intelligence",
  "Faculty of Engineering",
  "Faculty of Science",
  "Other",
] as const;

export const STUDENT_DEPARTMENT_OPTIONS = [
  "Computer Science (CS)",
  "Artificial Intelligence (AI)",
  "Information Systems (IS)",
  "Information Technology (IT)",
  "Software Engineering (SE)",
  "Other",
] as const;

export const STUDENT_ACADEMIC_YEAR_OPTIONS = [
  "Year 1",
  "Year 2",
  "Year 3",
  "Year 4",
  "Graduate",
] as const;

export type StudentUniversityOption = (typeof STUDENT_UNIVERSITY_OPTIONS)[number];
export type StudentFacultyOption = (typeof STUDENT_FACULTY_OPTIONS)[number];
export type StudentDepartmentOption = (typeof STUDENT_DEPARTMENT_OPTIONS)[number];
export type StudentAcademicYearOption = (typeof STUDENT_ACADEMIC_YEAR_OPTIONS)[number];

/** Exact case-sensitive property names verified against the live `Students` schema. */
export const STUDENTS_NOTION_PROPERTIES = {
  fullName: "Full Name",
  phone: "Phone",
  email: "Email",
  university: "University",
  universityOther: "University Other",
  faculty: "Faculty",
  facultyOther: "Faculty Other",
  department: "Department",
  departmentOther: "Department Other",
  academicYear: "Academic Year",
  firstLearningTrack: "First Learning Track",
  firstLearningTrackOther: "First Learning Track Other",
  secondLearningTrack: "Second Learning Track",
  secondLearningTrackOther: "Second Learning Track Other",
  dataConsent: "Data Consent",
  registrationDate: "Registration Date",
  status: "Status",
} as const;

export const STUDENT_DRAFT_STORAGE_KEY = "online:draft:student:v1";
export const STUDENT_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Trims and collapses repeated whitespace without losing Arabic or Latin characters. */
export function normalizeStudentFullName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/** Counts non-empty name tokens (accepts Arabic & Latin; 3+ required, >3 allowed). */
export function countStudentNameParts(raw: string): number {
  const normalized = normalizeStudentFullName(raw);
  if (!normalized) return 0;
  return normalized.split(" ").filter(Boolean).length;
}

const ARABIC_INDIC_RE = /[٠-٩]/g;

export function normalizeStudentDigits(raw: string): string {
  return raw.replace(ARABIC_INDIC_RE, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function normalizeStudentEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidStudentEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());
}

export function isValidStudentPhone(raw: string): boolean {
  return /^\+?\d{8,15}$/.test(normalizeStudentDigits(raw).replace(/[\s()-]/g, ""));
}

export function isStudentOption<T extends string>(options: readonly T[], value: string): value is T {
  return (options as readonly string[]).includes(value);
}

export interface StudentDraftValues {
  fullName: string;
  whatsAppNumber: string;
  email: string;
  university: string;
  universityOther: string;
  faculty: string;
  facultyOther: string;
  department: string;
  departmentOther: string;
  academicYear: string;
  firstLearningTrack: string;
  firstLearningTrackOther: string;
  secondLearningTrack: string;
  secondLearningTrackOther: string;
}

export const EMPTY_STUDENT_DRAFT: StudentDraftValues = {
  fullName: "",
  whatsAppNumber: "",
  email: "",
  university: "",
  universityOther: "",
  faculty: "",
  facultyOther: "",
  department: "",
  departmentOther: "",
  academicYear: "",
  firstLearningTrack: "",
  firstLearningTrackOther: "",
  secondLearningTrack: "",
  secondLearningTrackOther: "",
};
