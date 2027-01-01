/**
 * Independent contract for the ONLINE Course Registration Form.
 * Destination: `DS_STUDENTS` + `DS_ENROLLMENTS` (validated against `DS_COURSES`)
 * via `STUDENT_REGISTRATION`.
 *
 * Strictly separate from Student Application learning tracks, Member Applications,
 * and Instructor Applications.
 */

export const COURSE_REG_UNIVERSITY_OPTIONS = [
  "Capital University",
  "Helwan National University",
  "Cairo University",
  "Ain Shams University",
  "Other",
] as const;

export const COURSE_REG_FACULTY_OPTIONS = [
  "Faculty of Computers and Artificial Intelligence",
  "Faculty of Engineering",
  "Faculty of Science",
  "Other",
] as const;

export const COURSE_REG_DEPARTMENT_OPTIONS = [
  "Computer Science (CS)",
  "Artificial Intelligence (AI)",
  "Information Systems (IS)",
  "Information Technology (IT)",
  "Software Engineering (SE)",
  "Other",
] as const;

export const COURSE_REG_ACADEMIC_YEAR_OPTIONS = [
  "Year 1",
  "Year 2",
  "Year 3",
  "Year 4",
  "Graduate",
] as const;

export type CourseRegUniversityOption = (typeof COURSE_REG_UNIVERSITY_OPTIONS)[number];
export type CourseRegFacultyOption = (typeof COURSE_REG_FACULTY_OPTIONS)[number];
export type CourseRegDepartmentOption = (typeof COURSE_REG_DEPARTMENT_OPTIONS)[number];
export type CourseRegAcademicYearOption = (typeof COURSE_REG_ACADEMIC_YEAR_OPTIONS)[number];

export const COURSE_REG_MIN_COURSES = 1;
export const COURSE_REG_MAX_COURSES = 2;

export const COURSE_REG_DRAFT_STORAGE_KEY = "online:draft:course-registration:v1";
export const COURSE_REG_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface CourseRegistrationDraftValues {
  fullName: string;
  email: string;
  phone: string;
  university: string;
  universityOther: string;
  faculty: string;
  facultyOther: string;
  department: string;
  departmentOther: string;
  academicYear: string;
  courseIds: string[];
}

export const EMPTY_COURSE_REG_DRAFT: CourseRegistrationDraftValues = {
  fullName: "",
  email: "",
  phone: "",
  university: "",
  universityOther: "",
  faculty: "",
  facultyOther: "",
  department: "",
  departmentOther: "",
  academicYear: "",
  courseIds: [],
};

const ARABIC_INDIC_RE = /[٠-٩]/g;

export function normalizeCourseRegDigits(raw: string): string {
  return raw.replace(ARABIC_INDIC_RE, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function normalizeCourseRegName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function countCourseRegNameParts(raw: string): number {
  const normalized = normalizeCourseRegName(raw);
  return normalized ? normalized.split(" ").filter(Boolean).length : 0;
}

export function isValidCourseRegEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());
}

export function isValidCourseRegPhone(raw: string): boolean {
  return /^\+?\d{8,15}$/.test(normalizeCourseRegDigits(raw).replace(/[\s()-]/g, ""));
}

export function isCourseRegOption<T extends string>(
  options: readonly T[],
  value: string,
): value is T {
  return (options as readonly string[]).includes(value);
}
