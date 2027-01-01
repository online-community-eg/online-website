import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractDataSourceId,
  filterCommitteesByAudience,
  filterCommitteeTracksByAudience,
  getCommitteesForAudience,
  parseCommitteesQuery,
  validateSelectedTracks,
  type CommitteeRecord,
} from "../shared/committees.ts";
import { loadServerConfig } from "../server/config/env.ts";
import { createPublicCache } from "../server/cache/public-cache.ts";
import { createNotionClient } from "../server/notion/client.ts";
import { mapCommitteePage } from "../server/notion/property-mappers.ts";
import { createCmsService } from "../server/notion/queries.ts";
import type { NotionPageObject } from "../server/notion/types.ts";
import { handleCommittees } from "../server/handlers/v1/committees.ts";
import type { HttpResponseLike } from "../server/http.ts";

// Test fixtures using the live verified `ONLINE Committees & Tracks` property names.
const FIXTURE_PAGES: NotionPageObject[] = [
  {
    id: "sci",
    properties: {
      Track: { type: "title", title: [{ plain_text: "Scientific Committee" }] },
      "English Name": { type: "rich_text", rich_text: [{ plain_text: "Scientific Committee" }] },
      "Arabic Name": { type: "rich_text", rich_text: [{ plain_text: "اللجنة العلمية" }] },
      "Short Description English": {
        type: "rich_text",
        rich_text: [{ plain_text: "Courses & research circles" }],
      },
      "Short Description Arabic": {
        type: "rich_text",
        rich_text: [{ plain_text: "الدورات وحلقات البحث" }],
      },
      "Full Description English": {
        type: "rich_text",
        rich_text: [{ plain_text: "Full scientific description" }],
      },
      "Full Description Arabic": {
        type: "rich_text",
        rich_text: [{ plain_text: "وصف اللجنة العلمية الكامل" }],
      },
      "Responsibilities English": {
        type: "rich_text",
        rich_text: [{ plain_text: "- Course planning" }],
      },
      "Responsibilities Arabic": {
        type: "rich_text",
        rich_text: [{ plain_text: "- تخطيط الدورات" }],
      },
      "Skills English": {
        type: "rich_text",
        rich_text: [{ plain_text: "Curriculum design" }],
      },
      "Skills Arabic": {
        type: "rich_text",
        rich_text: [{ plain_text: "تصميم المناهج" }],
      },
      "Activities English": {
        type: "rich_text",
        rich_text: [{ plain_text: "Reading circles" }],
      },
      "Activities Arabic": {
        type: "rich_text",
        rich_text: [{ plain_text: "حلقات القراءة" }],
      },
      "Operational Status": { type: "select", select: { name: "Active" } },
      "Student Recruitment Open": { type: "checkbox", checkbox: true },
      "Public Website Listing": { type: "checkbox", checkbox: true },
      "Instructor Form Listing": { type: "checkbox", checkbox: true },
      "Sort Order": { type: "number", number: 10 },
      "Private HR Notes": { type: "rich_text", rich_text: [{ plain_text: "CONFIDENTIAL" }] },
    },
  },
  {
    id: "hr",
    properties: {
      Track: { type: "title", title: [{ plain_text: "Human Resources Committee" }] },
      "Arabic Name": { type: "rich_text", rich_text: [{ plain_text: "لجنة الموارد البشرية" }] },
      "Short Description English": {
        type: "rich_text",
        rich_text: [{ plain_text: "People & onboarding" }],
      },
      "Operational Status": { type: "select", select: { name: "Active" } },
      "Student Recruitment Open": { type: "checkbox", checkbox: false },
      "Public Website Listing": { type: "checkbox", checkbox: true },
      "Instructor Form Listing": { type: "checkbox", checkbox: true },
      "Sort Order": { type: "number", number: 20 },
    },
  },
  {
    id: "pr",
    properties: {
      Track: { type: "title", title: [{ plain_text: "Public Relations Committee" }] },
      "Short Description English": { type: "rich_text", rich_text: [{ plain_text: "Partnerships" }] },
      "Operational Status": { type: "select", select: { name: "Active" } },
      "Student Recruitment Open": { type: "checkbox", checkbox: true },
      "Public Website Listing": { type: "checkbox", checkbox: false },
      "Instructor Form Listing": { type: "checkbox", checkbox: true },
      "Sort Order": { type: "number", number: 30 },
    },
  },
  {
    id: "media",
    properties: {
      Track: { type: "title", title: [{ plain_text: "Media Committee" }] },
      "Short Description English": { type: "rich_text", rich_text: [{ plain_text: "Visual design" }] },
      "Operational Status": { type: "select", select: { name: "Inactive" } },
      "Student Recruitment Open": { type: "checkbox", checkbox: false },
      "Public Website Listing": { type: "checkbox", checkbox: true },
      "Instructor Form Listing": { type: "checkbox", checkbox: true },
      "Sort Order": { type: "number", number: 40 },
    },
  },
  {
    id: "ops",
    properties: {
      Track: { type: "title", title: [{ plain_text: "Operations Committee" }] },
      "Short Description English": { type: "rich_text", rich_text: [{ plain_text: "Workflows" }] },
      "Operational Status": { type: "select", select: { name: "Active" } },
      "Student Recruitment Open": { type: "select", select: { name: "UnexpectedValue" } },
      "Public Website Listing": { type: "checkbox", checkbox: true },
      "Instructor Form Listing": { type: "checkbox", checkbox: false },
      "Sort Order": { type: "number", number: 50 },
    },
  },
  {
    id: "logistics",
    properties: {
      Track: { type: "title", title: [{ plain_text: "Logistics Committee" }] },
      "Short Description English": { type: "rich_text", rich_text: [{ plain_text: "Event ops" }] },
      "Operational Status": { type: "select", select: { name: "UnknownStatus" } },
      "Student Recruitment Open": { type: "checkbox", checkbox: false },
      "Public Website Listing": { type: "checkbox", checkbox: true },
      "Instructor Form Listing": { type: "checkbox", checkbox: true },
      "Sort Order": { type: "number", number: 60 },
    },
  },
];

