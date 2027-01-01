import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import {
  EMPTY_STUDENT_DRAFT,
  STUDENT_DRAFT_STORAGE_KEY,
  STUDENT_DRAFT_TTL_MS,
  STUDENTS_NOTION_PROPERTIES,
  countStudentNameParts,
  normalizeStudentFullName,
} from "../shared/student-application.ts";
import { loadServerConfig } from "../server/config/env.ts";
import { createNotionClient } from "../server/notion/client.ts";
import {
  buildNewStudentProperties,
  buildStudentFormProperties,
  createStudentApplicationService,
} from "../server/notion/student-application.ts";
import { AppError } from "../server/security/errors.ts";
import { validateStudentApplicationPayload } from "../server/validation/student-application.ts";
import { handleStudentApplication } from "../server/handlers/v1/student-applications.ts";
import type { HttpResponseLike } from "../server/http.ts";
import {
  clearStudentDraft,
  loadStudentDraft,
  saveStudentDraft,
  type StorageLike,
} from "../src/forms/student-draft.ts";

const VALID_PAYLOAD: Record<string, unknown> = {
  fullName: "  Ahmed   Mohamed   Ali  ",
  whatsAppNumber: "+20 100 000 0000",
  email: "Student@Example.COM",
  university: "Capital University",
  universityOther: "",
  faculty: "Faculty of Computers and Artificial Intelligence",
  facultyOther: "",
  department: "Artificial Intelligence (AI)",
  departmentOther: "",
  academicYear: "Year 2",
  firstLearningTrack: "Classical Machine Learning",
  firstLearningTrackOther: "",
  secondLearningTrack: "Computer Vision",
  secondLearningTrackOther: "",
  dataConsent: true,
};

const STUDENT_COURSE_TITLES = [
  "Classical Machine Learning",
  "Computer Vision",
  "DevOps",
  "Cybersecurity",
  "Other",
];

const OPEN_COURSES = [
  {
    id: "course-ml",
    title: "Classical Machine Learning",
    summary: "",
    description: [],
    outcomes: [],
    category: "Machine Learning",
    level: "Beginner",
    delivery: "Online",
  },
  {
    id: "course-cv",
    title: "Computer Vision",
    summary: "",
    description: [],
    outcomes: [],
    category: "Computer Vision",
    level: "Beginner",
    delivery: "Online",
  },
];

const API_VALID_PAYLOAD = {
  ...VALID_PAYLOAD,
  firstLearningTrack: "course-ml",
  secondLearningTrack: "course-cv",
};

