import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import {
  EMPTY_MEMBER_DRAFT,
  HR_PIPELINE_PROPERTIES,
  MEMBER_DRAFT_STORAGE_KEY,
  MEMBER_DRAFT_TTL_MS,
  MEMBER_PRIMARY_TRACK_OPTIONS,
  composeMemberApplicantName,
  normalizeMemberWebUrl,
} from "../shared/member-application.ts";
import {
  EMPTY_INSTRUCTOR_DRAFT,
  INSTRUCTOR_APPLICATION_PROPERTIES,
  INSTRUCTOR_DRAFT_STORAGE_KEY,
  composeInstructorApplicantName,
} from "../shared/instructor-application.ts";
import {
  COURSE_REG_DRAFT_STORAGE_KEY,
  EMPTY_COURSE_REG_DRAFT,
} from "../shared/course-registration.ts";
import { loadServerConfig } from "../server/config/env.ts";
import { createNotionClient } from "../server/notion/client.ts";
import { createInstructorApplicationService } from "../server/notion/instructor-application.ts";
import { createMemberApplicationService } from "../server/notion/member-application.ts";
import { AppError } from "../server/security/errors.ts";
import { validateInstructorApplication } from "../server/validation/instructor-application.ts";
import { validateMemberApplication } from "../server/validation/member-application.ts";
import { MAX_PDF_CV_BYTES, validatePdfFile } from "../server/validation/pdf.ts";
import { pathnameToPageKey } from "../src/lib/router.ts";
import {
  clearInstructorDraft,
  loadInstructorDraft,
  saveInstructorDraft,
  type StorageLike,
} from "../src/forms/instructor-draft.ts";

const VALID_PDF = {
  filename: "my resume.pdf",
  mimeType: "application/pdf",
  size: 20,
  bytes: new TextEncoder().encode("%PDF-1.7\nhello world"),
};

const BASE_MEMBER_FIELDS: Record<string, unknown> = {
  firstName: "Sara",
  lastName: "El-Sayed",
  whatsappNumber: "+20 100 123 4567",
  email: "Applicant@Example.COM",
  faculty: "Faculty of Computers and Artificial Intelligence",
  facultyOther: "should-be-cleared",
  university: "Capital University",
  universityOther: "should-be-cleared",
  academicStatus: "Level 3",
  department: "Computer Science (CS)",
  departmentOther: "should-be-cleared",
  linkedinProfile: "linkedin.com/in/applicant",
  github: "github.com/applicant",
  portfolio: "",
  primaryTrack: "Agentic AI",
  primaryTrackOther: "should-be-cleared",
  coreTechStack: "Python, TypeScript, React, PyTorch",
  topProjects: "Built an open-source study assistant https://example.com",
  additionalComments: "Excited to contribute!",
  dataConsent: "true",
  "Committee Track": "injected-id",
  "Preferred Committee": "injected",
  Specialization: "injected",
  "Membership Status": "Active",
  "Previous Teaching or Mentoring Experience": "Yes",
};

const BASE_INSTRUCTOR_FIELDS: Record<string, unknown> = {
  ...BASE_MEMBER_FIELDS,
  firstName: "Sara",
  previousTeaching: "Yes",
  teachingDetails: "Mentored 20 students in Python bootcamps.",
  deliveryMode: "Offline (On Workspace's)",
  weeklyCommitment: "4–6 hours/week",
};

const ENV = {
  API_BASE_URL: "https://api.notion.com",
  API_VERSION: "2026-12-01",
  FORM_INTAKE_API_TOKEN: "intake-token-secret",
  DS_HR_PIPELINE: "442a2036-dda1-81c3-914c-000b83f47b94",
  DS_INSTRUCTOR_APPLICATIONS: "446a2036-dda1-8107-8cd6-000b89dded53",
};

function makeMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

