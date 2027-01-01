import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getMissingIntegrationConfig,
  loadServerConfig,
  normalizeDataSourceId,
} from "../server/config/env.ts";
import { createPublicCache } from "../server/cache/public-cache.ts";
import { createNotionClient } from "../server/notion/client.ts";
import { createCourseRegistrationService } from "../server/notion/course-registration.ts";
import { requireDataSource } from "../server/notion/data-sources.ts";
import { createCmsService } from "../server/notion/queries.ts";
import type { NotionPageObject } from "../server/notion/types.ts";
import { AppError } from "../server/security/errors.ts";
import { verifyAntiSpam } from "../server/security/anti-spam.ts";
import { createRateLimiter } from "../server/security/rate-limit.ts";
import { validateCourseRegistration } from "../server/validation/course-registration.ts";
import { validatePdfFile } from "../server/validation/pdf.ts";
import { handleHealth } from "../server/handlers/v1/health.ts";
import { handleHome } from "../server/handlers/v1/home.ts";
import { handleNewsList } from "../server/handlers/v1/news/index.ts";
import { handleEventsList } from "../server/handlers/v1/events.ts";
import { handleOpenCourses } from "../server/handlers/v1/courses/open-for-registration.ts";
import { handleInstructors } from "../server/handlers/v1/instructors.ts";
import { handlePublicMedia } from "../server/handlers/v1/media.ts";
import { createRuntime } from "../server/runtime.ts";
import type { HttpResponseLike } from "../server/http.ts";

