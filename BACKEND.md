# ONLINE — Notion CMS & Next.js Backend Architecture

The browser communicates **exclusively** with ONLINE's Next.js Route Handlers under `/api/v1/*`. Notion credentials, data-source IDs, and upstream requests remain strictly server-side inside `server/`.

```text
Next.js App Router (app/)
  ├─ Server Components (src/lib/seo-data.ts, ISR 5m) ──┐
  └─ Browser Client (src/services/*) → /api/v1/*       │
       → app/api/v1/**/route.ts (runtime = "nodejs")   │
       → server/next-adapter.ts                        │
       → server/handlers/v1/*                          ▼
                                            server/runtime.ts → server/notion/* → Notion API
```

## Canonical Environment Variables

Use **exact** variable names (see `.env.example`; never commit real `.env` values or add `NEXT_PUBLIC_*` secrets):

```env
API_BASE_URL=https://api.notion.com
API_VERSION=2026-12-01

PUBLIC_CONTENT_CLIENT_ID=
PUBLIC_CONTENT_API_TOKEN=

FORM_INTAKE_CLIENT_ID=
FORM_INTAKE_API_TOKEN=

STUDENT_REGISTRATION_CLIENT_ID=
STUDENT_REGISTRATION_API_TOKEN=

COMMITTEES=446a2036-dda1-8119-904a-000bca80f9ae

DS_NEWS=442a2036-dda1-8110-86fc-000bbe6ec88d
DS_EVENTS=442a2036-dda1-8175-9310-000b5fbc255d
DS_COURSES=442a2036-dda1-81b1-ad06-000b1358d955
DS_INSTRUCTORS=442a2036-dda1-815d-aed2-000b8f8fb931
DS_HR_PIPELINE=442a2036-dda1-81c3-914c-000b83f47b94
DS_INSTRUCTOR_APPLICATIONS=446a2036-dda1-8107-8cd6-000b89dded53
DS_STUDENTS=442a2036-dda1-8115-a863-000b52ecb84c
DS_ENROLLMENTS=442a2036-dda1-8143-9842-000baa5acc36
```

Public (non-secret) configuration:
- `NEXT_PUBLIC_SITE_URL` (defaults to `https://www.online-community.dev`)
- `NEXT_PUBLIC_API_BASE_URL` (defaults to `/api`)
- `NEXT_PUBLIC_SOCIAL_LINKEDIN_URL` (defaults to `https://www.linkedin.com/company/online-community-eg`)
- `NEXT_PUBLIC_SOCIAL_GITHUB_URL` (defaults to `https://github.com/online-community-eg`)
- `NEXT_PUBLIC_SOCIAL_FACEBOOK_URL` (defaults to `https://www.facebook.com/OnlineFCAIH`)

The `*_CLIENT_ID` variables are reserved and optional. Never connect a `DS_MEMBERS` source or add a fourth Notion integration.

## Server Structure

- `server/config/env.ts` — Centralized server-only config & UUID normalization (rejects missing `API_BASE_URL`, never aliases `NOTION_*` names, never leaks secrets).
- `server/next-adapter.ts` — Adapts Web Fetch `Request` / `Response` and Next.js async route `params` to `HttpRequestLike` / `HttpResponseLike` (enforces `MAX_MULTIPART_BODY_BYTES` before buffering).
- `server/http.ts` — Method guards, rate-limit hooks, JSON & `multipart/form-data` parsers, security headers, error envelopes.
- `server/runtime.ts` — Single composition root wiring the Notion client, CMS service, and the four isolated submission services.
- `server/notion/client.ts` — Reusable Notion API client (timeouts, retries on `429`/`5xx`, `filter_properties` support, pagination, normalized error codes).
- `server/notion/data-sources.ts` — Enforces the 3-integration permission matrix in code.
- `server/notion/property-mappers.ts` — Verified schema mappers:
  - `PR & Content` (`DS_NEWS`): `Status = Published` and `Channel` contains `Website`.
  - `Events` (`DS_EVENTS`): `Public Event = true` and `Status != Cancelled` (upcoming asc, past desc).
  - `Courses` (`DS_COURSES`): `Public Listing = true`, `Status = Registration Open`, maps `What You'll Learn` into `outcomes`; `Capacity` is omitted from `COURSE_QUERY_PROPERTIES` because live `DS_COURSES` does not include `Capacity`.
  - `Instructors` (`DS_INSTRUCTORS`): `Public Profile = true` and `Instructor Status = Active`. Falls back to `[First Name, Last Name]` when the `Name` title property is empty. Exposes optional HTTPS-validated `linkedinUrl`, `githubUrl`, and `portfolioUrl` only — never exposes `Email`, `WhatsApp Number`, `Internal Notes`, or rates.
  - `ONLINE Committees & Tracks` (`COMMITTEES`): read directly via `filter_properties` with no property-map env var.