function jsonRes(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Member & Instructor standalone helpers and validation", () => {
  it("composes names gracefully and normalizes URLs safely", () => {
    assert.equal(composeMemberApplicantName("", "El-Sayed"), "El-Sayed");
    assert.equal(composeInstructorApplicantName("Sara", "El-Sayed"), "Sara El-Sayed");
    assert.equal(normalizeMemberWebUrl("linkedin.com/in/test"), "https://linkedin.com/in/test");
    assert.equal(normalizeMemberWebUrl("javascript:alert(1)"), null);
    assert.equal(normalizeMemberWebUrl("http://insecure.example.com"), null);
    assert.equal(MEMBER_PRIMARY_TRACK_OPTIONS.length, 16);
  });

  it("validates instructor track choices against the current committee list", () => {
    const currentTrack = validateInstructorApplication(
      { ...BASE_INSTRUCTOR_FIELDS, primaryTrack: "New Committee" },
      VALID_PDF,
      ["New Committee"],
    );
    assert.equal(currentTrack.primaryTrack, "New Committee");
    assert.throws(() =>
      validateInstructorApplication(
        { ...BASE_INSTRUCTOR_FIELDS, primaryTrack: "Old Hardcoded Track" },
        VALID_PDF,
        ["New Committee"],
      ),
    );
  });

  it("enforces conditional Other text, single-choice options, PDF CV, and consent", () => {
    const valid = validateMemberApplication(BASE_MEMBER_FIELDS, VALID_PDF);
    assert.equal(valid.facultyOther, "");
    assert.equal(valid.universityOther, "");
    assert.equal(valid.departmentOther, "");
    assert.equal(valid.primaryTrackOther, "");
    assert.equal(valid.linkedinProfile, "https://linkedin.com/in/applicant");

    for (const [selKey, otherKey] of [
      ["faculty", "facultyOther"],
      ["university", "universityOther"],
      ["department", "departmentOther"],
      ["primaryTrack", "primaryTrackOther"],
    ]) {
      assert.throws(() =>
        validateMemberApplication({ ...BASE_MEMBER_FIELDS, [selKey]: "Other", [otherKey]: "" }, VALID_PDF),
      );
      const ok = validateMemberApplication(
        { ...BASE_MEMBER_FIELDS, [selKey]: "Other", [otherKey]: "Custom Value" },
        VALID_PDF,
      );
      assert.equal(ok[selKey as keyof typeof ok], "Other");
      assert.equal(ok[otherKey as keyof typeof ok], "Custom Value");
    }

    assert.throws(() =>
      validateMemberApplication(
        { ...BASE_MEMBER_FIELDS, faculty: ["Faculty of Science", "Other"] },
        VALID_PDF,
      ),
    );
    assert.throws(() =>
      validateInstructorApplication(
        { ...BASE_INSTRUCTOR_FIELDS, weeklyCommitment: "2-4 hours/week" },
        VALID_PDF,
        ["Agentic AI", "Other"],
      ),
    );
    assert.equal(
      validateInstructorApplication(
        { ...BASE_INSTRUCTOR_FIELDS, previousTeaching: "No", teachingDetails: "stale" },
        VALID_PDF,
        ["Agentic AI", "Other"],
      ).teachingDetails,
      "",
    );
    assert.throws(() =>
      validateMemberApplication({ ...BASE_MEMBER_FIELDS, firstName: "" }, VALID_PDF),
    );
    assert.throws(() =>
      validateInstructorApplication({ ...BASE_INSTRUCTOR_FIELDS, firstName: " " }, VALID_PDF, [
        "Agentic AI",
        "Other",
      ]),
    );
    assert.throws(() =>
      validateMemberApplication(
        { ...BASE_MEMBER_FIELDS, linkedinProfile: "https://example.com/in/applicant" },
        VALID_PDF,
      ),
    );
    assert.throws(() =>
      validateMemberApplication(
        { ...BASE_MEMBER_FIELDS, linkedinProfile: "https://linkedin.com/" },
        VALID_PDF,
      ),
    );
    assert.throws(() =>
      validateMemberApplication(
        { ...BASE_MEMBER_FIELDS, github: "https://gitlab.com/applicant" },
        VALID_PDF,
      ),
    );
    assert.throws(() =>
      validateMemberApplication({ ...BASE_MEMBER_FIELDS, github: "https://github.com/" }, VALID_PDF),
    );
    assert.equal(
      validateMemberApplication(
        { ...BASE_MEMBER_FIELDS, linkedinProfile: "https://eg.linkedin.com/in/applicant" },
        VALID_PDF,
      ).linkedinProfile,
      "https://eg.linkedin.com/in/applicant",
    );
    assert.equal(
      validateMemberApplication(
        { ...BASE_MEMBER_FIELDS, github: "https://github.com/user-123" },
        VALID_PDF,
      ).github,
      "https://github.com/user-123",
    );
    assert.equal(
      fs.readFileSync("src/forms/MemberApplicationForm.tsx", "utf8").includes("member-website"),
      false,
    );
    assert.equal(
      fs
        .readFileSync("src/forms/InstructorApplicationForm.tsx", "utf8")
        .includes("instructor-website"),
      false,
    );

    assert.throws(() =>
      validateMemberApplication({ ...BASE_MEMBER_FIELDS, dataConsent: "false" }, VALID_PDF),
    );

    assert.ok(validatePdfFile(VALID_PDF));
    assert.throws(() => validatePdfFile({ ...VALID_PDF, filename: "resume.docx" }));
    assert.throws(() => validatePdfFile({ ...VALID_PDF, mimeType: "image/png" }));
    assert.throws(() =>
      validatePdfFile({ ...VALID_PDF, bytes: new TextEncoder().encode("fake") }),
    );
    assert.throws(() => validatePdfFile({ ...VALID_PDF, size: MAX_PDF_CV_BYTES + 1 }));
  });
});

