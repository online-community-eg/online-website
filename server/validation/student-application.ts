import {
  STUDENT_ACADEMIC_YEAR_OPTIONS,
  STUDENT_DEPARTMENT_OPTIONS,
  STUDENT_FACULTY_OPTIONS,
  STUDENT_UNIVERSITY_OPTIONS,
  countStudentNameParts,
  isStudentOption,
  isValidStudentEmail,
  isValidStudentPhone,
  normalizeStudentDigits,
  normalizeStudentEmail,
  normalizeStudentFullName,
  type StudentAcademicYearOption,
  type StudentDepartmentOption,
  type StudentFacultyOption,
  type StudentUniversityOption,
} from "../../shared/student-application.ts";
import { AppError } from "../security/errors.ts";

export interface ValidatedStudentApplication {
  fullName: string;
  whatsAppNumber: string;
  email: string;
  university: StudentUniversityOption;
  universityOther: string;
  faculty: StudentFacultyOption;
  facultyOther: string;
  department: StudentDepartmentOption;
  departmentOther: string;
  academicYear: StudentAcademicYearOption;
  firstLearningTrack: string;
  firstLearningTrackOther: string;
  secondLearningTrack: string;
  secondLearningTrackOther: string;
  dataConsent: true;
  honeypot?: string;
  captchaToken?: string;
}

const ALLOWED_PAYLOAD_KEYS = new Set([
  "fullName",
  "whatsAppNumber",
  "email",
  "university",
  "universityOther",
  "faculty",
  "facultyOther",
  "department",
  "departmentOther",
  "academicYear",
  "firstLearningTrack",
  "firstLearningTrackOther",
  "secondLearningTrack",
  "secondLearningTrackOther",
  "dataConsent",
  "website",
  "captchaToken",
]);

const FORBIDDEN_LEGACY_KEYS = new Set([
  "universityStudentId",
  "university_student_id",
  "University Student ID",
  "studentId",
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

function optionalText(raw: unknown, field: string, maxLen: number): string {
  if (raw === undefined || raw === null) return "";
  if (typeof raw !== "string") {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid value for field '${field}'.`);
  }
  return raw.trim().slice(0, maxLen);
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
  if (!isStudentOption(options, value)) {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid option for field '${field}'.`);
  }
  return value;
}

function requireConditionalOther(selected: string, raw: unknown, field: string): string {
  if (selected !== "Other") return "";
  return requireText(raw, field, 2, 160);
}

export function validateStudentApplicationPayload(
  payload: Record<string, unknown>,
  courseTitles: readonly string[],
): ValidatedStudentApplication {
  for (const key of Object.keys(payload)) {
    if (FORBIDDEN_LEGACY_KEYS.has(key)) {
      throw new AppError(
        "INVALID_PAYLOAD",
        422,
        "University Student ID is not collected on this form.",
      );
    }
    if (!ALLOWED_PAYLOAD_KEYS.has(key)) {
      throw new AppError("INVALID_PAYLOAD", 422, `Unexpected field '${key}'.`);
    }
  }

  const rawName = requireText(payload.fullName, "fullName", 3, 180);
  const fullName = normalizeStudentFullName(rawName);
  if (countStudentNameParts(fullName) < 3) {
    throw new AppError(
      "INVALID_PAYLOAD",
      422,
      "Please enter your full name with at least three parts.",
    );
  }

  const rawPhone = requireText(payload.whatsAppNumber, "whatsAppNumber", 8, 30);
  if (!isValidStudentPhone(rawPhone)) {
    throw new AppError("INVALID_PAYLOAD", 422, "Enter a valid WhatsApp number.");
  }
  const whatsAppNumber = normalizeStudentDigits(rawPhone).trim();

  const rawEmail = requireText(payload.email, "email", 5, 160);
  if (!isValidStudentEmail(rawEmail)) {
    throw new AppError("INVALID_PAYLOAD", 422, "Enter a valid email address.");
  }
  const email = normalizeStudentEmail(rawEmail);

  const university = requireOption(payload.university, "university", STUDENT_UNIVERSITY_OPTIONS);
  const universityOther = requireConditionalOther(
    university,
    payload.universityOther,
    "universityOther",
  );

  const faculty = requireOption(payload.faculty, "faculty", STUDENT_FACULTY_OPTIONS);
  const facultyOther = requireConditionalOther(faculty, payload.facultyOther, "facultyOther");

  const department = requireOption(payload.department, "department", STUDENT_DEPARTMENT_OPTIONS);
  const departmentOther = requireConditionalOther(
    department,
    payload.departmentOther,
    "departmentOther",
  );

  const academicYear = requireOption(
    payload.academicYear,
    "academicYear",
    STUDENT_ACADEMIC_YEAR_OPTIONS,
  );

  const firstLearningTrack = requireOption(
    payload.firstLearningTrack,
    "firstLearningTrack",
    courseTitles,
  );
  const firstLearningTrackOther = requireConditionalOther(
    firstLearningTrack,
    payload.firstLearningTrackOther,
    "firstLearningTrackOther",
  );

  const rawSecond = optionalText(payload.secondLearningTrack, "secondLearningTrack", 100);
  let secondLearningTrack = "";
  let secondLearningTrackOther = "";
  if (rawSecond) {
    if (!isStudentOption(courseTitles, rawSecond)) {
      throw new AppError("INVALID_PAYLOAD", 422, "Invalid option for field 'secondLearningTrack'.");
    }
    if (rawSecond === firstLearningTrack) {
      throw new AppError(
        "INVALID_PAYLOAD",
        422,
        "Second learning track must be different from your first learning track.",
      );
    }
    secondLearningTrack = rawSecond;
    secondLearningTrackOther = requireConditionalOther(
      secondLearningTrack,
      payload.secondLearningTrackOther,
      "secondLearningTrackOther",
    );
  }

  if (payload.dataConsent !== true) {
    throw new AppError(
      "MISSING_CONSENT",
      422,
      "Explicit consent to data processing is required.",
    );
  }

  return {
    fullName,
    whatsAppNumber,
    email,
    university,
    universityOther,
    faculty,
    facultyOther,
    department,
    departmentOther,
    academicYear,
    firstLearningTrack,
    firstLearningTrackOther,
    secondLearningTrack,
    secondLearningTrackOther,
    dataConsent: true,
    honeypot: typeof payload.website === "string" ? payload.website : undefined,
    captchaToken: typeof payload.captchaToken === "string" ? payload.captchaToken : undefined,
  };
}
