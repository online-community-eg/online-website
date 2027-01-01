import {
  MEMBER_ACADEMIC_STATUS_OPTIONS,
  MEMBER_DEPARTMENT_OPTIONS,
  MEMBER_FACULTY_OPTIONS,
  MEMBER_PRIMARY_TRACK_OPTIONS,
  MEMBER_UNIVERSITY_OPTIONS,
  composeMemberApplicantName,
  isMemberOption,
  isValidMemberEmail,
  isValidMemberWhatsapp,
  normalizeMemberDigits,
  normalizeMemberGitHubUrl,
  normalizeMemberLinkedInUrl,
  normalizeMemberWebUrl,
  type MemberAcademicStatusOption,
  type MemberDepartmentOption,
  type MemberFacultyOption,
  type MemberPrimaryTrackOption,
  type MemberUniversityOption,
} from "../../shared/member-application.ts";
import { AppError } from "../security/errors.ts";
import { validatePdfFile, type ParsedCvFile } from "./pdf.ts";
import { normalizeEmail } from "./schemas.ts";

export interface ValidatedMemberApplication {
  fullName: string;
  firstName: string;
  lastName: string;
  whatsappNumber: string;
  email: string;
  faculty: MemberFacultyOption;
  facultyOther: string;
  university: MemberUniversityOption;
  universityOther: string;
  academicStatus: MemberAcademicStatusOption;
  department: MemberDepartmentOption;
  departmentOther: string;
  linkedinProfile: string;
  github: string;
  portfolio: string;
  primaryTrack: MemberPrimaryTrackOption;
  primaryTrackOther: string;
  coreTechStack: string;
  topProjects: string;
  additionalComments: string;
  cv: ParsedCvFile;
  dataConsent: true;
  honeypot?: string;
  captchaToken?: string;
}

function requireText(raw: unknown, field: string, minLen: number, maxLen: number): string {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value.length < minLen || value.length > maxLen) {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid or missing field '${field}'.`);
  }
  return value;
}

function optionalText(raw: unknown, maxLen: number): string {
  return typeof raw === "string" ? raw.trim().slice(0, maxLen) : "";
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
  if (!isMemberOption(options, value)) {
    throw new AppError("INVALID_PAYLOAD", 422, `Invalid value for field '${field}'.`);
  }
  return value;
}

function requireConditionalOther(selected: string, raw: unknown, field: string): string {
  if (selected !== "Other") return "";
  return requireText(raw, field, 2, 160);
}

function requireConsent(raw: unknown): true {
  if (raw === true || raw === "true" || raw === "1" || raw === "on") return true;
  throw new AppError("MISSING_CONSENT", 422, "Explicit data processing consent is required.");
}

export function validateMemberApplication(
  fields: Record<string, unknown>,
  cv: ParsedCvFile | null,
): ValidatedMemberApplication {
  const firstName = requireText(fields.firstName, "firstName", 2, 80);
  const lastName = requireText(fields.lastName, "lastName", 2, 80);
  const fullName = composeMemberApplicantName(firstName, lastName);

  const rawWhatsapp = requireText(fields.whatsappNumber, "whatsappNumber", 8, 30);
  if (!isValidMemberWhatsapp(rawWhatsapp)) {
    throw new AppError("INVALID_PAYLOAD", 422, "Invalid WhatsApp number.");
  }

  const rawEmail = requireText(fields.email, "email", 5, 160);
  if (!isValidMemberEmail(rawEmail)) {
    throw new AppError("INVALID_PAYLOAD", 422, "Invalid email address.");
  }

  const faculty = requireOption(fields.faculty, "faculty", MEMBER_FACULTY_OPTIONS);
  const facultyOther = requireConditionalOther(faculty, fields.facultyOther, "facultyOther");

  const university = requireOption(fields.university, "university", MEMBER_UNIVERSITY_OPTIONS);
  const universityOther = requireConditionalOther(
    university,
    fields.universityOther,
    "universityOther",
  );

  const academicStatus = requireOption(
    fields.academicStatus,
    "academicStatus",
    MEMBER_ACADEMIC_STATUS_OPTIONS,
  );

  const department = requireOption(fields.department, "department", MEMBER_DEPARTMENT_OPTIONS);
  const departmentOther = requireConditionalOther(
    department,
    fields.departmentOther,
    "departmentOther",
  );

  const rawLinkedin = requireText(fields.linkedinProfile, "linkedinProfile", 4, 300);
  const linkedinProfile = normalizeMemberLinkedInUrl(rawLinkedin);
  if (!linkedinProfile) {
    throw new AppError(
      "INVALID_PAYLOAD",
      422,
      "Enter a valid LinkedIn profile URL (e.g. https://linkedin.com/in/your-name).",
    );
  }

  const rawGithub = optionalText(fields.github, 300);
  const github = rawGithub ? normalizeMemberGitHubUrl(rawGithub) : "";
  if (rawGithub && !github) {
    throw new AppError(
      "INVALID_PAYLOAD",
      422,
      "Enter a valid GitHub profile URL (e.g. https://github.com/username).",
    );
  }

  const rawPortfolio = optionalText(fields.portfolio, 300);
  const portfolio = rawPortfolio ? normalizeMemberWebUrl(rawPortfolio) : "";
  if (rawPortfolio && !portfolio) {
    throw new AppError("INVALID_PAYLOAD", 422, "Enter a valid portfolio URL.");
  }

  const primaryTrack = requireOption(
    fields.primaryTrack,
    "primaryTrack",
    MEMBER_PRIMARY_TRACK_OPTIONS,
  );
  const primaryTrackOther = requireConditionalOther(
    primaryTrack,
    fields.primaryTrackOther,
    "primaryTrackOther",
  );

  const coreTechStack = requireText(fields.coreTechStack, "coreTechStack", 2, 2000);
  const topProjects = optionalText(fields.topProjects, 2000);
  const additionalComments = optionalText(fields.additionalComments, 2000);
  const dataConsent = requireConsent(fields.dataConsent ?? fields.consent);

  return {
    fullName,
    firstName,
    lastName,
    whatsappNumber: normalizeMemberDigits(rawWhatsapp),
    email: normalizeEmail(rawEmail),
    faculty,
    facultyOther,
    university,
    universityOther,
    academicStatus,
    department,
    departmentOther,
    linkedinProfile,
    github: github ?? "",
    portfolio: portfolio ?? "",
    primaryTrack,
    primaryTrackOther,
    coreTechStack,
    topProjects,
    additionalComments,
    cv: validatePdfFile(cv),
    dataConsent,
    honeypot: typeof fields.website === "string" ? fields.website : undefined,
    captchaToken: typeof fields.captchaToken === "string" ? fields.captchaToken : undefined,
  };
}
