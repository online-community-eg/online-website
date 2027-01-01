import {
  COURSE_REG_ACADEMIC_YEAR_OPTIONS,
  COURSE_REG_DEPARTMENT_OPTIONS,
  COURSE_REG_FACULTY_OPTIONS,
  COURSE_REG_MAX_COURSES,
  COURSE_REG_MIN_COURSES,
  COURSE_REG_UNIVERSITY_OPTIONS,
  countCourseRegNameParts,
  isCourseRegOption,
  isValidCourseRegEmail,
  isValidCourseRegPhone,
  normalizeCourseRegDigits,
  normalizeCourseRegName,
  type CourseRegAcademicYearOption,
  type CourseRegDepartmentOption,
  type CourseRegFacultyOption,
  type CourseRegUniversityOption,
} from "../../shared/course-registration.ts";
import { AppError } from "../security/errors.ts";
import { normalizeEmail } from "./schemas.ts";

export interface ValidatedCourseRegistration {
  fullName: string;
  email: string;
  phone: string;
  university: CourseRegUniversityOption;
  universityOther: string;
  faculty: CourseRegFacultyOption;
  facultyOther: string;
  department: CourseRegDepartmentOption;
  departmentOther: string;
  academicYear: CourseRegAcademicYearOption;
  courseIds: string[];
  dataConsent: true;
  honeypot?: string;
  captchaToken?: string;
}

const ALLOWED_KEYS = new Set([
  "fullName",
  "email",
  "phone",
  "university",
  "universityOther",
  "faculty",
  "facultyOther",
  "department",
  "departmentOther",
  "academicYear",
  "courseIds",
  "dataConsent",
  "website",
  "captchaToken",
]);

function requireText(raw: unknown, field: string, minLen: number, maxLen: number): string {
  if (typeof raw !== "string") {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid or missing field '${field}'.`);
  }
  const value = raw.trim();
  if (value.length < minLen || value.length > maxLen) {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid or missing field '${field}'.`);
  }
  return value;
}

function requireOption<T extends string>(
  raw: unknown,
  field: string,
  options: readonly T[],
): T {
  if (typeof raw !== "string") {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid or missing field '${field}'.`);
  }
  const value = raw.trim();
  if (!isCourseRegOption(options, value)) {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid value for field '${field}'.`);
  }
  return value;
}

function requireConditionalOther(selected: string, raw: unknown, field: string): string {
  if (selected !== "Other") return "";
  return requireText(raw, field, 2, 160);
}

function parseCourseIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    throw new AppError("COURSE_INELIGIBLE", 422, "Select one or two open courses.");
  }
  const ids = raw
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
  if (ids.length < COURSE_REG_MIN_COURSES || ids.length > COURSE_REG_MAX_COURSES) {
    throw new AppError("COURSE_INELIGIBLE", 422, "Choose one or two open courses.");
  }
  if (new Set(ids).size !== ids.length) {
    throw new AppError("COURSE_INELIGIBLE", 422, "Course selections must be distinct.");
  }
  return ids;
}

export function validateCourseRegistration(
  payload: Record<string, unknown>,
): ValidatedCourseRegistration {
  for (const key of Object.keys(payload)) {
    if (!ALLOWED_KEYS.has(key)) {
      throw new AppError("INVALID_PAYLOAD", 422, `Unexpected field '${key}'.`);
    }
  }

  const rawName = requireText(payload.fullName, "fullName", 3, 180);
  const fullName = normalizeCourseRegName(rawName);
  if (countCourseRegNameParts(fullName) < 3) {
    throw new AppError("INVALID_PAYLOAD", 422, "Enter at least a three-part full name.");
  }

  const rawEmail = requireText(payload.email, "email", 5, 160);
  if (!isValidCourseRegEmail(rawEmail)) {
    throw new AppError("INVALID_PAYLOAD", 422, "Invalid email address.");
  }

  const rawPhone = requireText(payload.phone, "phone", 8, 30);
  if (!isValidCourseRegPhone(rawPhone)) {
    throw new AppError("INVALID_PAYLOAD", 422, "Invalid phone number.");
  }

  const university = requireOption(
    payload.university,
    "university",
    COURSE_REG_UNIVERSITY_OPTIONS,
  );
  const universityOther = requireConditionalOther(
    university,
    payload.universityOther,
    "universityOther",
  );

  const faculty = requireOption(payload.faculty, "faculty", COURSE_REG_FACULTY_OPTIONS);
  const facultyOther = requireConditionalOther(faculty, payload.facultyOther, "facultyOther");

  const department = requireOption(
    payload.department,
    "department",
    COURSE_REG_DEPARTMENT_OPTIONS,
  );
  const departmentOther = requireConditionalOther(
    department,
    payload.departmentOther,
    "departmentOther",
  );

  const academicYear = requireOption(
    payload.academicYear,
    "academicYear",
    COURSE_REG_ACADEMIC_YEAR_OPTIONS,
  );

  const courseIds = parseCourseIds(payload.courseIds);

  if (payload.dataConsent !== true) {
    throw new AppError("MISSING_CONSENT", 422, "Explicit data processing consent is required.");
  }

  return {
    fullName,
    email: normalizeEmail(rawEmail),
    phone: normalizeCourseRegDigits(rawPhone).trim(),
    university,
    universityOther,
    faculty,
    facultyOther,
    department,
    departmentOther,
    academicYear,
    courseIds,
    dataConsent: true,
    honeypot: typeof payload.website === "string" ? payload.website : undefined,
    captchaToken: typeof payload.captchaToken === "string" ? payload.captchaToken : undefined,
  };
}