describe("Member & Instructor Notion routing via FORM_INTAKE", () => {
  it("writes Member applications ONLY to DS_HR_PIPELINE with exact names", async () => {
    const cfg = loadServerConfig(ENV);
    const created: { parentDs: string; props: Record<string, unknown> }[] = [];
    const client = createNotionClient({
      config: cfg,
      fetcher: async (url, init) => {
        if (url.endsWith("/v1/file_uploads")) return jsonRes(200, { id: "fu-member-1" });
        if (url.endsWith("/send")) return jsonRes(200, { id: "fu-member-1", status: "uploaded" });
        if (url.endsWith("/v1/pages")) {
          const body = JSON.parse(String(init?.body));
          created.push({ parentDs: body.parent.data_source_id, props: body.properties });
          return jsonRes(200, { id: "page-hr-1" });
        }
        return jsonRes(404, {});
      },
    });
    const service = createMemberApplicationService({ config: cfg, client });
    const input = validateMemberApplication(BASE_MEMBER_FIELDS, VALID_PDF);
    const receipt = await service.submitMemberApplication(input);

    assert.match(receipt.reference, /^APP-/);
    assert.equal(created.length, 1);
    assert.equal(created[0].parentDs, ENV.DS_HR_PIPELINE);
    assert.deepEqual(created[0].props[HR_PIPELINE_PROPERTIES.title], {
      title: [{ text: { content: "Sara El-Sayed" } }],
    });
    assert.equal("Applicant Name" in created[0].props, false);
    assert.equal("Previous Teaching or Mentoring Experience" in created[0].props, false);
    assert.equal("Committee Track" in created[0].props, false);
    assert.equal("Specialization" in created[0].props, false);
    assert.equal("Membership Status" in created[0].props, false);

    await assert.rejects(
      () => service.submitMemberApplication(input),
      (err: unknown) => err instanceof AppError && err.code === "DUPLICATE_SUBMISSION",
    );
  });

  it("writes Instructor applications ONLY to DS_INSTRUCTOR_APPLICATIONS", async () => {
    const cfg = loadServerConfig(ENV);
    const created: { parentDs: string; props: Record<string, unknown> }[] = [];
    const client = createNotionClient({
      config: cfg,
      fetcher: async (url, init) => {
        if (url.endsWith("/v1/file_uploads")) return jsonRes(200, { id: "fu-ins-1" });
        if (url.endsWith("/send")) return jsonRes(200, { id: "fu-ins-1", status: "uploaded" });
        if (url.endsWith("/v1/pages")) {
          const body = JSON.parse(String(init?.body));
          created.push({ parentDs: body.parent.data_source_id, props: body.properties });
          return jsonRes(200, { id: "page-ins-1" });
        }
        return jsonRes(404, {});
      },
    });
    const service = createInstructorApplicationService({ config: cfg, client });
    const input = validateInstructorApplication(BASE_INSTRUCTOR_FIELDS, VALID_PDF, [
      "Agentic AI",
      "Other",
    ]);
    const receipt = await service.submitInstructorApplication(input);

    assert.match(receipt.reference, /^INS-/);
    assert.equal(created.length, 1);
    assert.equal(created[0].parentDs, ENV.DS_INSTRUCTOR_APPLICATIONS);
    assert.deepEqual(created[0].props[INSTRUCTOR_APPLICATION_PROPERTIES.title], {
      title: [{ text: { content: "Sara El-Sayed" } }],
    });
    assert.deepEqual(created[0].props["Previous Teaching or Mentoring Experience"], {
      select: { name: "Yes" },
    });
    assert.deepEqual(created[0].props["Preferred Session Delivery Mode"], {
      select: { name: "Offline (On Workspace's)" },
    });
    assert.deepEqual(created[0].props["Weekly Time Commitment"], {
      select: { name: "4–6 hours/week" },
    });
    assert.equal("Public Profile" in created[0].props, false);
    assert.equal("Instructor Status" in created[0].props, false);
  });

  it("fails honestly with UPSTREAM_ACCESS_DENIED when file_uploads returns 403", async () => {
    const cfg = loadServerConfig(ENV);
    const client = createNotionClient({
      config: cfg,
      fetcher: async () => jsonRes(403, { code: "restricted_resource" }),
    });
    const service = createMemberApplicationService({ config: cfg, client });
    const input = validateMemberApplication(BASE_MEMBER_FIELDS, VALID_PDF);
    await assert.rejects(
      () => service.submitMemberApplication(input),
      (err: unknown) => err instanceof AppError && err.code === "UPSTREAM_ACCESS_DENIED",
    );
  });
});

