# ONLINE — Notion CMS & Vercel API Architecture

The browser communicates **exclusively** with ONLINE's Vercel Functions under `/api/v1/*`. Notion credentials, database IDs, and API requests remain strictly server-side inside `server/`.

```text
React + Vite → ONLINE API (/api/v1/*) → Vercel Functions (api/) → Server Layer (server/) → Notion API
```

## Server Structure

- `server/config/env.ts` — Centralized server-only environment config & UUID normalization (reads `NOTION_API_BASE_URL`, `NOTION_API_VERSION`, scoped tokens, and data source IDs; never exposes secrets or OAuth client IDs).
- `server/notion/client.ts` — Reusable Notion API client (timeouts, retries on `429`/`5xx`, pagination, normalized errors).
- `server/notion/data-sources.ts` — Scoped data source access resolver.
- `server/notion/property-mappers.ts` — Verified Notion schema mappers (`PR & Content`, `Events`, `Courses`, `Instructors`, `ONLINE Committees & Tracks`) + explicit env-driven mappers for insert-only databases (`HR Pipeline`, `Instructor Applications`).
- `server/notion/media.ts` — Public-only signed URL descriptor & refresher (never exposes CVs or private files).
- `server/notion/queries.ts` — Composed CMS reads and validated write operations.
- `server/cache/public-cache.ts` — Per-instance TTL + in-flight deduplication + Vercel edge `Cache-Control` headers.
- `server/validation/schemas.ts` & `server/validation/forms.ts` — Query param, email/phone, consent, PDF magic-bytes/size (`<= 5 MB`), and track/course validation.
- `server/security/rate-limit.ts`, `server/security/anti-spam.ts`, `server/security/errors.ts` — Sliding-window rate limiting (per-instance baseline), honeypot + optional Turnstile check, redacted structured logging, generic error envelopes.

## API Routes (`api/v1/`)

| Method | Route                                                                 | Description                                                                             |
| ------ | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/health`                                                      | Service status + boolean integration readiness (no IDs/tokens)                          |
| `GET`  | `/api/v1/home?lang=ar\|en`                                            | Composed homepage feed (news, events, courses, committees with per-source availability) |
| `GET`  | `/api/v1/news?lang=ar\|en&page=1&limit=12`                            | Published Website news with pagination                                                  |
| `GET`  | `/api/v1/news/:slugOrId?lang=ar\|en`                                  | Published article + related stories                                                     |
| `GET`  | `/api/v1/events?scope=upcoming\|past&lang=ar\|en`                     | Public non-cancelled events ordered by start date                                       |
| `GET`  | `/api/v1/events/:id?lang=ar\|en`                                      | Public event detail                                                                     |
| `GET`  | `/api/v1/committees?lang=ar\|en&audience=public\|student\|instructor` | Audience-filtered committee tracks                                                      |
| `GET`  | `/api/v1/courses/open-for-registration?lang=ar\|en`                   | Public courses with `Status = Registration Open` and positive remaining capacity        |
| `GET`  | `/api/v1/courses/:id?lang=ar\|en`                                     | Open course detail                                                                      |
| `GET`  | `/api/v1/instructors?lang=ar\|en`                                     | Approved public active instructor profiles (no private contact/rate/notes)              |
| `GET`  | `/api/v1/media?source=...&id=...&prop=...&i=0`                        | Public-only Notion signed image redirect (`302`, never CVs)                             |
| `POST` | `/api/v1/applications`                                                | Membership application intake (`HR Pipeline`)                                           |
| `POST` | `/api/v1/instructor-applications`                                     | Instructor application intake (`Instructor Applications`)                               |
| `POST` | `/api/v1/course-registrations`                                        | Student course registration (`Students` + `Enrollments`)                                |

## CMS Coverage Matrix

| Website section                                              | Notion source                                  | API endpoint                                                | Status                                                                                                     |
| ------------------------------------------------------------ | ---------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Home (dynamic feeds)                                         | PR & Content, Events, Courses, Committees      | `GET /api/v1/home`                                          | Connected (HTTP 200 verified)                                                                              |
| Home (hero copy, beliefs, activities, community mosaic copy) | None yet                                       | —                                                           | Static in codebase (CMS gap)                                                                               |
| About (story, mission, vision, values, activities)           | None yet                                       | —                                                           | Static in codebase (CMS gap)                                                                               |
| About (leadership profiles)                                  | None approved (never expose Members DB)        | —                                                           | Empty state until approved public DB exists                                                                |
| News & Media                                                 | `PR & Content` (`442a2036-...e88d`)            | `GET /api/v1/news`, `/news/:slugOrId`                       | Connected (HTTP 200 verified)                                                                              |
| Events                                                       | `Events` (`442a2036-...55d`)                   | `GET /api/v1/events`, `/events/:id`                         | Connected (HTTP 200 verified)                                                                              |
| Committees & Tracks                                          | `COMMITTEES` (`446a2036-...6dad`)              | `GET /api/v1/committees`                                    | Connected directly (HTTP 200 verified; no property map env needed)                                         |
| Courses                                                      | `Courses` (`442a2036-...955`)                  | `GET /api/v1/courses/open-for-registration`, `/courses/:id` | Connected on Public Content; `404` on Student Registration                                                 |
| Instructors                                                  | `Instructors` (`442a2036-...931`)              | `GET /api/v1/instructors`                                   | Connected (HTTP 200 verified)                                                                              |
| Join ONLINE (form intake)                                    | `HR Pipeline` (`442a2036-...7b94`)             | `POST /api/v1/applications`                                 | Blocked: insert-only schema map + Committees sharing + private CV storage                                  |
| Instructor Application (form intake)                         | `Instructor Applications` (`446a2036-...ed53`) | `POST /api/v1/instructor-applications`                      | Blocked: insert-only schema map + Committees sharing + private CV storage                                  |
| Course Registration                                          | `Students` + `Enrollments` + `Courses`         | `POST /api/v1/course-registrations`                         | Blocked: `Courses` not shared with Student Registration + `Enrollments` lacks a `Course` relation property |
| Partnerships                                                 | None yet                                       | —                                                           | Static in codebase (CMS gap)                                                                               |
| Contact / Social links / SEO / Footer                        | Env vars (`VITE_SOCIAL_*`) + static copy       | —                                                           | Static/env config (CMS gap)                                                                                |

## Note on Build Environment

This sandbox exports `NODE_ENV=development`. Production deploys should run with `NODE_ENV=production`.

## Note on Optional CMS Content Source (Not Created)

No Notion databases were created or modified automatically. To make Hero copy, Mission/Vision, Story, Values, Partnerships, Contact details, Social links, SEO metadata, and Footer copy editable from Notion later, add a dedicated **Site Content / Settings** database (e.g., `Key`, `Section`, `Value EN`, `Value AR`, `Status`, `Public`) and an approved **Leadership** view/checkbox (without ever exposing the Members database).
