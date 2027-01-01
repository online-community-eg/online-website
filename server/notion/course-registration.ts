import type { ServerConfig } from "../config/env.ts";
import { AppError } from "../security/errors.ts";
import type { ValidatedCourseRegistration } from "../validation/course-registration.ts";
import { normalizeEmail } from "../validation/schemas.ts";
import type { NotionClient } from "./client.ts";
import { requireDataSource } from "./data-sources.ts";
import { isOpenCoursePage } from "./property-mappers.ts";
import type { NotionDataSourceSchema } from "./types.ts";

function richTextProp(value: string) {
  return { rich_text: value ? [{ text: { content: value.slice(0, 2000) } }] : [] };
}

function normalizeId(id: string): string {
  return id.toLowerCase().replace(/-/g, "");
}

/**
 * Discovers the Course relation property on the live `Enrollments` schema
 * without requiring non-canonical environment variables.
 */
function findEnrollmentsCourseRelationProperty(
  schema: NotionDataSourceSchema,
  coursesDataSourceId: string,
): string | null {
  const properties = schema.properties ?? {};
  const targetNorm = normalizeId(coursesDataSourceId);

  for (const [name, prop] of Object.entries(properties)) {
    const record = prop as { type?: string; relation?: { data_source_id?: string } };
    if (record.type === "relation") {
      if (record.relation?.data_source_id && normalizeId(record.relation.data_source_id) === targetNorm) {
        return name;
      }
    }
  }
  const byName = properties["Course"] as { type?: string } | undefined;
  if (byName?.type === "relation") return "Course";
  return null;
}

export interface CourseRegistrationServiceOptions {
  config: ServerConfig;
  client: NotionClient;
  now?: () => number;
}

/**
 * Course Registration workflow using ONLY `STUDENT_REGISTRATION`:
 * - `DS_STUDENTS` (read/create/update)
 * - `DS_COURSES` (read-only live validation)
 * - `DS_ENROLLMENTS` (read/create idempotently)
 *
 * Strictly separate from Student Application learning tracks (`First/Second Learning Track`).
 * Never touches `DS_HR_PIPELINE`, `DS_INSTRUCTOR_APPLICATIONS`, or Members.
 */
