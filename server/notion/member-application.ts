import {
  HR_PIPELINE_PROPERTIES,
  composeMemberApplicantName,
} from "../../shared/member-application.ts";
import type { ServerConfig } from "../config/env.ts";
import { AppError } from "../security/errors.ts";
import type { ValidatedMemberApplication } from "../validation/member-application.ts";
import type { NotionClient } from "./client.ts";
import { requireDataSource } from "./data-sources.ts";

const DEDUP_WINDOW_MS = 2 * 60 * 1000;

function richTextProp(value: string) {
  return { rich_text: value ? [{ text: { content: value.slice(0, 2000) } }] : [] };
}

/**
 * Exact HR Pipeline property payload builder for Member Applications.
 * Never sets internal workflow fields (Stage, Application Date, Notes, Member ID,
 * Committee Track, Preferred Committee, Specialization, or instructor fields).
 */
export function buildMemberApplicationProperties(
  input: ValidatedMemberApplication,
  fileUploadId: string,
): Record<string, unknown> {
  const fullName = composeMemberApplicantName(input.firstName, input.lastName);
  return {
    [HR_PIPELINE_PROPERTIES.title]: { title: [{ text: { content: fullName.slice(0, 200) } }] },
    [HR_PIPELINE_PROPERTIES.firstName]: richTextProp(input.firstName),
    [HR_PIPELINE_PROPERTIES.lastName]: richTextProp(input.lastName),
    [HR_PIPELINE_PROPERTIES.whatsappNumber]: { phone_number: input.whatsappNumber },
    [HR_PIPELINE_PROPERTIES.email]: { email: input.email },
    [HR_PIPELINE_PROPERTIES.faculty]: { select: { name: input.faculty } },
    [HR_PIPELINE_PROPERTIES.facultyOther]: richTextProp(
      input.faculty === "Other" ? input.facultyOther : "",
    ),
    [HR_PIPELINE_PROPERTIES.university]: { select: { name: input.university } },
    [HR_PIPELINE_PROPERTIES.universityOther]: richTextProp(
      input.university === "Other" ? input.universityOther : "",
    ),
    [HR_PIPELINE_PROPERTIES.academicStatus]: { select: { name: input.academicStatus } },
    [HR_PIPELINE_PROPERTIES.department]: { select: { name: input.department } },
    [HR_PIPELINE_PROPERTIES.departmentOther]: richTextProp(
      input.department === "Other" ? input.departmentOther : "",
    ),
    [HR_PIPELINE_PROPERTIES.linkedinProfile]: { url: input.linkedinProfile },
    [HR_PIPELINE_PROPERTIES.github]: { url: input.github || null },
    [HR_PIPELINE_PROPERTIES.portfolio]: { url: input.portfolio || null },
    [HR_PIPELINE_PROPERTIES.resume]: {
      files: [
        {
          type: "file_upload",
          name: input.cv.filename.replace(/[^\w.-]/g, "_").slice(0, 120) || "resume.pdf",
          file_upload: { id: fileUploadId },
        },
      ],
    },
    [HR_PIPELINE_PROPERTIES.primaryTrack]: { select: { name: input.primaryTrack } },
    [HR_PIPELINE_PROPERTIES.primaryTrackOther]: richTextProp(
      input.primaryTrack === "Other" ? input.primaryTrackOther : "",
    ),
    [HR_PIPELINE_PROPERTIES.coreTechStack]: richTextProp(input.coreTechStack),
    [HR_PIPELINE_PROPERTIES.topProjects]: richTextProp(input.topProjects),
    [HR_PIPELINE_PROPERTIES.additionalComments]: richTextProp(input.additionalComments),
    [HR_PIPELINE_PROPERTIES.dataConsent]: { checkbox: true },
  };
}

export interface MemberApplicationServiceOptions {
  config: ServerConfig;
  client: NotionClient;
  now?: () => number;
}

/**
 * Member Application workflow: writes ONLY to `DS_HR_PIPELINE` via `FORM_INTAKE`.
 * Never touches `DS_INSTRUCTOR_APPLICATIONS`, `DS_STUDENTS`, `DS_ENROLLMENTS`, or Members.
 */
export function createMemberApplicationService(options: MemberApplicationServiceOptions) {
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
    async submitMemberApplication(
      input: ValidatedMemberApplication,
    ): Promise<{ reference: string }> {
      const hrBinding = requireDataSource(config, "formIntake", "hrPipeline");
      const dedupKey = `member|${input.email.trim().toLowerCase()}|${input.primaryTrack}`;
      pruneAndCheckDuplicate(dedupKey);

      const uploaded = await client.uploadFile(hrBinding.integration, input.cv);
      const properties = buildMemberApplicationProperties(input, uploaded.id);
      await client.createPage(hrBinding.integration, hrBinding.id, properties);
      recentSubmissions.set(dedupKey, now() + DEDUP_WINDOW_MS);
      return { reference: `APP-${crypto.randomUUID().slice(0, 8).toUpperCase()}` };
    },
  };
}