- `server/notion/media.ts` — Public-only `/api/v1/media` proxy descriptor & refresher (`302` redirect to signed HTTPS URL; strictly refuses HR/CV/student/private files).
- `server/notion/queries.ts` — Read-only `PUBLIC_CONTENT` queries (`home`, `news`, `events`, `courses`, `instructors`, `committees`, `resolvePublicMediaUrl`).
- `server/notion/member-application.ts`, `instructor-application.ts`, `student-application.ts`, `course-registration.ts` — Isolated write workflows.
- `server/cache/public-cache.ts` — Per-instance TTL cache, in-flight deduplication, and `Cache-Control` headers.
- `server/validation/*` — Strict payload, option, email/phone, URL, consent, PDF magic-byte/size (`<= 5 MB`), and track/course validators.
- `server/security/*` — Sliding-window rate limiting (per-instance baseline), honeypot + optional Cloudflare Turnstile verification, redacted structured logging.

## API Routes (`app/api/v1/**/route.ts`)

| Method | Route | Integration | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | None | Service status + boolean integration readiness (no IDs/tokens) |
| `GET` | `/api/v1/home?lang=ar\|en` | `PUBLIC_CONTENT` | Composed homepage feed with per-source availability |
| `GET` | `/api/v1/news?lang=ar\|en&page=1&limit=12` | `PUBLIC_CONTENT` | Published Website news with pagination |
| `GET` | `/api/v1/news/:slugOrId?lang=ar\|en` | `PUBLIC_CONTENT` | Published article + related stories |
| `GET` | `/api/v1/events?scope=upcoming\|past&lang=ar\|en` | `PUBLIC_CONTENT` | Public non-cancelled events ordered by start date |
| `GET` | `/api/v1/events/:id?lang=ar\|en` | `PUBLIC_CONTENT` | Public event detail |
| `GET` | `/api/v1/committees?lang=ar\|en&audience=public\|student\|instructor` | `PUBLIC_CONTENT` | Audience-filtered committee tracks |
| `GET` | `/api/v1/courses/open-for-registration?lang=ar\|en` | `PUBLIC_CONTENT` | Open courses with `What You'll Learn` outcomes |
| `GET` | `/api/v1/courses/:id?lang=ar\|en` | `PUBLIC_CONTENT` | Open course detail |
| `GET` | `/api/v1/instructors?lang=ar\|en` | `PUBLIC_CONTENT` | Active public instructor profiles + safe HTTPS links |
| `GET` | `/api/v1/media?source=...&id=...&prop=...&i=0` | `PUBLIC_CONTENT` | Public-only signed image redirect (`302`, never CVs) |
| `POST` | `/api/v1/applications` | `FORM_INTAKE` | Member application intake (`DS_HR_PIPELINE`, PDF CV) |
| `POST` | `/api/v1/instructor-applications` | `FORM_INTAKE` | Instructor application intake (`DS_INSTRUCTOR_APPLICATIONS`, PDF CV) |
| `POST` | `/api/v1/student-applications` | `STUDENT_REGISTRATION` | Student learner intake (`DS_STUDENTS`, deduplicated by email) |
| `POST` | `/api/v1/course-registrations` | `STUDENT_REGISTRATION` | Course registration (`DS_STUDENTS` + `DS_ENROLLMENTS`, validated against `DS_COURSES`) |