export function createCourseRegistrationService(options: CourseRegistrationServiceOptions) {
  const { config, client } = options;
  const now = options.now ?? (() => Date.now());

  return {
    async submitCourseRegistration(
      input: ValidatedCourseRegistration,
    ): Promise<{ reference: string; courseCount: number }> {
      const studentsBinding = requireDataSource(config, "studentRegistration", "students");
      const enrollmentsBinding = requireDataSource(config, "studentRegistration", "enrollments");
      const coursesBinding = requireDataSource(config, "studentRegistration", "courses");

      // Inspect live Enrollments schema for the Course relation (fails honestly if absent).
      const enrollmentsSchema = await client.getDataSourceSchema(
        enrollmentsBinding.integration,
        enrollmentsBinding.id,
      );
      const courseRelationProp = findEnrollmentsCourseRelationProperty(
        enrollmentsSchema,
        coursesBinding.id,
      );
      if (!courseRelationProp) {
        throw new AppError(
          "INTEGRATION_DISABLED",
          503,
          "Course registration is unavailable until the Enrollments database includes a Course relation property.",
        );
      }

      // Live validation against DS_COURSES using STUDENT_REGISTRATION (no fallback to PUBLIC_CONTENT).
      const coursesSchema = await client.getDataSourceSchema(
        coursesBinding.integration,
        coursesBinding.id,
      );
      const courseProps = Object.prototype.hasOwnProperty.call(
        coursesSchema.properties ?? {},
        "Capacity",
      )
        ? ["Public Listing", "Status", "Capacity"]
        : ["Public Listing", "Status"];
      const liveCourses = await client.queryDataSourceAll(
        coursesBinding.integration,
        coursesBinding.id,
        { properties: courseProps },
      );
      const allEnrollments = await client.queryDataSourceAll(
        enrollmentsBinding.integration,
        enrollmentsBinding.id,
        { properties: ["Status", "Student", courseRelationProp] },
      );

      const activeEnrollmentCountByCourse = new Map<string, number>();
      for (const enrollment of allEnrollments) {
        const status = enrollment.properties?.["Status"]?.status?.name ?? "";
        if (status === "Withdrawn") continue;
        for (const rel of enrollment.properties?.[courseRelationProp]?.relation ?? []) {
          if (rel.id) {
            const key = normalizeId(rel.id);
            activeEnrollmentCountByCourse.set(
              key,
              (activeEnrollmentCountByCourse.get(key) ?? 0) + 1,
            );
          }
        }
      }

      const resolvedCourseIds: string[] = [];
      for (const courseId of input.courseIds) {
        const target = normalizeId(courseId);
        const page = liveCourses.find((c) => normalizeId(c.id) === target);
        if (!page) {
          throw new AppError(
            "COURSE_INELIGIBLE",
            422,
            "One or more selected courses are not available for registration.",
          );
        }
        const enrolled = activeEnrollmentCountByCourse.get(normalizeId(page.id)) ?? 0;
        const eligibility = isOpenCoursePage(page, enrolled);
        if (!eligibility.open) {
          throw new AppError(
            eligibility.seatsRemaining === 0 ? "CAPACITY_FULL" : "COURSE_INELIGIBLE",
            422,
            "One or more selected courses are full or closed for registration.",
          );
        }
        resolvedCourseIds.push(page.id);
      }

      const studentsSchema = await client.getDataSourceSchema(
        studentsBinding.integration,
        studentsBinding.id,
      );
      const coursePrefsProp = studentsSchema.properties?.["Course Preferences"] as
        | { type?: string }
        | undefined;
      const hasCoursePrefsRelation = coursePrefsProp?.type === "relation";

      // Match existing student by normalized email (no duplicates).
      const emailKey = normalizeEmail(input.email);
      const existingStudents = await client.queryDataSourceAll(
        studentsBinding.integration,
        studentsBinding.id,
        {
          properties: hasCoursePrefsRelation ? ["Email", "Course Preferences"] : ["Email"],
          filter: { property: "Email", email: { equals: emailKey } },
          pageSize: 5,
          maxPages: 1,
        },
      );

      const today = new Date(now()).toISOString().slice(0, 10);
      const studentProps: Record<string, unknown> = {
        "Full Name": { title: [{ text: { content: input.fullName.slice(0, 200) } }] },
        Email: { email: emailKey },
        Phone: { phone_number: input.phone },
        University: { select: { name: input.university } },
        "University Other": richTextProp(
          input.university === "Other" ? input.universityOther : "",
        ),
        Faculty: { select: { name: input.faculty } },
        "Faculty Other": richTextProp(input.faculty === "Other" ? input.facultyOther : ""),
        Department: { select: { name: input.department } },
        "Department Other": richTextProp(
          input.department === "Other" ? input.departmentOther : "",
        ),
        "Academic Year": { select: { name: input.academicYear } },
        "Data Consent": { checkbox: true },
      };

      if (hasCoursePrefsRelation) {
        const existingRelIds =
          existingStudents.length > 0
            ? (existingStudents[0].properties?.["Course Preferences"]?.relation ?? [])
                .map((r) => r.id)
                .filter((id): id is string => Boolean(id))
            : [];
        const merged = Array.from(new Set([...existingRelIds, ...resolvedCourseIds]));
        studentProps["Course Preferences"] = {
          relation: merged.map((id) => ({ id })),
        };
      }

      let studentPageId: string;
      if (existingStudents.length > 0) {
        studentPageId = existingStudents[0].id;
        // Preserves Student ID, Status, Registration Date, Notes, ONLINE Member, Learning Tracks.
        await client.updatePage(studentsBinding.integration, studentPageId, studentProps);
      } else {
        const created = await client.createPage(studentsBinding.integration, studentsBinding.id, {
          ...studentProps,
          "Registration Date": { date: { start: today } },
          Status: { status: { name: "Prospect" } },
        });
        studentPageId = created.id;
      }

      // Idempotent enrollment creation: one Enrollment record per (student, course).
      const normalizedStudentId = normalizeId(studentPageId);
      for (const courseId of resolvedCourseIds) {
        const normalizedCourseId = normalizeId(courseId);
        const alreadyEnrolled = allEnrollments.some((enr) => {
          const sIds = (enr.properties?.["Student"]?.relation ?? [])
            .map((r) => r.id)
            .filter((id): id is string => Boolean(id))
            .map(normalizeId);
          const cIds = (enr.properties?.[courseRelationProp]?.relation ?? [])
            .map((r) => r.id)
            .filter((id): id is string => Boolean(id))
            .map(normalizeId);
          const status = enr.properties?.["Status"]?.status?.name ?? "";
          return (
            status !== "Withdrawn" &&
            sIds.includes(normalizedStudentId) &&
            cIds.includes(normalizedCourseId)
          );
        });
        if (!alreadyEnrolled) {
          await client.createPage(enrollmentsBinding.integration, enrollmentsBinding.id, {
            Enrollment: { title: [{ text: { content: `${input.fullName} — ${today}` } }] },
            Student: { relation: [{ id: studentPageId }] },
            [courseRelationProp]: { relation: [{ id: courseId }] },
            Status: { status: { name: "Applied" } },
            "Enrollment Date": { date: { start: today } },
          });
        }
      }

      return {
        reference: `REG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        courseCount: resolvedCourseIds.length,
      };
    },
  };
}
