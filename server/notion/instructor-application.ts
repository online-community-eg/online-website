import {
  INSTRUCTOR_APPLICATION_PROPERTIES,
  composeInstructorApplicantName,
} from "../../shared/instructor-application.ts";
import type { ServerConfig } from "../config/env.ts";
import { AppError } from "../security/errors.ts";
import type { ValidatedInstructorApplication } from "../validation/instructor-application.ts";
import type { NotionClient } from "./client.ts";
import { requireDataSource } from "./data-sources.ts";

const DEDUP_WINDOW_MS = 2 * 60 * 1000;

function richTextProp(value: string) {
  return { rich_text: value ? [{ text: { content: value.slice(0, 2000) } }] : [] };
}

/**
 * Exact Instructor Applications property payload builder.
 * Never sets internal review fields, Public Profile, Instructor Status,
 * Committee Track, or Student learning-track fields.
 */
export function buildInstructorApplicationProperties(
  input: ValidatedInstructorApplication,
  fileUploadId: string,
): Record<string, unknown> {
  const fullName = composeInstructorApplicantName(input.firstName, input.lastName);
  return {
    [INSTRUCTOR_APPLICATION_PROPERTIES.title]: {
      title: [{ text: { content: fullName.slice(0, 200) } }],
    },
    [INSTRUCTOR_APPLICATION_PROPERTIES.firstName]: richTextProp(input.firstName),
    [INSTRUCTOR_APPLICATION_PROPERTIES.lastName]: richTextProp(input.lastName),
    [INSTRUCTOR_APPLICATION_PROPERTIES.whatsappNumber]: { phone_number: input.whatsappNumber },
    [INSTRUCTOR_APPLICATION_PROPERTIES.email]: { email: input.email },
    [INSTRUCTOR_APPLICATION_PROPERTIES.faculty]: { select: { name: input.faculty } },
    [INSTRUCTOR_APPLICATION_PROPERTIES.facultyOther]: richTextProp(
      input.faculty === "Other" ? input.facultyOther : "",
    ),
    [INSTRUCTOR_APPLICATION_PROPERTIES.university]: { select: { name: input.university } },
    [INSTRUCTOR_APPLICATION_PROPERTIES.universityOther]: richTextProp(
      input.university === "Other" ? input.universityOther : "",
    ),
    [INSTRUCTOR_APPLICATION_PROPERTIES.academicStatus]: { select: { name: input.academicStatus } },
    [INSTRUCTOR_APPLICATION_PROPERTIES.department]: { select: { name: input.department } },
    [INSTRUCTOR_APPLICATION_PROPERTIES.departmentOther]: richTextProp(
      input.department === "Other" ? input.departmentOther : "",
    ),
    [INSTRUCTOR_APPLICATION_PROPERTIES.linkedinProfile]: { url: input.linkedinProfile },
    [INSTRUCTOR_APPLICATION_PROPERTIES.github]: { url: input.github || null },
    [INSTRUCTOR_APPLICATION_PROPERTIES.portfolio]: { url: input.portfolio || null },
    [INSTRUCTOR_APPLICATION_PROPERTIES.resume]: {
      files: [
        {
          type: "file_upload",
          name: input.cv.filename.replace(/[^\w.-]/g, "_").slice(0, 120) || "resume.pdf",
          file_upload: { id: fileUploadId },
        },
      ],
    },
    [INSTRUCTOR_APPLICATION_PROPERTIES.primaryTrack]: { select: { name: input.primaryTrack } },
    [INSTRUCTOR_APPLICATION_PROPERTIES.primaryTrackOther]: richTextProp(
      input.primaryTrack === "Other" ? input.primaryTrackOther : "",
    ),
    [INSTRUCTOR_APPLICATION_PROPERTIES.coreTechStack]: richTextProp(input.coreTechStack),
    [INSTRUCTOR_APPLICATION_PROPERTIES.topProjects]: richTextProp(input.topProjects),
    [INSTRUCTOR_APPLICATION_PROPERTIES.additionalComments]: richTextProp(input.additionalComments),
    [INSTRUCTOR_APPLICATION_PROPERTIES.previousTeaching]: {
      select: { name: input.previousTeaching },
    },
    [INSTRUCTOR_APPLICATION_PROPERTIES.teachingDetails]: richTextProp(
      input.previousTeaching === "Yes" ? input.teachingDetails : "",
    ),
    [INSTRUCTOR_APPLICATION_PROPERTIES.deliveryMode]: { select: { name: input.deliveryMode } },
    [INSTRUCTOR_APPLICATION_PROPERTIES.weeklyCommitment]: {
      select: { name: input.weeklyCommitment },
    },
    [INSTRUCTOR_APPLICATION_PROPERTIES.dataConsent]: { checkbox: true },
  };
}

export interface InstructorApplicationServiceOptions {
  config: ServerConfig;
  client: NotionClient;
  now?: () => number;
}

/**
 * Instructor Application workflow: writes ONLY to `DS_INSTRUCTOR_APPLICATIONS` via `FORM_INTAKE`.
 * Never writes to approved `DS_INSTRUCTORS`, `DS_HR_PIPELINE`, `DS_STUDENTS`, or `DS_ENROLLMENTS`.
 */
export function createInstructorApplicationService(options: InstructorApplicationServiceOptions) {
  const { config, client } = options;
  const now = options.now ?? (() => Date.now());
  const recentSubmissions = new Map<string, number>();

  function pruneAndCheckDuplicate(key: string): void {
    const current = now();
    for (const [k, exp] of recentSubmissions.entries()) {
      if (exp <= current) recentSubmissions.delete(k);
    }
    const existing = recentSubmissions.get(key);
    if (existing && existing > current) {
      throw new AppError(
        "DUPLICATE_SUBMISSION",
        409,
        "A similar application was just submitted. Please wait a moment before trying again.",
      );
    }
  }

  return {
    async submitInstructorApplication(
      input: ValidatedInstructorApplication,
    ): Promise<{ reference: string }> {
      const appBinding = requireDataSource(config, "formIntake", "instructorApplications");
      const dedupKey = `instructor|${input.email.trim().toLowerCase()}|${input.primaryTrack}`;
      pruneAndCheckDuplicate(dedupKey);

      const uploaded = await client.uploadFile(appBinding.integration, input.cv);
      const properties = buildInstructorApplicationProperties(input, uploaded.id);
      await client.createPage(appBinding.integration, appBinding.id, properties);
      recentSubmissions.set(dedupKey, now() + DEDUP_WINDOW_MS);
      return { reference: `INS-${crypto.randomUUID().slice(0, 8).toUpperCase()}` };
    },
  };
}