const ENV = {
  API_BASE_URL: "https://api.notion.com",
  API_VERSION: "2026-12-01",
  STUDENT_REGISTRATION_API_TOKEN: "student-token-secret",
  DS_STUDENTS: "442a2036-dda1-8115-a863-000b52ecb84c",
};

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function jsonRes(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function validateStudent(payload: Record<string, unknown>) {
  return validateStudentApplicationPayload(payload, STUDENT_COURSE_TITLES);
}

function makeMockRes(): {
  res: HttpResponseLike;
  headers: Record<string, string>;
  getBody: () => string;
} {
  const headers: Record<string, string> = {};
  let body = "";
  return {
    headers,
    getBody: () => body,
    res: {
      statusCode: 200,
      setHeader(name: string, value: string) {
        headers[name.toLowerCase()] = value;
      },
      end(chunk = "") {
        body = chunk;
      },
    },
  };
}

describe("Student Application validation rules", () => {
  it("validates learning tracks against supplied registration-open courses", () => {
    const currentOptions = ["New Open Course"];
    const input = validateStudentApplicationPayload(
      { ...VALID_PAYLOAD, firstLearningTrack: "New Open Course", secondLearningTrack: "" },
      currentOptions,
    );
    assert.equal(input.firstLearningTrack, "New Open Course");
    assert.throws(() =>
      validateStudentApplicationPayload(
        { ...VALID_PAYLOAD, firstLearningTrack: "Closed Course" },
        currentOptions,
      ),
    );
  });

  it("accepts Arabic and Latin names with 3+ parts and collapses whitespace", () => {
    const en = validateStudent(VALID_PAYLOAD);
    assert.equal(en.fullName, "Ahmed Mohamed Ali");
    assert.equal(en.email, "student@example.com");

    const en4 = validateStudent({
      ...VALID_PAYLOAD,
      fullName: "Abdelrahman Yasser Mohamed Hassan",
    });
    assert.equal(countStudentNameParts(en4.fullName), 4);

    const ar = validateStudent({
      ...VALID_PAYLOAD,
      fullName: "  أحمد   محمد   علي  ",
    });
    assert.equal(ar.fullName, "أحمد محمد علي");
    assert.equal(normalizeStudentFullName("  أحمد  محمد  "), "أحمد محمد");
  });

  it("rejects names with fewer than three parts", () => {
    for (const bad of ["", "Ahmed", "Ahmed Mohamed", "أحمد محمد"]) {
      assert.throws(
        () => validateStudent({ ...VALID_PAYLOAD, fullName: bad }),
        (err: unknown) => err instanceof AppError && err.code === "INVALID_PAYLOAD",
      );
    }
  });

  it("rejects invalid email, phone, select options, multi-values, and missing consent", () => {
    assert.throws(() =>
      validateStudent({ ...VALID_PAYLOAD, email: "bad-email" }),
    );
    assert.throws(() =>
      validateStudent({ ...VALID_PAYLOAD, whatsAppNumber: "123" }),
    );
    assert.throws(() =>
      validateStudent({ ...VALID_PAYLOAD, university: "Unknown Uni" }),
    );
    assert.throws(() =>
      validateStudent({
        ...VALID_PAYLOAD,
        academicYear: ["Year 1", "Year 2"],
      }),
    );
    assert.throws(() =>
      validateStudent({
        ...VALID_PAYLOAD,
        firstLearningTrack: "Media Committee",
      }),
    );
    assert.throws(
      () => validateStudent({ ...VALID_PAYLOAD, dataConsent: false }),
      (err: unknown) => err instanceof AppError && err.code === "MISSING_CONSENT",
    );
  });

  it("rejects legacy University Student ID and unexpected injected fields", () => {
    for (const key of ["universityStudentId", "University Student ID", "studentId"]) {
      assert.throws(
        () => validateStudent({ ...VALID_PAYLOAD, [key]: "2024001" }),
        (err: unknown) => err instanceof AppError && err.code === "INVALID_PAYLOAD",
      );
    }
    assert.throws(() =>
      validateStudent({ ...VALID_PAYLOAD, status: "Active" }),
    );
    assert.throws(() =>
      validateStudent({ ...VALID_PAYLOAD, primaryTrack: "Agentic AI" }),
    );
  });

  it("enforces first required, second optional, no duplicates, and conditional Other fields", () => {
    const oneTrack = validateStudent({
      ...VALID_PAYLOAD,
      secondLearningTrack: "",
      secondLearningTrackOther: "ignored",
    });
    assert.equal(oneTrack.secondLearningTrack, "");
    assert.equal(oneTrack.secondLearningTrackOther, "");

    assert.throws(() =>
      validateStudent({ ...VALID_PAYLOAD, firstLearningTrack: "" }),
    );
    assert.throws(() =>
      validateStudent({
        ...VALID_PAYLOAD,
        firstLearningTrack: "DevOps",
        secondLearningTrack: "DevOps",
      }),
    );

    const otherFirst = validateStudent({
      ...VALID_PAYLOAD,
      university: "Other",
      universityOther: "Alexandria University",
      faculty: "Other",
      facultyOther: "Data Science",
      department: "Other",
      departmentOther: "Bioinformatics",
      firstLearningTrack: "Other",
      firstLearningTrackOther: "Quantum Computing",
      secondLearningTrack: "Cybersecurity",
      secondLearningTrackOther: "",
    });
    assert.equal(otherFirst.university, "Other");
    assert.equal(otherFirst.universityOther, "Alexandria University");
    assert.equal(otherFirst.firstLearningTrack, "Other");
    assert.equal(otherFirst.firstLearningTrackOther, "Quantum Computing");

    const otherSecond = validateStudent({
      ...VALID_PAYLOAD,
      firstLearningTrack: "Cybersecurity",
      firstLearningTrackOther: "",
      secondLearningTrack: "Other",
      secondLearningTrackOther: "Robotics",
    });
    assert.equal(otherSecond.secondLearningTrack, "Other");
    assert.equal(otherSecond.secondLearningTrackOther, "Robotics");

    // Duplicate "Other" in both learning tracks must also be rejected.
    assert.throws(() =>
      validateStudent({
        ...VALID_PAYLOAD,
        firstLearningTrack: "Other",
        firstLearningTrackOther: "Quantum Computing",
        secondLearningTrack: "Other",
        secondLearningTrackOther: "Robotics",
      }),
    );
  });
});

describe("Notion Students mapping, deduplication & strict isolation", () => {
  it("never falls back to FORM_INTAKE_API_TOKEN when student token is missing", async () => {
    const cfg = loadServerConfig({
      API_BASE_URL: "https://api.notion.com",
      API_VERSION: "2026-12-01",
      FORM_INTAKE_API_TOKEN: "hr-only-token",
      DS_STUDENTS: "442a2036-dda1-8115-a863-000b52ecb84c",
    });
    const service = createStudentApplicationService({
      config: cfg,
      client: createNotionClient({ config: cfg }),
    });
    const input = validateStudent(VALID_PAYLOAD);
    await assert.rejects(
      () => service.submitStudentApplication(input),
      (err: unknown) =>
        err instanceof AppError &&
        err.code === "MISSING_CONFIGURATION" &&
        err.message.includes("STUDENT_REGISTRATION_API_TOKEN"),
    );
  });

  it("creates new Students record with Prospect + Registration Date and writes nowhere else", async () => {
    const cfg = loadServerConfig(ENV);
    const writes: { url: string; method: string; body: Record<string, unknown> }[] = [];
    const client = createNotionClient({
      config: cfg,
      fetcher: async (url, init) => {
        if (url.includes("/query")) {
          return jsonRes(200, { results: [], has_more: false, next_cursor: null });
        }
        writes.push({
          url,
          method: init?.method ?? "GET",
          body: JSON.parse(String(init?.body ?? "{}")),
        });
        return jsonRes(200, { id: "new-student-page" });
      },
    });
    const service = createStudentApplicationService({
      config: cfg,
      client,
      now: () => Date.parse("2026-12-30T22:55:00.000Z"),
    });

    const input = validateStudent(VALID_PAYLOAD);
    const receipt = await service.submitStudentApplication(input);
    assert.equal(receipt.outcome, "created");
    assert.match(receipt.reference, /^STU-/);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].method, "POST");
    assert.equal(
      (writes[0].body.parent as { data_source_id: string }).data_source_id,
      ENV.DS_STUDENTS,
    );

    const props = writes[0].body.properties as Record<string, unknown>;
    assert.deepEqual(props[STUDENTS_NOTION_PROPERTIES.status], { status: { name: "Prospect" } });
    assert.deepEqual(props[STUDENTS_NOTION_PROPERTIES.registrationDate], {
      date: { start: "2026-12-30T22:55:00.000Z" },
    });
    assert.deepEqual(props[STUDENTS_NOTION_PROPERTIES.fullName], {
      title: [{ text: { content: "Ahmed Mohamed Ali" } }],
    });
    // Never touches forbidden/unrelated properties
    for (const forbidden of [
      "Student ID",
      "University Student ID",
      "Course Preferences",
      "ONLINE Member",
      "Notes",
      "Primary Track Applying For",
      "Specialization",
      "Committee Track",
      "Preferred Committee",
    ]) {
      assert.equal(forbidden in props, false, `Must not write ${forbidden}`);
    }
    // Verify mapping helper shapes directly
    const newProps = buildNewStudentProperties(input, "2026-12-30T22:55:00.000Z");
    assert.ok(newProps["Registration Date"]);
    const updateProps = buildStudentFormProperties(input);
    assert.equal("Status" in updateProps, false);
    assert.equal("Registration Date" in updateProps, false);
  });

  it("reuses and updates existing Students record by normalized email without overwriting internal fields", async () => {
    const cfg = loadServerConfig(ENV);
    const calls: { url: string; method: string; body: Record<string, unknown> }[] = [];
    const client = createNotionClient({
      config: cfg,
      fetcher: async (url, init) => {
        if (url.includes("/query")) {
          return jsonRes(200, { results: [{ id: "existing-stu-1", properties: {} }] });
        }
        calls.push({
          url,
          method: init?.method ?? "GET",
          body: JSON.parse(String(init?.body ?? "{}")),
        });
        return jsonRes(200, { id: "existing-stu-1" });
      },
    });
    const service = createStudentApplicationService({ config: cfg, client });
    const input = validateStudent(VALID_PAYLOAD);

    // Concurrent retry serializes to one update (no duplicate creation).
    const [r1, r2] = await Promise.all([
      service.submitStudentApplication(input),
      service.submitStudentApplication(input),
    ]);
    assert.equal(r1.outcome, "updated");
    assert.equal(r2.outcome, "updated");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, "PATCH");
    const props = calls[0].body.properties as Record<string, unknown>;
    assert.equal("Status" in props, false);
    assert.equal("Registration Date" in props, false);
    assert.equal("Student ID" in props, false);
    assert.equal("Notes" in props, false);
    assert.equal("Course Preferences" in props, false);
    assert.equal("ONLINE Member" in props, false);
  });

  it("enforces HTTP method, content-type, privacy, and non-sensitive receipt", async () => {
    const getRes = makeMockRes();
    await handleStudentApplication(
      { method: "GET", url: "/api/v1/student-applications" },
      getRes.res,
      {
        listOpenCourses: async () => OPEN_COURSES,
        submitStudentApplication: async () => ({ reference: "STU-1", outcome: "created" }),
      },
    );
    assert.equal(getRes.res.statusCode, 405);

    const wrongType = makeMockRes();
    await handleStudentApplication(
      {
        method: "POST",
        url: "/api/v1/student-applications",
        headers: { "content-type": "text/plain" },
      },
      wrongType.res,
      {
        listOpenCourses: async () => OPEN_COURSES,
        submitStudentApplication: async () => ({ reference: "STU-1", outcome: "created" }),
      },
    );
    assert.equal(wrongType.res.statusCode, 415);

    const ok = makeMockRes();
    await handleStudentApplication(
      {
        method: "POST",
        url: "/api/v1/student-applications",
        headers: { "content-type": "application/json" },
        body: API_VALID_PAYLOAD,
      },
      ok.res,
      {
        listOpenCourses: async () => OPEN_COURSES,
        submitStudentApplication: async (input) => {
          assert.equal(input.firstLearningTrack, "Classical Machine Learning");
          assert.equal(input.secondLearningTrack, "Computer Vision");
          return { reference: "STU-ABC123", outcome: "created" };
        },
      },
    );
    assert.equal(ok.res.statusCode, 201);
    assert.equal(ok.headers["cache-control"], "no-store");
    const body = ok.getBody();
    assert.equal(body.includes("student@example.com"), false);
    assert.equal(body.includes("+20"), false);
    assert.equal(body.includes("442a2036"), false);
    assert.equal(JSON.parse(body).data.reference, "STU-ABC123");

    const rejected = makeMockRes();
    await handleStudentApplication(
      {
        method: "POST",
        url: "/api/v1/student-applications",
        headers: { "content-type": "application/json" },
        body: { ...API_VALID_PAYLOAD, firstLearningTrack: "closed-course-id" },
      },
      rejected.res,
      {
        listOpenCourses: async () => OPEN_COURSES,
        submitStudentApplication: async () => {
          throw new Error("Ineligible tracks must not be submitted.");
        },
      },
    );
    assert.equal(rejected.res.statusCode, 422);
  });
});