### SEO & Discovery Routes (Next.js App Router, `revalidate = 300`)

- `GET /robots.txt` — Crawler policy (`ALLOW` for verified search, user-fetch, and AI training crawlers; `Disallow: /api/`; preview deployments return `Disallow: /`)
- `GET /sitemap.xml` — Dynamic sitemap from static public routes + live published news, public events, and open courses
- `GET /llms.txt` — Plain-text Markdown summary & links for AI systems
- `GET /rss.xml` — Valid RSS 2.0 feed of published Website news only
- `GET /opengraph-image` — Generated `1200×630` PNG social card

## Verified Live Status & CMS Coverage Matrix (2027-01-01)

| Website section | Notion source | Endpoint | Live status |
| --- | --- | --- | --- |
| Home (dynamic feeds) | News, Events, Courses, Committees | `GET /api/v1/home` | Connected (`200/200`) |
| Home / About / Partnerships / Contact static copy | None yet | — | Static in codebase (CMS gap) |
| About (leadership profiles) | None approved (Members DB forbidden) | — | Empty state until approved public DB exists |
| News & Media | `PR & Content` | `GET /api/v1/news`, `/news/:slugOrId` | Connected (`200/200`, 1 row; `Media` currently empty) |
| Events | `Events` | `GET /api/v1/events`, `/events/:id` | Connected (`200/200`, 0 upcoming / 1 past) |
| Committees & Tracks | `COMMITTEES` | `GET /api/v1/committees` | Connected (`200/200`, 18 public / 15 student / 18 instructor) |
| Courses | `Courses` | `GET /api/v1/courses/*` | Connected on `PUBLIC_CONTENT` (`200/200`, 4 open with outcomes; no `Capacity` column) |
| Instructors | `Instructors` | `GET /api/v1/instructors` | Connected (`200/200`, 1 active public profile with LinkedIn & GitHub; `First Name`/`Last Name` fallback active) |
| Member Application (`/apply/member`) | `HR Pipeline` | `POST /api/v1/applications` | **Blocked on CV upload:** `FORM_INTAKE` returns `403 restricted_resource` on `/v1/file_uploads`; `COMMITTEES` not shared (`404`); `query` returns `403` (insert-only or missing read) |
| Instructor Application (backend active) | `Instructor Applications` | `POST /api/v1/instructor-applications` | Same `FORM_INTAKE` `403` on `/v1/file_uploads`; public page currently removed from `app/` |
| Student Application (backend active) | `Students` | `POST /api/v1/student-applications` | `DS_STUDENTS` accessible (`200/200`); public page currently removed from `app/` |
| Course Registration (`/courses/register`) | `Students` + `Enrollments` + `Courses` | `POST /api/v1/course-registrations` | **Blocked:** `STUDENT_REGISTRATION` lacks access to `DS_COURSES` (`404`) and `DS_ENROLLMENTS` lacks a `Course` relation property (`503 INTEGRATION_DISABLED`) |

### Isolation Verified
- `PUBLIC_CONTENT` → `DS_HR_PIPELINE`: `404` (denied)
- `PUBLIC_CONTENT` → `DS_STUDENTS`: `404` (denied)
- Private media probe (`/api/v1/media?source=hr_pipeline...`): `400 INVALID_QUERY`

## Build & Deployment Notes

- Run production builds with `NODE_ENV=production npm run build` when the shell exports `NODE_ENV=development`.
- Do not add a root `app/loading.tsx`; it wraps dynamic pages in a Suspense boundary that converts `notFound()` into HTTP `200` soft-404 responses.
- To make Hero copy, Mission/Vision, Story, Values, Partnerships, and Footer copy editable in Notion later, add a dedicated **Site Content / Settings** database (do not expose the private Members database).