describe("Two public application pages, forms, drafts & obsolete UI removed", () => {
  it("keeps distinct draft keys for Student and Instructor forms and strips sensitive values", () => {
    const storage = makeMemoryStorage();
    const now = 1_000_000;

    saveInstructorDraft(
      {
        ...EMPTY_INSTRUCTOR_DRAFT,
        lastName: "I1",
        previousTeaching: "No",
        teachingDetails: "clear-me",
      },
      { storage, now },
    );

    assert.equal(new Set([MEMBER_DRAFT_STORAGE_KEY, INSTRUCTOR_DRAFT_STORAGE_KEY, COURSE_REG_DRAFT_STORAGE_KEY, "online:draft:student:v1"]).size, 4);
    assert.equal(loadInstructorDraft({ storage, now: now + 1000 })?.values.teachingDetails, "");
    clearInstructorDraft({ storage });
    assert.equal(loadInstructorDraft({ storage, now: now + 1000 }), null);

    saveInstructorDraft({ ...EMPTY_INSTRUCTOR_DRAFT, lastName: "Old" }, { storage, now });
    assert.equal(loadInstructorDraft({ storage, now: now + MEMBER_DRAFT_TTL_MS + 1 }), null);
  });

  it("exposes only membership and course registration pages while keeping backends separate", () => {
    // Obsolete combined universal form files stay removed
    assert.equal(fs.existsSync("src/forms/RecruitmentForm.tsx"), false);
    assert.equal(fs.existsSync("src/forms/ApplicationForm.tsx"), false);
    assert.equal(fs.existsSync("src/pages/Forms.tsx"), false);

    // All four backend handlers & route adapters exist
    assert.ok(fs.existsSync("server/handlers/v1/applications.ts"));
    assert.ok(fs.existsSync("server/handlers/v1/instructor-applications.ts"));
    assert.ok(fs.existsSync("server/handlers/v1/student-applications.ts"));
    assert.ok(fs.existsSync("server/handlers/v1/course-registrations.ts"));
    assert.ok(fs.existsSync("app/api/v1/applications/route.ts"));
    assert.ok(fs.existsSync("app/api/v1/instructor-applications/route.ts"));
    assert.ok(fs.existsSync("app/api/v1/student-applications/route.ts"));
    assert.ok(fs.existsSync("app/api/v1/course-registrations/route.ts"));

    // Only the membership and course-registration journeys remain public.
    assert.ok(fs.existsSync("src/views/MemberApplicationPage.tsx"));
    assert.ok(fs.existsSync("src/views/CourseRegistrationPage.tsx"));
    assert.ok(fs.existsSync("app/apply/member/page.tsx"));
    assert.ok(fs.existsSync("app/courses/register/page.tsx"));
    assert.equal(fs.existsSync("src/views/InstructorApplicationPage.tsx"), false);
    assert.equal(fs.existsSync("src/views/StudentApplicationPage.tsx"), false);
    assert.equal(fs.existsSync("app/apply/instructor/page.tsx"), false);
    assert.equal(fs.existsSync("app/apply/student/page.tsx"), false);
    assert.ok(fs.existsSync("src/forms/MemberApplicationForm.tsx"));
    assert.ok(fs.existsSync("src/forms/InstructorApplicationForm.tsx"));
    assert.ok(fs.existsSync("src/forms/StudentApplicationForm.tsx"));
    assert.ok(fs.existsSync("src/forms/CourseRegistrationForm.tsx"));
    assert.ok(fs.existsSync("src/forms/member-draft.ts"));
    assert.ok(fs.existsSync("src/forms/course-registration-draft.ts"));
    assert.ok(fs.existsSync("src/services/member-application.ts"));
    assert.ok(fs.existsSync("src/services/course-registration.ts"));
    assert.ok(fs.existsSync("app/not-found.tsx"));

    const routerSrc = fs.readFileSync("src/lib/router.ts", "utf8");
    assert.equal(routerSrc.includes("apply-student"), false);
    assert.ok(routerSrc.includes("apply-member"));
    assert.equal(routerSrc.includes("apply-instructor"), false);
    assert.ok(routerSrc.includes("courses-register"));
    assert.equal(pathnameToPageKey("/apply/student"), "not-found");
    assert.equal(pathnameToPageKey("/apply/instructor"), "not-found");
    assert.equal(pathnameToPageKey("/apply/member"), "apply-member");
    assert.equal(pathnameToPageKey("/courses/register"), "courses-register");

    const instructorSrc = fs.readFileSync("src/forms/InstructorApplicationForm.tsx", "utf8");
    const studentSrc = fs.readFileSync("src/forms/StudentApplicationForm.tsx", "utf8");
    const memberSrc = fs.readFileSync("src/forms/MemberApplicationForm.tsx", "utf8");
    const courseRegSrc = fs.readFileSync("src/forms/CourseRegistrationForm.tsx", "utf8");
    assert.equal(instructorSrc.includes("First Learning Track"), false);
    assert.equal(memberSrc.includes("First Learning Track"), false);
    assert.equal(memberSrc.includes("Previous Teaching"), false);
    assert.equal(studentSrc.includes("University Student ID"), false);
    assert.equal(studentSrc.includes("FileUpload"), false);
    assert.equal(courseRegSrc.includes("FileUpload"), false);

    // Home and the instructor directory fetch live committees/tracks.
    const homeSrc = fs.readFileSync("src/views/Home.tsx", "utf8");
    const instructorsSrc = fs.readFileSync("src/views/Instructors.tsx", "utf8");
    const committeesCompSrc = fs.readFileSync("src/components/Committees.tsx", "utf8");
    const socialSrc = fs.readFileSync("src/components/Social.tsx", "utf8");
    assert.equal(homeSrc.includes("<CommitteeExplorer"), false);
    assert.ok(homeSrc.includes('fetchCommittees(lang, "instructor", signal)'));
    assert.ok(homeSrc.includes('href("apply", "member")'));
    assert.ok(homeSrc.includes('href("courses", "register")'));
    assert.equal(homeSrc.includes('href("apply", "student")'), false);
    assert.equal(homeSrc.includes('href("apply", "instructor")'), false);
    assert.ok(instructorsSrc.includes("<CommitteeExplorer"));
    assert.ok(committeesCompSrc.includes('fetchCommittees(lang, "instructor", signal)'));
    assert.equal(committeesCompSrc.includes('href("apply", "student")'), false);
    assert.equal(committeesCompSrc.includes('href("apply", "instructor")'), false);
    assert.ok(committeesCompSrc.includes('href("apply", "member")'));
    assert.equal(socialSrc.includes("discord"), false);
    assert.equal(socialSrc.includes("is-placeholder"), false);
  });
});