function jsonRes(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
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

const BASE_ENV = {
  API_BASE_URL: "https://api.notion.com",
  API_VERSION: "2026-12-01",
  PUBLIC_CONTENT_API_TOKEN: "pub-secret-never-leak",
  FORM_INTAKE_API_TOKEN: "intake-secret-never-leak",
  STUDENT_REGISTRATION_API_TOKEN: "student-secret-never-leak",
  COMMITTEES: "446a2036-dda1-8119-904a-000bca80f9ae",
  DS_NEWS: "442a2036-dda1-8110-86fc-000bbe6ec88d",
  DS_EVENTS: "442a2036-dda1-8175-9310-000b5fbc255d",
  DS_COURSES: "442a2036-dda1-81b1-ad06-000b1358d955",
  DS_INSTRUCTORS: "442a2036-dda1-815d-aed2-000b8f8fb931",
  DS_HR_PIPELINE: "442a2036-dda1-81c3-914c-000b83f47b94",
  DS_INSTRUCTOR_APPLICATIONS: "446a2036-dda1-8107-8cd6-000b89dded53",
  DS_STUDENTS: "442a2036-dda1-8115-a863-000b52ecb84c",
  DS_ENROLLMENTS: "442a2036-dda1-8143-9842-000baa5acc36",
};

describe("canonical server config & integration isolation", () => {
  it("normalizes compact UUID, dashed UUID, and collection:// prefix", () => {
    assert.equal(
      normalizeDataSourceId("446a2036dda18119904a000bca80f9ae"),
      "446a2036-dda1-8119-904a-000bca80f9ae",
    );
    assert.equal(
      normalizeDataSourceId("collection://446a2036-dda1-8119-904a-000bca80f9ae"),
      "446a2036-dda1-8119-904a-000bca80f9ae",
    );
    assert.equal(normalizeDataSourceId("http://evil.example"), null);
  });

  it("reads exact canonical names only (ignores NOTION_* aliases) and never requires CLIENT_ID", () => {
    const ignoredAliases = loadServerConfig({
      NOTION_API_BASE_URL: "https://api.notion.com",
      NOTION_API_VERSION: "2026-12-01",
      NOTION_PUBLIC_CONTENT_TOKEN: "should-be-ignored",
      NOTION_DS_NEWS: "442a2036-dda1-8110-86fc-000bbe6ec88d",
      DS_COMMITTEES: "446a2036-dda1-8119-904a-000bca80f9ae",
    });
    assert.equal(ignoredAliases.apiBaseUrl, null);
    assert.equal(ignoredAliases.tokens.publicContent, null);
    assert.equal(ignoredAliases.dataSources.news, null);
    assert.equal(ignoredAliases.dataSources.committees, null);

    const canonical = loadServerConfig(BASE_ENV);
    assert.deepEqual(getMissingIntegrationConfig(canonical, "publicContent", ["news", "committees"]), []);
    assert.deepEqual(getMissingIntegrationConfig(canonical, "formIntake", ["hrPipeline"]), []);
    assert.deepEqual(getMissingIntegrationConfig(canonical, "studentRegistration", ["students"]), []);
  });

  it("enforces the three-integration permission matrix in code", async () => {
    const cfg = loadServerConfig(BASE_ENV);
    // PUBLIC_CONTENT cannot access private sources
    assert.throws(() => requireDataSource(cfg, "publicContent", "hrPipeline"));
    assert.throws(() => requireDataSource(cfg, "publicContent", "instructorApplications"));
    assert.throws(() => requireDataSource(cfg, "publicContent", "students"));
    assert.throws(() => requireDataSource(cfg, "publicContent", "enrollments"));

    // FORM_INTAKE cannot access student data or public CMS tables (only HR, Instructor Apps, Committees)
    assert.throws(() => requireDataSource(cfg, "formIntake", "students"));
    assert.throws(() => requireDataSource(cfg, "formIntake", "enrollments"));
    assert.throws(() => requireDataSource(cfg, "formIntake", "news"));

    // STUDENT_REGISTRATION cannot access HR or Instructor applications
    assert.throws(() => requireDataSource(cfg, "studentRegistration", "hrPipeline"));
    assert.throws(() => requireDataSource(cfg, "studentRegistration", "instructorApplications"));

    // PUBLIC_CONTENT is strictly read-only at the client layer
    const client = createNotionClient({ config: cfg });
    await assert.rejects(() =>
      client.createPage("publicContent", BASE_ENV.DS_NEWS, {}),
    );
    await assert.rejects(() => client.updatePage("publicContent", "p1", {}));
    await assert.rejects(() =>
      client.uploadFile("publicContent", {
        filename: "cv.pdf",
        mimeType: "application/pdf",
        bytes: new Uint8Array(),
      }),
    );
    await assert.rejects(() =>
      client.uploadFile("studentRegistration", {
        filename: "cv.pdf",
        mimeType: "application/pdf",
        bytes: new Uint8Array(),
      }),
    );
  });

  it("rejects missing API_BASE_URL, maps 404/403 cleanly, paginates, and retries 429", async () => {
    const missingCfg = loadServerConfig({ API_VERSION: "2026-12-01" });
    const clientMissing = createNotionClient({ config: missingCfg });
    await assert.rejects(
      () => clientMissing.getDataSourceSchema("publicContent", BASE_ENV.DS_NEWS),
      (err: unknown) =>
        err instanceof AppError &&
        err.code === "MISSING_CONFIGURATION" &&
        err.message.includes("API_BASE_URL"),
    );

    const cfg = loadServerConfig(BASE_ENV);
    let call = 0;
    const client = createNotionClient({
      config: cfg,
      sleep: async () => {},
      fetcher: async () => {
        call += 1;
        if (call === 1) return jsonRes(429, { code: "rate_limited" }, { "retry-after": "0" });
        if (call === 2) {
          return jsonRes(200, {
            results: [
              { id: "p1", properties: {} },
              { id: "archived", archived: true, properties: {} },
            ],
            has_more: true,
            next_cursor: "next-1",
          });
        }
        return jsonRes(200, { results: [{ id: "p2", properties: {} }], has_more: false });
      },
    });
    const rows = await client.queryDataSourceAll("publicContent", BASE_ENV.DS_NEWS);
    assert.equal(call, 3);
    assert.deepEqual(
      rows.map((r) => r.id),
      ["p1", "p2"],
    );
  });
});

describe("CMS filtering, privacy, media proxy, and health", () => {
  it("filters News, Events, Courses, Instructors strictly and hides private fields", async () => {
    const cfg = loadServerConfig(BASE_ENV);
    const newsPages: NotionPageObject[] = [
      {
        id: "n-pub",
        properties: {
          Status: { type: "status", status: { name: "Published" } },
          Channel: { type: "multi_select", multi_select: [{ name: "Website" }] },
          "Content Title": { type: "title", title: [{ plain_text: "Published Story" }] },
          "Excerpt English": { type: "rich_text", rich_text: [{ plain_text: "EN excerpt" }] },
          "Excerpt Arabic": { type: "rich_text", rich_text: [{ plain_text: "ملخص عربي" }] },
          "Publish Date": { type: "date", date: { start: "2026-12-20" } },
          Featured: { type: "checkbox", checkbox: true },
          Media: {
            type: "files",
            files: [{ type: "file", file: { url: "https://s3.example/temp-signed-url" } }],
          },
        },
      },
      {
        id: "n-draft",
        properties: {
          Status: { type: "status", status: { name: "Drafting" } },
          Channel: { type: "multi_select", multi_select: [{ name: "Website" }] },
          "Content Title": { type: "title", title: [{ plain_text: "Draft" }] },
        },
      },
    ];
    const eventPages: NotionPageObject[] = [
      {
        id: "e-up-1",
        properties: {
          "Public Event": { type: "checkbox", checkbox: true },
          Status: { type: "status", status: { name: "Confirmed" } },
          Event: { type: "title", title: [{ plain_text: "Later Event" }] },
          Start: { type: "date", date: { start: "2027-02-01T10:00:00Z" } },
        },
      },
      {
        id: "e-up-2",
        properties: {
          "Public Event": { type: "checkbox", checkbox: true },
          Status: { type: "status", status: { name: "Registration Open" } },
          Event: { type: "title", title: [{ plain_text: "Sooner Event" }] },
          Start: { type: "date", date: { start: "2027-01-10T10:00:00Z" } },
        },
      },
      {
        id: "e-cancel",
        properties: {
          "Public Event": { type: "checkbox", checkbox: true },
          Status: { type: "status", status: { name: "Cancelled" } },
          Event: { type: "title", title: [{ plain_text: "Cancelled" }] },
          Start: { type: "date", date: { start: "2027-01-15T10:00:00Z" } },
        },
      },
    ];
    const coursePages: NotionPageObject[] = [
      {
        id: "c-open",
        properties: {
          "Public Listing": { type: "checkbox", checkbox: true },
          Status: { type: "status", status: { name: "Registration Open" } },
          Course: { type: "title", title: [{ plain_text: "ML Foundations" }] },
          "What You'll Learn": {
            type: "rich_text",
            rich_text: [{ plain_text: "Problem framing; feature engineering; model evaluation." }],
          },
          Capacity: { type: "number", number: 30 },
        },
      },
      {
        id: "c-zero",
        properties: {
          "Public Listing": { type: "checkbox", checkbox: true },
          Status: { type: "status", status: { name: "Registration Open" } },
          Course: { type: "title", title: [{ plain_text: "Zero Capacity" }] },
          Capacity: { type: "number", number: 0 },
        },
      },
    ];
    const instructorPages: NotionPageObject[] = [
      {
        id: "i-pub",
        properties: {
          "Public Profile": { type: "checkbox", checkbox: true },
          "Instructor Status": { type: "status", status: { name: "Active" } },
          Name: { type: "title", title: [{ plain_text: "Approved Instructor" }] },
          Specialization: { type: "multi_select", multi_select: [{ name: "AI & ML" }] },
          Bio: { type: "rich_text", rich_text: [{ plain_text: "Teaches ML." }] },
          "LinkedIn Profile": { type: "url", url: "https://www.linkedin.com/in/approved-instructor" },
          GitHub: { type: "url", url: "https://github.com/approved-instructor" },
          "Portfolio / Personal Website": { type: "url", url: "javascript:alert(1)" },
          Email: { type: "email", email: "private@example.com" },
          "Hourly Rate": { type: "number", number: 999 },
          "Internal Notes": { type: "rich_text", rich_text: [{ plain_text: "SECRET" }] },
        },
      },
      {
        id: "i-split-name",
        properties: {
          "Public Profile": { type: "checkbox", checkbox: true },
          "Instructor Status": { type: "status", status: { name: "Active" } },
          Name: { type: "title", title: [] },
          "First Name": { type: "rich_text", rich_text: [{ plain_text: "Sara" }] },
          "Last Name": { type: "rich_text", rich_text: [{ plain_text: "Hassan" }] },
          Specialization: { type: "multi_select", multi_select: [{ name: "NLP" }] },
          "Portfolio / Personal Website": { type: "url", url: "https://sara.example.org" },
        },
      },
      {
        id: "i-prospect",
        properties: {
          "Public Profile": { type: "checkbox", checkbox: true },
          "Instructor Status": { type: "status", status: { name: "Prospect" } },
          Name: { type: "title", title: [{ plain_text: "Hidden Prospect" }] },
        },
      },
    ];

    const client = createNotionClient({
      config: cfg,
      fetcher: async (url) => {
        if (url.includes(BASE_ENV.DS_NEWS)) return jsonRes(200, { results: newsPages });
        if (url.includes(BASE_ENV.DS_EVENTS)) return jsonRes(200, { results: eventPages });
        if (url.includes(BASE_ENV.DS_COURSES)) return jsonRes(200, { results: coursePages });
        if (url.includes(BASE_ENV.DS_INSTRUCTORS)) return jsonRes(200, { results: instructorPages });
        if (url.includes(BASE_ENV.COMMITTEES)) return jsonRes(404, { code: "object_not_found" });
        return jsonRes(404, {});
      },
    });
    const cms = createCmsService({
      config: cfg,
      client,
      cache: createPublicCache(),
      now: () => Date.parse("2026-12-30T21:00:00Z"),
    });
    const runtime = { ...createRuntime(BASE_ENV), config: cfg, cms };

    const newsRes = makeMockRes();
    await handleNewsList({ method: "GET", url: "/api/v1/news?lang=ar" }, newsRes.res, runtime);
    assert.equal(JSON.parse(newsRes.getBody()).data.length, 1);
    assert.equal(newsRes.getBody().includes("temp-signed-url"), false);

    const eventsRes = makeMockRes();
    await handleEventsList(
      { method: "GET", url: "/api/v1/events?scope=upcoming&lang=en" },
      eventsRes.res,
      runtime,
    );
    assert.deepEqual(
      JSON.parse(eventsRes.getBody()).data.map((e: { id: string }) => e.id),
      ["e-up-2", "e-up-1"],
    );

    const coursesRes = makeMockRes();
    await handleOpenCourses(
      { method: "GET", url: "/api/v1/courses/open-for-registration?lang=en" },
      coursesRes.res,
      runtime,
    );
    assert.equal(coursesRes.getBody().includes("private-instructor-id"), false);
    const coursesData = JSON.parse(coursesRes.getBody()).data;
    assert.deepEqual(
      coursesData.map((c: { id: string }) => c.id),
      ["c-open"],
    );
    assert.deepEqual(coursesData[0].outcomes, [
      "Problem framing",
      "feature engineering",
      "model evaluation",
    ]);

    const insRes = makeMockRes();
    await handleInstructors({ method: "GET", url: "/api/v1/instructors?lang=en" }, insRes.res, runtime);
    const insData = JSON.parse(insRes.getBody()).data;
    assert.deepEqual(
      insData.map((i: { id: string }) => i.id),
      ["i-pub", "i-split-name"],
    );
    assert.equal(insData[0].linkedinUrl, "https://www.linkedin.com/in/approved-instructor");
    assert.equal(insData[0].githubUrl, "https://github.com/approved-instructor");
    assert.equal(insData[0].portfolioUrl, undefined);
    assert.equal(insData[1].name, "Sara Hassan");
    assert.equal(insData[1].portfolioUrl, "https://sara.example.org");
    assert.equal(insData[1].linkedinUrl, undefined);
    assert.equal(insData[1].githubUrl, undefined);
    assert.equal(JSON.stringify(insData).includes("private@example.com"), false);
    assert.equal(JSON.stringify(insData).includes("SECRET"), false);
    assert.equal(JSON.stringify(insData).includes("999"), false);

    const homeRes = makeMockRes();
    await handleHome({ method: "GET", url: "/api/v1/home?lang=en" }, homeRes.res, runtime);
    assert.equal(JSON.parse(homeRes.getBody()).meta.sources.committees.available, false);

    const badMedia = makeMockRes();
    await handlePublicMedia(
      {
        method: "GET",
        url: "/api/v1/media?source=hrPipeline&id=442a2036-dda1-81c3-914c-000b83f47b94&prop=cv",
      },
      badMedia.res,
      runtime,
    );
    assert.equal(badMedia.res.statusCode, 400);

    const healthRes = makeMockRes();
    await handleHealth({ method: "GET", url: "/api/v1/health" }, healthRes.res, cfg);
    assert.equal(healthRes.getBody().includes("pub-secret-never-leak"), false);
    assert.equal(healthRes.getBody().includes("442a2036"), false);
    assert.equal(JSON.parse(healthRes.getBody()).data.integrations.studentApplications, true);
  });
});

describe("Course registration, anti-spam, and rate limiting", () => {
  it("validates course registration, rejects duplicate courses, enforces anti-spam and rate limit", async () => {
    assert.throws(() =>
      validateCourseRegistration({
        fullName: "First Father Family",
        email: "student@example.com",
        phone: "+201001234567",
        university: "Capital University",
        faculty: "Faculty of Computers and Artificial Intelligence",
        department: "Computer Science (CS)",
        academicYear: "Year 3",
        courseIds: ["c1", "c1"],
        dataConsent: true,
      }),
    );

    assert.throws(() => validatePdfFile(null));
    await assert.rejects(() => verifyAntiSpam({ honeypot: "http://spam.example" }));

    const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 2, now: () => 1000 });
    limiter.assertAllowed("1.2.3.4");
    limiter.assertAllowed("1.2.3.4");
    assert.throws(
      () => limiter.assertAllowed("1.2.3.4"),
      (err: unknown) => err instanceof AppError && err.code === "RATE_LIMITED",
    );
  });

  it("blocks when Enrollments lacks Course relation, and handles idempotent enrollment + select props", async () => {
    const cfg = loadServerConfig(BASE_ENV);
    const input = validateCourseRegistration({
      fullName: "Ali Hassan Mohamed",
      email: "Ali@Example.com",
      phone: "+201001234567",
      university: "Capital University",
      universityOther: "",
      faculty: "Faculty of Computers and Artificial Intelligence",
      facultyOther: "",
      department: "Computer Science (CS)",
      departmentOther: "",
      academicYear: "Year 2",
      courseIds: ["c-open"],
      dataConsent: true,
    });

    // Missing Course relation on Enrollments
    const noRelService = createCourseRegistrationService({
      config: cfg,
      client: createNotionClient({
        config: cfg,
        fetcher: async () => jsonRes(200, { properties: { Student: { type: "relation" } } }),
      }),
    });
    await assert.rejects(
      () => noRelService.submitCourseRegistration(input),
      (err: unknown) => err instanceof AppError && err.code === "INTEGRATION_DISABLED",
    );

    // Configured scenario: verifies select properties & idempotent enrollment
    const patchedBodies: Record<string, unknown>[] = [];
    const createdPages: Record<string, unknown>[] = [];
    const service = createCourseRegistrationService({
      config: cfg,
      client: createNotionClient({
        config: cfg,
        fetcher: async (url, init) => {
          if (init?.method === "GET" && url.includes(BASE_ENV.DS_ENROLLMENTS)) {
            return jsonRes(200, {
              properties: { Course: { type: "relation", relation: { data_source_id: BASE_ENV.DS_COURSES } } },
            });
          }
          if (init?.method === "GET" && url.includes(BASE_ENV.DS_COURSES)) {
            return jsonRes(200, {
              properties: {
                "Public Listing": { type: "checkbox" },
                Status: { type: "status" },
                Capacity: { type: "number" },
              },
            });
          }
          if (init?.method === "GET" && url.includes(BASE_ENV.DS_STUDENTS)) {
            return jsonRes(200, {
              properties: { "Course Preferences": { type: "relation" } },
            });
          }
          if (init?.method === "POST" && url.includes(`${BASE_ENV.DS_COURSES}/query`)) {
            return jsonRes(200, {
              results: [
                {
                  id: "c-open",
                  properties: {
                    "Public Listing": { type: "checkbox", checkbox: true },
                    Status: { type: "status", status: { name: "Registration Open" } },
                    Capacity: { type: "number", number: 5 },
                  },
                },
              ],
            });
          }
          if (init?.method === "POST" && url.includes(`${BASE_ENV.DS_ENROLLMENTS}/query`)) {
            return jsonRes(200, {
              results: [
                {
                  id: "enr-1",
                  properties: {
                    Status: { type: "status", status: { name: "Applied" } },
                    Student: { type: "relation", relation: [{ id: "stu-existing" }] },
                    Course: { type: "relation", relation: [{ id: "c-open" }] },
                  },
                },
              ],
            });
          }
          if (init?.method === "POST" && url.includes(`${BASE_ENV.DS_STUDENTS}/query`)) {
            return jsonRes(200, {
              results: [
                {
                  id: "stu-existing",
                  properties: {
                    "Course Preferences": { type: "relation", relation: [{ id: "c-prev" }] },
                  },
                },
              ],
            });
          }
          if (init?.method === "PATCH") {
            patchedBodies.push(JSON.parse(String(init.body)));
            return jsonRes(200, { id: "stu-existing" });
          }
          if (init?.method === "POST" && url.endsWith("/v1/pages")) {
            createdPages.push(JSON.parse(String(init.body)));
            return jsonRes(200, { id: "new-enr" });
          }
          return jsonRes(404, {});
        },
      }),
    });

    const receipt = await service.submitCourseRegistration(input);
    assert.match(receipt.reference, /^REG-/);
    assert.equal(receipt.courseCount, 1);
    assert.equal(createdPages.length, 0); // already enrolled -> idempotent!
    const patchedProps = patchedBodies[0].properties as Record<string, unknown>;
    assert.deepEqual(patchedProps["University"], { select: { name: "Capital University" } });
    assert.deepEqual(patchedProps["Course Preferences"], {
      relation: [{ id: "c-prev" }, { id: "c-open" }],
    });
    assert.equal("First Learning Track" in patchedProps, false);
    assert.equal("Notes" in patchedProps, false);
  });
});