const FIXTURE_RECORDS: CommitteeRecord[] = FIXTURE_PAGES.map((p) => mapCommitteePage(p)).filter(
  (r): r is CommitteeRecord => r !== null,
);

function jsonRes(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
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

describe("committees query & ID validation", () => {
  it("validates lang and audience strictly", () => {
    assert.deepEqual(parseCommitteesQuery(new URLSearchParams()), {
      ok: true,
      value: { lang: "en", audience: "public" },
    });
    assert.deepEqual(parseCommitteesQuery(new URLSearchParams("lang=ar&audience=student")), {
      ok: true,
      value: { lang: "ar", audience: "student" },
    });
    assert.equal(parseCommitteesQuery(new URLSearchParams("lang=fr")).ok, false);
    assert.equal(parseCommitteesQuery(new URLSearchParams("audience=admin")).ok, false);
    assert.equal(parseCommitteesQuery(new URLSearchParams("lang=en&lang=ar")).ok, false);
  });

  it("extracts UUIDs from collection:// URIs and rejects invalid paths", () => {
    assert.equal(
      extractDataSourceId("collection://446a2036-dda1-8119-904a-000bca80f9ae"),
      "446a2036-dda1-8119-904a-000bca80f9ae",
    );
    assert.equal(extractDataSourceId("collection://../secrets"), null);
  });
});

describe("committees audience filtering, mapping & eligibility", () => {
  it("enforces public, student, and instructor rules", () => {
    assert.deepEqual(
      filterCommitteesByAudience(FIXTURE_RECORDS, "public").map((r) => r.id),
      ["sci", "hr", "ops"],
    );
    assert.deepEqual(
      filterCommitteesByAudience(FIXTURE_RECORDS, "student").map((r) => r.id),
      ["sci"],
    );
    assert.deepEqual(
      filterCommitteesByAudience(FIXTURE_RECORDS, "instructor").map((r) => r.id),
      ["sci", "hr", "pr", "media", "ops", "logistics"],
    );

    const allRecruiting = FIXTURE_RECORDS.map((record) => ({
      ...record,
      operationalStatus: "active" as const,
      publicListing: true,
      studentRecruitmentStatus: "open" as const,
    }));
    assert.deepEqual(
      filterCommitteesByAudience(allRecruiting, "student").map((r) => r.id),
      ["sci", "ops", "logistics"],
    );
  });

  it("localizes, strips private HR fields, and applies fail-closed statuses", () => {
    const ar = getCommitteesForAudience(FIXTURE_RECORDS.slice().reverse(), "ar", "public");
    assert.deepEqual(
      ar.map((c) => c.id),
      ["sci", "hr", "ops"],
    );
    assert.equal(ar[0].name, "اللجنة العلمية");
    assert.equal(JSON.stringify(ar).includes("CONFIDENTIAL"), false);
    assert.equal(ar[2].studentRecruitmentStatus, "unknown");
  });

  it("applies client defense-in-depth filtering", () => {
    const instructorList = getCommitteesForAudience(FIXTURE_RECORDS, "en", "instructor");
    assert.deepEqual(
      filterCommitteeTracksByAudience(instructorList, "student").map((c) => c.id),
      ["sci"],
    );
    const recruitingList = instructorList.map((track) => ({
      ...track,
      operationalStatus: "active" as const,
      studentRecruitmentStatus: "open" as const,
    }));
    assert.deepEqual(
      filterCommitteeTracksByAudience(recruitingList, "student").map((c) => c.id),
      ["sci", "ops", "logistics"],
    );
  });

  it("re-validates student and instructor track selections authoritatively", () => {
    assert.deepEqual(validateSelectedTracks(FIXTURE_RECORDS, [], "student"), {
      ok: false,
      reason: "empty",
      invalidIds: [],
    });
    assert.deepEqual(validateSelectedTracks(FIXTURE_RECORDS, ["sci", "sci"], "student"), {
      ok: false,
      reason: "duplicate",
      invalidIds: ["sci"],
    });
    assert.deepEqual(
      validateSelectedTracks(FIXTURE_RECORDS, ["hr", "media", "pr", "ops"], "student"),
      {
        ok: false,
        reason: "ineligible",
        invalidIds: ["hr", "media", "pr", "ops"],
      },
    );
    assert.deepEqual(validateSelectedTracks(FIXTURE_RECORDS, ["media", "logistics"], "instructor"), {
      ok: true,
      validIds: ["media", "logistics"],
    });
  });
});

describe("committees API handler & caching", () => {
  it("queries Notion directly with filter_properties without COMMITTEES_PROPERTY_MAP", async () => {
    const config = loadServerConfig({
      API_BASE_URL: "https://api.notion.com",
      API_VERSION: "2026-12-01",
      PUBLIC_CONTENT_API_TOKEN: "test-pub-token",
      COMMITTEES: "446a2036-dda1-8119-904a-000bca80f9ae",
    });
    const requestedUrls: string[] = [];
    const client = createNotionClient({
      config,
      fetcher: async (url) => {
        requestedUrls.push(url);
        return jsonRes(200, { results: FIXTURE_PAGES, has_more: false, next_cursor: null });
      },
    });
    const cache = createPublicCache();
    const cms = createCmsService({ config, client, cache });
    const runtime = {
      config,
      cms,
      memberApplications: {} as never,
      instructorApplications: {} as never,
      studentApplications: {} as never,
      courseRegistrations: {} as never,
    };

    const post = makeMockRes();
    await handleCommittees({ method: "POST", url: "/api/v1/committees" }, post.res, runtime);
    assert.equal(post.res.statusCode, 405);
    assert.equal(post.headers.allow, "GET");

    const bad = makeMockRes();
    await handleCommittees(
      { method: "GET", url: "/api/v1/committees?lang=es&audience=public" },
      bad.res,
      runtime,
    );
    assert.equal(bad.res.statusCode, 400);

    const [ok1, ok2] = [makeMockRes(), makeMockRes()];
    await Promise.all([
      handleCommittees(
        { method: "GET", url: "/api/v1/committees?lang=en&audience=student" },
        ok1.res,
        runtime,
      ),
      handleCommittees(
        { method: "GET", url: "/api/v1/committees?lang=ar&audience=instructor" },
        ok2.res,
        runtime,
      ),
    ]);
    assert.equal(requestedUrls.length, 1); // single shared query across concurrent calls
    assert.match(requestedUrls[0], /filter_properties=Operational%20Status/);
    assert.match(requestedUrls[0], /filter_properties=Student%20Recruitment%20Open/);
    assert.equal(ok1.res.statusCode, 200);
    assert.equal(ok1.headers["x-content-type-options"], "nosniff");
    assert.match(ok1.headers["cache-control"], /s-maxage=120/);
    const body1 = JSON.parse(ok1.getBody());
    assert.equal(body1.meta.count, 1);
    assert.equal(body1.data[0].id, "sci");
    const body2 = JSON.parse(ok2.getBody());
    assert.equal(body2.meta.count, 6);
    assert.equal(body2.meta.locale, "ar");
  });
});
