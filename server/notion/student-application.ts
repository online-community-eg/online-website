import { STUDENTS_NOTION_PROPERTIES } from "../../shared/student-application.ts";
import type { ServerConfig } from "../config/env.ts";
import type { ValidatedStudentApplication } from "../validation/student-application.ts";
import type { NotionClient } from "./client.ts";
import { requireDataSource } from "./data-sources.ts";

function richTextValue(value: string) {
  return { rich_text: value ? [{ text: { content: value.slice(0, 2000) } }] : [] };
}

/**
 * Builds ONLY the approved public-form properties for `Students`.
 * Never touches `Student ID`, `University Student ID`, `Course Preferences`,
 * `ONLINE Member`, `Notes`, `Primary Track Applying For`, or `Committee Track`.
 */
export function buildStudentFormProperties(
  input: ValidatedStudentApplication,
): Record<string, unknown> {
  return {
    [STUDENTS_NOTION_PROPERTIES.fullName]: {
      title: [{ text: { content: input.fullName.slice(0, 200) } }],
    },
    [STUDENTS_NOTION_PROPERTIES.phone]: { phone_number: input.whatsAppNumber },
    [STUDENTS_NOTION_PROPERTIES.email]: { email: input.email },
    [STUDENTS_NOTION_PROPERTIES.university]: { select: { name: input.university } },
    [STUDENTS_NOTION_PROPERTIES.universityOther]: richTextValue(
      input.university === "Other" ? input.universityOther : "",
    ),
    [STUDENTS_NOTION_PROPERTIES.faculty]: { select: { name: input.faculty } },
    [STUDENTS_NOTION_PROPERTIES.facultyOther]: richTextValue(
      input.faculty === "Other" ? input.facultyOther : "",
    ),
    [STUDENTS_NOTION_PROPERTIES.department]: { select: { name: input.department } },
    [STUDENTS_NOTION_PROPERTIES.departmentOther]: richTextValue(
      input.department === "Other" ? input.departmentOther : "",
    ),
    [STUDENTS_NOTION_PROPERTIES.academicYear]: { select: { name: input.academicYear } },
    [STUDENTS_NOTION_PROPERTIES.firstLearningTrack]: {
      select: { name: input.firstLearningTrack },
    },
    [STUDENTS_NOTION_PROPERTIES.firstLearningTrackOther]: richTextValue(
      input.firstLearningTrack === "Other" ? input.firstLearningTrackOther : "",
    ),
    [STUDENTS_NOTION_PROPERTIES.secondLearningTrack]: input.secondLearningTrack
      ? { select: { name: input.secondLearningTrack } }
      : { select: null },
    [STUDENTS_NOTION_PROPERTIES.secondLearningTrackOther]: richTextValue(
      input.secondLearningTrack === "Other" ? input.secondLearningTrackOther : "",
    ),
    [STUDENTS_NOTION_PROPERTIES.dataConsent]: { checkbox: true },
  };
}

export function buildNewStudentProperties(
  input: ValidatedStudentApplication,
  nowIso: string,
): Record<string, unknown> {
  return {
    ...buildStudentFormProperties(input),
    [STUDENTS_NOTION_PROPERTIES.status]: { status: { name: "Prospect" } },
    [STUDENTS_NOTION_PROPERTIES.registrationDate]: { date: { start: nowIso } },
  };
}

export interface StudentApplicationServiceOptions {
  config: ServerConfig;
  client: NotionClient;
  now?: () => number;
}

/**
 * Dedicated Student Application intake service using ONLY the
 * `studentRegistration` integration and `Students` data source.
 * Never falls back to `formIntake` or `publicContent`, never writes to
 * `Enrollments`, `HR Pipeline`, `Instructor Applications`, or `Members`.
 */
export function createStudentApplicationService(options: StudentApplicationServiceOptions) {
  const { config, client } = options;
  const now = options.now ?? (() => Date.now());
  const inflightByEmail = new Map<
    string,
    Promise<{ reference: string; outcome: "created" | "updated" }>
  >();

  return {
    async submitStudentApplication(
      input: ValidatedStudentApplication,
    ): Promise<{ reference: string; outcome: "created" | "updated" }> {
      // Strictly enforces `STUDENT_REGISTRATION_API_TOKEN` (no fallback to FORM_INTAKE!).
      const binding = requireDataSource(config, "studentRegistration", "students");
      const emailKey = input.email.trim().toLowerCase();

      // Serialize concurrent retries for the same email synchronously (no await before check/set)
      // within one warm instance; the transient key is deleted as soon as the job settles.
      const existingJob = inflightByEmail.get(emailKey);
      if (existingJob) {
        return existingJob;
      }

      const job = (async () => {
        const matches = await client.queryDataSourceAll(binding.integration, binding.id, {
          properties: [STUDENTS_NOTION_PROPERTIES.email],
          filter: {
            property: STUDENTS_NOTION_PROPERTIES.email,
            email: { equals: emailKey },
          },
          pageSize: 5,
          maxPages: 1,
        });

        if (matches.length > 0) {
          // Reuse & update ONLY the approved public-form properties.
          // Preserves Student ID, Status, Registration Date, Notes, Course Preferences, ONLINE Member.
          await client.updatePage(
            binding.integration,
            matches[0].id,
            buildStudentFormProperties(input),
          );
          return {
            reference: `STU-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            outcome: "updated" as const,
          };
        }

        const nowIso = new Date(now()).toISOString();
        await client.createPage(
          binding.integration,
          binding.id,
          buildNewStudentProperties(input, nowIso),
        );
        return {
          reference: `STU-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          outcome: "created" as const,
        };
      })().finally(() => {
        inflightByEmail.delete(emailKey);
      });

      inflightByEmail.set(emailKey, job);
      return job;
    },
  };
}
