# ONLINE — Official Community Website

Next.js 16 (App Router, Turbopack) + React 19 + TypeScript 7 + Tailwind CSS v4 + Notion API.

## Commands

- `npm run dev` — Start Next.js development server on port `8443`
- `npm run dev:host` — Start Next.js development server bound to `0.0.0.0:8443`
- `npm run build` — Production build (`NODE_ENV=production npm run build` in dev-default shells)
- `npm run start` — Start production Next.js server on port `8443`
- `npm run typecheck` — TypeScript 7 type check (`tsc --noEmit`)
- `npm run test` — Run Node native test suite (`node --test tests/*.test.ts`)
- `npm run format` / `npm run format:check` — Format / check formatting with `oxfmt`
- `npm run check` — Run `typecheck && test && build`

## Project Structure

- `app/` — Next.js App Router pages, metadata routes, feeds, and API Route Handlers:
  - `app/layout.tsx` — Root layout, `metadataBase`, default OG/Twitter/robots/RSS alternate, `Organization` + `WebSite` JSON-LD, `<AppShell>`, `@vercel/analytics`, `@vercel/speed-insights`
  - `app/page.tsx` — Home (`ISR`, `revalidate = 300`, SSR `initialHome`)
  - `app/about/`, `app/news/`, `app/news/[slug]/`, `app/events/`, `app/events/[id]/`, `app/courses/`, `app/courses/[id]/`, `app/courses/register/`, `app/instructors/`, `app/apply/member/`, `app/partnerships/`, `app/contact/`
  - `app/api/v1/**/route.ts` — 15 Node.js Route Handlers (`runtime = "nodejs"`, `dynamic = "force-dynamic"`) delegating via `server/next-adapter.ts` to `server/handlers/v1/*`
  - `app/robots.ts` — AI/search crawler `ALLOW` policy (preview deployments return `Disallow: /`)
  - `app/sitemap.ts` — Dynamic ISR (`5m`) XML sitemap built from live public Notion content
  - `app/llms.txt/route.ts` — Dynamic ISR (`5m`) Markdown discovery document
  - `app/rss.xml/route.ts` — Dynamic ISR (`5m`) RSS 2.0 feed of published Website news
  - `app/opengraph-image.tsx` — Generated `1200×630` PNG social card
  - `app/error.tsx`, `app/not-found.tsx` — Error boundary and real HTTP `404` page (do **not** add a root `app/loading.tsx`, as root Suspense streaming turns dynamic `notFound()` calls into HTTP `200` soft-404s)
- `src/views/` — Client view components (`"use client"`) hydrated with optional SSR `initialData`
- `src/components/` — Shared UI shell (`AppShell`, `Header`, `Footer`, `HashRedirect`, `JsonLd`, `Cards`, `Committees`, `Social`, `Img`, `Reveal`, `Toast`, `PwaNotices`, `ui`, `Icons`, `brand-icons`)
- `src/forms/` — Independent form components (`MemberApplicationForm`, `CourseRegistrationForm`, `StudentApplicationForm`, `InstructorApplicationForm`), controls, and isolated `localStorage` draft helpers
- `src/services/` — Relative `/api/v1/*` browser clients (never calls Notion directly)
- `src/lib/` — `seo.ts`, `seo-data.ts` (`import "server-only"` + React `cache()`), `useResource.ts` (supports `initialData`/`initialDeps`), `router.ts`, `pwa.ts`
- `src/config/site.ts` — Public config & official social URLs (LinkedIn, GitHub, Facebook; overridable via `NEXT_PUBLIC_SOCIAL_*`)
- `src/css.d.ts` — `declare module "*.css";` required for TypeScript 7 strict side-effect CSS imports
- `src/index.css` — Global CSS entrypoint, `@fontsource-variable/outfit`, `@fontsource-variable/cairo`, `@import "tailwindcss";`, and design tokens (see `DESIGN.md`)
- `shared/` — Pure domain constants, option lists, and validators shared by frontend, backend, and tests
- `server/` — Server-only Notion CMS client, handlers, validation, security, cache, and `next-adapter.ts` (see `BACKEND.md`)
- `public/` — `manifest.webmanifest`, `sw.js`, `icon-{64,192,512}.png`, `.well-known/security.txt`
- `tests/` — Node native tests (`applications`, `cms-api`, `committees`, `seo`, `student-application`)
- `next.config.ts` — Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `Content-Security-Policy-Report-Only`, production-only HSTS, preview-only `X-Robots-Tag: noindex, nofollow`), `poweredByHeader: false`, `images: { unoptimized: true }`
- `postcss.config.mjs` — `@tailwindcss/postcss` config for Tailwind CSS v4

## Non-Negotiable Architecture & Security Rules

- Browser code communicates **exclusively** with `/api/v1/*`. Never call Notion from client code.
- Never put credentials, tokens, or private data-source IDs in `NEXT_PUBLIC_*`, `src/`, logs, or commits.
- Keep `server-only` in Next.js-only wrappers (`src/lib/seo-data.ts`), not inside `server/notion/*`, so `node --test tests/*.test.ts` stays runnable without Next.js loaders.
- Preserve the three strictly isolated Notion integrations: `PUBLIC_CONTENT`, `FORM_INTAKE`, and `STUDENT_REGISTRATION`. Never connect the private Members database.
- Keep application forms independent (separate components, validation, draft keys, and endpoints). Never merge them or fabricate production data.
- For ESLint/TypeScript/ESM compatibility under Node 26 native tests, modules imported directly by `tests/*.test.ts` must use explicit `.ts` extensions.
- Keep global resets inside `@layer base { ... }` in `src/index.css` so Tailwind v4 utility classes continue to apply.
- Follow `DESIGN.md` for tokens, RTL/LTR rules, mobile-menu stacking, and contrast.

## Code Quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`).
- Export components as default exports where expected by Next.js or existing imports.
- Do not overwrite user edits or commit `.env`, `*.key`, or `*.csr`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