describe("Student draft isolation & scope separation", () => {
  it("uses a dedicated draft key, expires after 7 days, strips consent, and clears safely", () => {
    const storage = makeMemoryStorage();
    const now = 5_000_000;

    saveStudentDraft(
      {
        ...EMPTY_STUDENT_DRAFT,
        fullName: "Ahmed Mohamed Ali",
        firstLearningTrack: "DevOps",
        secondLearningTrack: "DevOps", // duplicate stripped on save/restore
        university: "Capital University",
        universityOther: "stale",
        dataConsent: true as unknown as string,
      } as typeof EMPTY_STUDENT_DRAFT,
      { storage, now },
    );
    const raw = storage.getItem(STUDENT_DRAFT_STORAGE_KEY) ?? "";
    assert.equal(raw.includes("dataConsent"), false);
    assert.equal(STUDENT_DRAFT_STORAGE_KEY, "online:draft:student:v1");

    const loaded = loadStudentDraft({ storage, now: now + 1000 });
    assert.equal(loaded?.values.fullName, "Ahmed Mohamed Ali");
    assert.equal(loaded?.values.secondLearningTrack, "");
    assert.equal(loaded?.values.universityOther, "");

    clearStudentDraft({ storage });
    assert.equal(loadStudentDraft({ storage, now: now + 1000 }), null);

    saveStudentDraft({ ...EMPTY_STUDENT_DRAFT, fullName: "Old Draft Name" }, { storage, now });
    assert.equal(loadStudentDraft({ storage, now: now + STUDENT_DRAFT_TTL_MS + 1 }), null);
    assert.equal(loadStudentDraft({ storage: null }), null);
  });

  it("keeps Student Application separate from Member, Instructor, Course Registration, and Committees", () => {
    const formSrc = fs.readFileSync("src/forms/StudentApplicationForm.tsx", "utf8");
    assert.equal(formSrc.includes("University Student ID"), false);
    assert.equal(formSrc.includes("/committees"), false);
    assert.equal(formSrc.includes("course-registrations"), false);
    assert.equal(formSrc.includes("Primary Track Applying For"), false);
    assert.equal(formSrc.includes('type="checkbox"'), false); // Consent is rendered via <Consent /> only
    assert.ok(fs.existsSync("src/forms/InstructorApplicationForm.tsx"));
    assert.ok(fs.existsSync("src/forms/MemberApplicationForm.tsx"));
    assert.ok(fs.existsSync("src/forms/CourseRegistrationForm.tsx"));
    const memberSrc = fs.readFileSync("src/forms/MemberApplicationForm.tsx", "utf8");
    const courseRegSrc = fs.readFileSync("src/forms/CourseRegistrationForm.tsx", "utf8");
    assert.equal(memberSrc.includes("student-applications"), false);
    assert.equal(courseRegSrc.includes("student-applications"), false);
    assert.equal(courseRegSrc.includes("First Learning Track"), false);
    assert.ok(fs.existsSync("server/handlers/v1/course-registrations.ts"));
    assert.ok(fs.existsSync("app/api/v1/course-registrations/route.ts"));
  });
});
