# CLAUDE.md — Shailesh Chaudhari Portfolio

## Project overview

Next.js 16 (App Router) personal portfolio. Deployed on Vercel at `https://shaileshchaudhari.vercel.app`.

Stack: Next.js 16 + Turbopack, TypeScript (strict), Tailwind CSS, shadcn/ui, framer-motion, react-hook-form, TanStack Query, Jest + React Testing Library (unit), Playwright (E2E), Resend (contact email), Zod (validation).

## Owner context (don't forget)

- Owner is a Software Engineer at **ContextQA** working on the **backend of their core QA-automation product** (test execution engine, VNC streaming, Playwright / WebdriverIO / LambdaTest orchestration). First 2-3 months at ContextQA were Chrome extensions (Vibe Testing + AxeTos) — current work is the core product backend.
- Previously about 1.5 years at **eSparkBiz** (that spelling, everywhere): intern Jan 2024 – Aug 2024 (7 months), Software Developer Aug 2024 – Jul 2025. Shipped 3 client projects end-to-end. Tenure string lives in `PROFILE.previousRole.tenure`; `__tests__/identity-claims.test.ts` bans "~2 years" and the other spellings.
- Targeting **Tier-1 companies, Salesforce specifically**, at MTS level.
- **The resume's source of truth is the hub's LaTeX file** `/Users/shaileshchaudhary/Desktop/Coding/Development/RESEARCH/plan_2026-12/career_kit/latex/resume.tex` (not tracked here). `resume/resume.json` mirrors its content and builds the served PDF/DOCX/TXT (`node resume/build.mjs`); when they disagree, the LaTeX file wins — change it first (or ask), then mirror. Contradiction list: `career_kit/CONSISTENCY.md`. Synced 2026-12-06: ContextQA from **Aug 2025**, years on one base (`YEARS_EXPERIENCE = 2`, "2+ years full-time"), headline "Software Engineer - AI Agents & Backend Systems", BALLAST off the resume (card stays). Held back on purpose: the Java/Python bullet (rule below), the KhataGO review-desk bullet (unreviewed), plain "Kubernetes (GKE)" (kept as "worked in"). Intern end month (Aug vs Jul 2024) and the DSA count await the owner.
- **Honesty bar:** never claim specific PR counts, never claim "payments infrastructure engineer" title, never say Chrome extensions are the current work. See MANUAL.md for full rules.
- **Job discretion:** he is employed. Nothing on the site names a target employer, says "next employer", "open to", or "looking for a role" — `/now` carried "Targeting Stripe, Vercel, Supabase as next employer" until 2026-09-05. `__tests__/no-hire-copy.test.ts` bans those shapes across app/, components/, lib/, constants/, content/ and llms\*.txt; `e2e/recruiter-journey.spec.ts` checks the rendered pages.
- **Claims a recruiter checks by clicking (2026-09-06):** GfG = `PROFILE_META.gfgLine` (rendered from `PROFILE.achievements.problemsSolved`, a **floor with slack** — 640+, against a live profile showing 649) — **volume only, no rank**. The figure is **not monotonic**: it was 650 on 2026-09-06 and 649 on 2026-09-20, which turned the stated floor false and the daily claim check red. Never restate it as an exact count. "Institute Rank 1" was dropped: a rank is only as meaningful as the population it ranks within, and that profile's institute is **eSparkBiz Technologies** (a former employer), not a college, so the claim deflated on click. HackerRank = "5-star C++" only (Python is 3★, no Problem Solving badge); no CodeChef achievement card (1★). `scripts/check-project-claims.mjs` verifies the number daily from the profile's embedded JSON (`total_problems_solved`); the `institute_rank` row went with the claim, because a check that verifies a number no surface states goes stale unnoticed.
- **No Java / Spring Boot / Python contribution claim anywhere (2026-09-06).** He can modify and ship those services with AI help but has said he cannot answer interview questions on them, and the ATS gain is marginal for a TypeScript/Node target. `__tests__/identity-claims.test.ts` bans "Spring Boot" and "AI-assisted development" across the scanned surfaces. (The canonical LaTeX resume added a Java/Python-with-AI-agents bullet in Dec 2026; it is deliberately NOT mirrored here until the owner lifts this rule.) **Ownership (2026-12-06):** he "built and owns the multi-tenant integrations service" and works across the session control plane and on-prem diagnostics — never "owns the Node.js/TypeScript backend" of the platform (banned by the same test; /about's sentence is the source and the resume is held to it).

## Key commands

```bash
npm run dev             # start dev server (localhost:3000)
npm run build           # production build (Turbopack)
npm run start           # serve production build
npm run lint            # ESLint
npm run type-check      # tsc --noEmit
npm run format          # Prettier (writes)
npm run format:check    # Prettier (CI check, read-only)

npm test                # Jest unit tests — paste the gate's number, never an estimate
npm run test:watch      # Jest watch mode
npm run test:coverage   # Jest with coverage report
npm run test:e2e        # Playwright (needs dev/prod server running)
npm run test:e2e:ui     # Playwright with UI mode

npm run analyze         # Bundle analysis (ANALYZE=true build)
npm run check:claims    # Numbers this site states about other repos vs. those repos
npm run check:freshness # Does each live site (this, KhataGO, EduScale) serve its repo's main? Today: 3 of 4 serve main, 1 unverifiable, job PASSES. The KhataGO row is no longer red — its Aug-30→Sep-6 deploy outage is over and /api/version answers — it now reads "cannot verify (private)", because the Actions token cannot read a private repo's main. That becomes a real tick if KhataGO goes public. FRESHNESS_GRACE_MINUTES (default 30) = window in which a behind sha / 404 is "deploying", not FAIL

# Regenerate all screenshots (11 pages × 2 themes × 2 viewports)
# Requires prod server: npm run start
npx playwright test e2e/screenshots.spec.ts --project=chromium --workers=1
```

## Architecture

```
app/                    # Next.js App Router pages
  HomeContent.tsx       # Home page — hero (static positioning, no cycling titles), "Things I'm building to learn" strip, featured posts
  metadata.ts           # Root Metadata (OG + Twitter)
  page.tsx              # Home — renders HomeContent + FAQPage JSON-LD
  layout.tsx            # Root layout: Providers → ThemeProvider → skip-nav → Navbar → main#main-content → Footer → GA + Sentry
  providers.tsx         # "use client" — QueryClientProvider for TanStack Query
  globals.css           # CSS variables (light + dark tokens via :root / .dark), focus-visible styles

  api/
    contact/route.ts    # POST — Zod validation + Resend email + in-memory rate limit (5/hr per IP) + graceful 503+mailto fallback when RESEND_API_KEY missing
    og/route.tsx        # Dynamic OG image (@vercel/og) for project detail pages; sends X-Robots-Tag: noindex (a share card, not a page; still allowed in robots.txt so the header is read)
    statistics/route.ts # GitHub + LeetCode stats with 10s upstream timeout + snapshot fallback
    version/route.ts    # GET — { sha, shortSha, ref, deployedAt, env } for THIS deployment; baked from VERCEL_GIT_COMMIT_SHA at build (next.config `env`), force-dynamic, no-store, noindex. Read by scripts/check-deploy-freshness.mjs. lib/version.ts resolves it.

  about/                # About page
  blog/[slug]/          # Individual blog post (MDX)
  blogs/                # Blog listing
  contact/              # Contact form (calls /api/contact, falls back to mailto on 503)
  hire/, hire-me/       # permanentRedirect → /services
  services/             # "What I work on" — neutral; NOT a freelance landing page (see __tests__/no-hire-copy.test.ts)
  portfolio/            # Portfolio listing
    PortfolioContent.tsx
    PortfolioSkeleton.tsx  # "use client" — used as loading.tsx target (NEVER remove "use client" — framer-motion there breaks SSG without it)
    loading.tsx
    [id]/
      page.tsx
      ProjectDetailContent.tsx   # Picks the layout from project.isShowcase: components/ProjectDetail/ShowcaseProject (hero, architecture, screens, narrative, incidents) or StandardProject (main column + sidebar). Both share CaseStudyCard (problem/solution).
  statistics/           # GitHub + LeetCode stats page with snapshot fallback. Contributions are summed from 2024-01-01 (lib/github-service.ts), NOT the trailing year the GitHub profile shows — every caption derives its window from lib/contribution-range.ts; never write "Last 365 days" there again.

components/
  navbar/               # Sticky navbar with mobile overlay
  ui/                   # shadcn/ui primitives
  Showcase/
    ArchitectureDiagram.tsx  # Layered architecture visualization (lucide icons per layer)
    KeyMetrics.tsx           # 3-card metric grid used on showcase project detail pages
    ThemeComparison.tsx      # Light/dark image toggle for project screenshots
  ExperienceSection, EducationSection, SkillsSection, Achievements
  stats-charts.tsx      # Dynamic import (ssr:false) — recharts
  github-contribution-heatmap.tsx

constants/
  projects.ts           # ALL project data (cards + showcase detail screens). Project = { id, title, description, tags, github, live, isShowcase, architecture, keyMetrics, userFlow, showcases, features, techStack, problem, solution, challengesSolved }
  index.ts              # ExperienceSection / EducationSection data + itemVariants + shared animation config

content/
  blog/                 # 38 MDX files: 17 archived, 19 published (three 2026-12-06 posts at the top of BLOG_SLUGS; the 10-post 2026-10 batch went live 2026-12-05, dated that day, and stays inside the STAGED block so __tests__/staged-posts.test.tsx keeps checking it), 2 TODO drafts — unlisted ones are not served (404 live). Every published post must be in the sitemap, llms.txt "Blog posts", llms-full.txt, RSS and the /blogs Blog JSON-LD (app/blogs/schema.ts): __tests__/published-post-surfaces.test.ts — YAML frontmatter + **HTML** body. Not MDX: there is no MDX compiler, and `content/blog/` is in `.prettierignore` because Prettier parses .mdx as JSX and inserts `{" "}` tokens that ship as literal text. Add new posts here, then add slug to BLOG_SLUGS in blog-data.ts.

data/
  statistics-snapshot.json    # Last-known-good GitHub + LeetCode numbers — served by /statistics when live APIs time out (in .prettierignore)

lib/
  blog-data.ts                # BLOG_SLUGS, loadPost (gray-matter), helper exports
  github-service.ts           # GitHub API calls + getLocalDate/daysBetween
  leetcode-service.ts         # LeetCode API calls + streak calculation
  statistics-snapshot.ts      # getStatisticsSnapshot() — reads data/statistics-snapshot.json
  constants.ts                # SOCIAL_LINKS, CONTACT_INFO, SITE_URL, META_DEFAULTS
  claims.ts                   # Numbers stated about OTHER repos (BALLAST ledger findings, KhataGO tool count, KhataGO eval count) — defined once, imported by every page, verified daily by check-project-claims.mjs
  phone.ts                    # Contact-form phone validation/normalisation (accepts +91 / spaces / dashes)
  blog-constants.ts           # BLOG_AUTHOR, SITE_URL (for layout schema)
  blog-html.ts                # makeScrollRegionsFocusable — adds tabindex="0" to <pre>/<table> in post HTML at render (they scroll on a phone; axe scrollable-region-focusable kept the a11y job red 2026-08-30 → 09-05); escapeCodePathLiterals — writes the slash of a quoted path inside <pre>/<code> as &#x2F; (Googlebot crawled code-sample strings like './validation.pipe' as 404s); renderPostHtml = both, the only thing the post page injects
  animations.ts               # Shared framer-motion variants (fadeIn, staggerContainer)
  utils.ts                    # cn() utility

scripts/
  check-live-urls.mjs            # Daily URL health check (GitHub Actions). Reads every `live`/`github` URL out of constants/projects.ts, so it widens automatically when a project is added. KNOWN_PRIVATE entries carry an expiry.
  check-deploy-freshness.mjs     # Daily FRESHNESS check. For this site, KhataGO and EduScale (frontend + backend health): fetch the served sha, compare with the repo's `main` via the GitHub API. Fails if the served sha is not an ancestor of main, if main has been ahead >24h, or if /api/version 404s while main has the route. Inside a 30-minute grace window (FRESHNESS_GRACE_MINUTES) a behind sha or a 404 is `deploying` (exit 0 + warning) — the window is anchored on the OLDEST change live is missing (oldest unserved commit / the commit that put the route on main), never on main HEAD, which a fresh unrelated commit would reset. KhataGO is private to the Actions token → sha reported "cannot verify (private)", but its 404 still FAILS from the declared route date (2026-09-05), with no grace (no commit times) and with the declared date as a stated LOWER bound ("at least 1d behind main"). ✅ **No longer red (2026-09-13): those deploys are fixed** — KhataGO serves `a8907d5` and `/api/version` answers, so the 404 branch no longer fires. The row is now `cannot verify (private)`, which does not fail the job; it turns into a real tick if the repo goes public. A failing row also says how long live has been behind (`formatAge`: minutes < 90m, hours < 24h, whole days beyond — a week reads as "7d") and, for targets that declare `migrations: "prisma"` (KhataGO, EduScale backend), one extra line naming the cause class: a failed migration wedges Prisma with P3009 and blocks every later deploy. Every run prints `N of M apps serve main` (+ a ::notice:: annotation).
  deploy-freshness-decision.mjs  # The I/O-free decision half of the above (injected clock + lazy probes), plus formatAge / CAUSE_HINTS / causeHint / summarize. Unit-tested in __tests__/deploy-freshness-{decision,cause-hint,format}.test.ts (shared fixtures in __tests__/helpers/deploy-freshness-fixtures.ts): fresh, deploying-inside-grace, stale-outside-grace, 404 inside/outside grace, private, the env parsing, the age formatting (minutes/hours/days/unmeasurable), which rows carry a cause hint, and the summary line.
  check-project-claims.mjs       # Daily CLAIM check (runner). The claim list lives in scripts/claims/claim-list.mjs, the verdict logic in scripts/claims/evaluate.mjs (injected readers; unit-tested in __tests__/claim-check-evaluate.test.ts), the SHA-pinned GitHub reads in scripts/claims/fetchers.mjs. Verifies the NUMBERS projects.ts states about other repos against those repos. Every false claim here started as a true one — "Vitest (147)" was right when written and wrong four merges later. Fetches at a resolved SHA, never at `main`: raw.githubusercontent's CDN serves stale objects for minutes after a push, which made an earlier version flaky exactly when it mattered.
  migrate-blog.mjs               # One-time script: extracted blog posts from old blog-data.ts

.github/workflows/
  ci.yml                     # quality (tsc · eslint · prettier · jest) + a11y (a11y.spec.ts, both viewports, next dev) + e2e (recruiter-journey + meta-and-schema, chromium, production build)
  url-health-check.yml       # Daily 10:00 UTC cron: `check` job runs check-live-urls.mjs (is it up); `freshness` job runs check-deploy-freshness.mjs (is it current). ✅ Both PASS as of 2026-09-13 — the KhataGO deploy outage that made freshness red is fixed. Its row is now `cannot verify (private)`, which is amber, not a failure.
  claim-check.yml            # Daily 10:30 UTC + on PRs touching constants/projects.ts. Runs check-project-claims.mjs.
  (Supabase keepalive workflow DELETED — replaced by per-project Vercel crons inside KhataGO + DevTrack + EduScale/Frontend)

public/
  Images/                     # Static images (shailesh.webp, project screenshots, per-project /Images/<project>/)
  Images/screenshots/         # Playwright screenshots (gitignored; regenerate via e2e/screenshots.spec.ts)
  Shailesh_Chaudhari_Resume.pdf
  llms.txt, llms-full.txt     # AI crawler context files
  feed.xml/route.ts           # RSS feed
  sitemap.xml, robots.txt
```

## Environment variables

| Variable                               | Required | Purpose                                                                                                                          |
| -------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID`        | Optional | Google Analytics (skipped if unset)                                                                                              |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional | Google Search Console meta tag                                                                                                   |
| `GITHUB_TOKEN`                         | Optional | GitHub API rate limit (statistics page)                                                                                          |
| `RESEND_API_KEY`                       | Optional | Enables /api/contact real email send. Without it the endpoint returns 503 + fallback:"mailto" and the UI falls back to `mailto:` |
| `RESEND_FROM`                          | Optional | Custom `From` header (requires verified Resend domain). Defaults to `onboarding@resend.dev`                                      |

## Theming

`next-themes` with `attribute="class"`. Light/dark CSS tokens live in `app/globals.css` under `:root` and `.dark`. Playwright screenshots set theme via `localStorage.setItem("theme", "light"|"dark")` then `page.reload()`.

**Critical gotcha:** Any component that uses `framer-motion` **MUST be `"use client"`** — if a server component renders `motion.*`, SSG prerender fails with "Element type is invalid: got undefined" (we debugged this at length; the offender was `PortfolioSkeleton.tsx`). If the build fails with that error on any `/portfolio*` page, first suspect is a framer-motion import without `"use client"`.

## Testing

- **Unit tests** (`__tests__/`): see the gate's own number — paste it, never estimate it. Covers API routes (statistics, contact), blog functions, components (BlogCard, ProjectCard, EducationSection, KeyMetrics), utils, constants. Run with `npm test`.
- **E2E** (`e2e/`):
  - `routes.ts` — **not a spec.** Derives the route inventory (static + `/portfolio/<id>` from `constants/projects.ts` + `/blog/<slug>` from `BLOG_SLUGS`) so adding a project or post automatically widens the asset / SEO gates.
  - `navigation.spec.ts` — desktop + mobile nav sanity
  - `portfolio-detail.spec.ts` — showcase + fallback project details
  - `blog.spec.ts` — blog listing + post navigation
  - `seo.spec.ts` — hand-picked schema blocks
  - `a11y.spec.ts` — axe WCAG 2 A/AA on every route × light + dark
  - `screenshots.spec.ts` — full-page screenshots generator (not a test, artifact-only)
  - `ux-capture.spec.ts` — visual audit harness: every page at 1440 + 390 in **both** themes → `/tmp/portfolio-ux/` (artifact-only, reviewed by eye)
  - `api-endpoints.spec.ts` — API route sanity
  - `console-and-links.spec.ts` — **broken-links + console-error gate** — 11 pages × 0 errors required. Whitelists benign third-party noise (GA, Vercel Insights, Sentry).
  - `asset-integrity.spec.ts` — **every route** × 0 console errors / 0 failed requests, every `<img>` decoded with non-zero intrinsic size, og+twitter images resolve to real bytes, icons + manifest + the resume PDF (asserts `%PDF-` magic bytes), and the legacy `/hire` `/hire-me` `/blog` redirects.
  - `recruiter-journey.spec.ts` — **one sequential journey** (runs in CI, chromium): home (hero above the fold, no availability/freelance copy) → /portfolio → a project detail → /engineering (findings render, internal write-ups 200) → resume PDF (200, `application/pdf`, `%PDF-`, >20 KB, plus the `/resume` redirect) → /contact (mailto + form present, **no phone number in text or markup, no "project in mind" copy**). Plus case-study substance, live/repo popups, every card resolves. The old "Hire me" CTA assertion is gone with the CTA.
  - `blog-journey.spec.ts` — listing → post → MDX rendered as HTML → RSS well-formedness → per-post OG image → BlogPosting JSON-LD.
  - `contact-form.spec.ts` — real validation copy, server-side Zod validation, and the 503 + `fallback:"mailto"` path (the default behaviour with no `RESEND_API_KEY`).
  - `statistics-fallback.spec.ts` — snapshot renders in the SSR HTML and survives an upstream 504 / a 12s hang.
  - `internal-links.spec.ts` — **crawler's-eye internal-link gate (CI)**: every route + feed/sitemap/robots/llms files; every href/src AND every quoted path literal in the page (inline RSC payload included), resolved against the page, must not 404/410. Origin: Search Console 404s for `/validation.pipe`, `/health`, `/login?error=…` — code-sample strings from post bodies that `/`, `/blogs` and `BlogLayout` serialised into the RSC payload. Rule: **never pass a whole post to a client component** — listings use `withoutBody` (lib/blog-data.ts). Also asserts `/portfolio/holdfast` is 404 and out of the sitemap. Absolute URLs count only on the canonical origin (`SITE_URL`, checked as a path on the test server); every other origin is skipped, **localhost included** — matching against the test server's own origin made `'http://localhost:3000/auth/callback'` in the Supabase post's code fail CI (:3000) and pass on a pinned port (2026-10-25).
  - `meta-and-schema.spec.ts` — per-route title/description/canonical/og:type, **brand appears at most once in `<title>`**, unique canonicals + titles, valid JSON-LD, sitemap ↔ robots ↔ servable-routes consistency.
- `e2e/` tests require a running server. **CI runs four of them** (`.github/workflows/ci.yml`): the `a11y` job runs `a11y.spec.ts` on both viewports against `next dev` (~7 min); the `e2e` job builds, then runs `recruiter-journey.spec.ts` + `meta-and-schema.spec.ts` + `internal-links.spec.ts` on chromium against `next start` (Playwright starts it via `PLAYWRIGHT_WEB_SERVER_COMMAND`). Everything else is local-only — run it before a PR that touches what it covers.
- **Pin the port.** Port 3000 is often taken by another app on this machine, which silently points the whole suite at the wrong site. Run the gates against a production build:
  ```bash
  npm run build && npx next start -p 3230
  PLAYWRIGHT_NO_SERVER=1 PLAYWRIGHT_PORT=3230 npx playwright test --project=chromium
  ```
  `PLAYWRIGHT_PORT` drives both `baseURL` and the auto-started dev server; `PLAYWRIGHT_NO_SERVER=1` tells Playwright you started the server yourself.

## Conventions

- Page components are `*Content.tsx` with `"use client"`, imported by the page's `page.tsx` (a server component).
- `metadata.ts` per-page file exports the Next.js `Metadata` object (so server-rendered head can consume it).
- All constants (social links, contact info) come from `lib/constants.ts` — **never hardcode URLs/emails**.
- Images: use `next/image` everywhere. Store new images under `public/Images/<project-name>/`.
- Blog posts: add MDX to `content/blog/`, then add the slug to `BLOG_SLUGS` in `lib/blog-data.ts`. (`next-sitemap` and `data/blog-manifest.json` are gone as of 2026-09-20: the config was never wired to `postbuild`, nothing read the manifest it existed for, and had anyone wired it up the standard way it would have written `public/robots.txt` and `public/sitemap.xml` over the App Router routes — reintroducing `lastModified: new Date()` on every URL, named AI-crawler groups that repeat no disallow list, and `/hire` at priority 0.8 though it is a permanent redirect.) `archived: true` in frontmatter keeps a post at its URL (200) but out of the index / home / RSS / tags **and the sitemap**, served with `<meta name="robots" content="noindex, follow">` from `generateMetadata` — and deliberately NOT disallowed in robots.txt (Disallow + noindex cancel). The 17 posts from 2024 are archived this way; `publishedPosts` is what surfaces list, `blogPosts` is everything that renders. Guarded by `__tests__/archived-posts.test.ts` and the sitemap tests in `e2e/meta-and-schema.spec.ts`. There is no `/api/blogs` route any more — it served a stale hand-copied duplicate of the post list (with the "700+" title) that nothing consumed.
- **Commits:** no "Co-Authored-By: Claude" lines. Focused, imperative subject lines.
- **Pre-push hook (`.githooks/pre-push`):** enabled per clone by the `prepare` script (`scripts/install-git-hooks.mjs` sets the repo-local `core.hooksPath`, only when this repo is the git root and no other hooksPath is set). Vercel deploys `main` whatever CI says, so on a push to `main` that touches SEO paths it runs the fast SEO Jest suites, and it always blocks a push to `main` that removes `public/google5c16a36058a0e9e7.html` (Search Console verification). Bypass: `git push --no-verify`. Fixture tests: `__tests__/pre-push-hook.test.ts`.
- **`seo-check` skill:** `.claude/skills/seo-check/SKILL.md` (tracked; the rest of `.claude/` is ignored). Lighthouse locally is `npx @lhci/cli collect` + `assert` only: `.lighthouserc.js` uploads to temporary-public-storage, so never `autorun` or a bare `upload` (guarded by `__tests__/seo-check-skill.test.ts`).
- **Project meta descriptions:** `metaDescription(project)` = `seoDescription ?? description`, at most 155 characters (`__tests__/project-seo.test.tsx`). `writeUps` lists a project's posts (standard sidebar, and a "Write-ups" section on showcase pages); each post links back to `/portfolio/<id>`, and every post that links a project must be in its `writeUps` (`__tests__/project-seo.test.tsx`). The sitemap lists no `/api/og` card, since no page displays one.
- **Recruiter pass 2026-12-06 (`__tests__/positioning.test.ts`):** positioning is "AI agents and backend systems" everywhere (hero eyebrow = `PROFILE.availability.line`, home `keywords` in `app/metadata.ts` — a page's list replaces the layout's — contact and /portfolio descriptions); no "full-stack" headline, no "payments" domain. KhataGO is the first /portfolio card. The /portfolio FAQ counts `sideProjects` (everything but the two "(ContextQA)" cards). **EduScale battles are multiple-choice quiz battles, never "coding battles"** (BattleQuestion = options + correct_answer; the LaTeX resume says "real-time quiz battles"), on every surface and in the compiled resume.
- **KhataGO has no reconciliation feature** (roadmap only in its FEATURES.md). `__tests__/khatago-claims.test.ts` bans the word from the KhataGO copy, its meta description and the llms files, and bans reconciliation feature claims on every surface that names KhataGO. The resume's "reconciliation pipeline" wording went on 2026-12-06 (`__tests__/resume-data.test.ts` bans it there).

## Accessibility baseline (WCAG AA)

- Skip-to-main link in layout (`<a href="#main-content">`)
- `<main id="main-content">` landmark
- `<nav aria-label="Main navigation">` with logo `aria-label`
- `focus-visible` outline: `2px solid hsl(var(--ring))` in globals.css
- All interactive elements use semantic HTML (`<button>`, `<a>`) — no click handlers on `<div>`
- WCAG 2.2 AA (2026-12-05): `e2e/a11y.spec.ts` scans with the `wcag22aa` tags and adds keyboard tests (focus never fully under the 64px fixed navbar — `html { scroll-padding-top: 5rem }`; no Tab stop on sr-only links, so the /blogs crawler index is `tabIndex={-1}`) and a contact-error-state scan. `--input` must stay ≥3:1 and `--destructive-accent` ≥4.5:1 against `--background` in both themes (`__tests__/a11y-tokens.test.ts`); field errors use `text-destructive-accent`, never `text-red-500` (3.76:1).
- **LCP rule:** never ship an above-the-fold heading, intro or first image inside a framer-motion wrapper that starts at `opacity:0` — use `initial={false}` or a transform-only CSS keyframe (`rise-in`). The first `/portfolio` card image is `preload` + `fetchPriority="high"`. Guarded by `__tests__/lcp-visible-first-paint.test.tsx`.
- `/api/contact` accepts only `application/json` from its own Origin (415 / 403 otherwise) — a text/plain cross-site POST skips CORS preflight. `/api/og` is cacheable (`s-maxage=604800`).
- CI's Playwright jobs are pinned to `ubuntu-24.04` (Playwright 1.59 cannot install Chromium on 26.04); `__tests__/ci-runners.test.ts`.

## Keepalive infrastructure (cross-project)

- This portfolio is deployed on Vercel. The 3 Supabase-backed projects (KhataGO, DevTrack, EduScale/Frontend) each own `/api/cron/keepalive` + `vercel.json` cron at `0 9 * * *`. Each does a real DB query (Prisma `SELECT NOW()` / Supabase `auth.getSession()`).
- EduScale Backend has its own Vercel cron at `/api/v1/health` which pings Redis + Postgres + Bull daily at 09:00 UTC (keeps Upstash Redis unpaused).
- Secret convention: cron endpoints in the sibling repos (KhataGO, DevTrack, EduScale) gate on `Authorization: Bearer $CRON_SECRET`. Add `CRON_SECRET` in each of those projects' Vercel env (Production) before redeploying. **This portfolio repo has no cron routes of its own** — the mention is here so future-me doesn't add an unprotected one by accident.

## Known gotchas

- `PortfolioSkeleton.tsx` (loading.tsx target) **MUST** have `"use client"` — framer-motion imports without it crash SSG.
- `data/blog-manifest.json` + `data/statistics-snapshot.json` are generated artifacts — listed in `.prettierignore`. If Prettier touches them, the `format:check` CI step fails.
- The `KeyMetrics` / `ArchitectureDiagram` / `ThemeComparison` components are already direct imports (not `next/dynamic`) — `next/dynamic` with `ssr:false` inside a "use client" component also triggers the Turbopack SSG bug.
- **Scope (locked 2026-08-15):** the featured set is **KhataGO, EduScale and this portfolio**, plus the ContextQA work (Vibe Testing, AxeTos) and the OSS libraries. Demo projects — holdfast, redis-battle-demo, stripe-payments-demo, razorpay-patterns-demo — were **removed** on the owner's call: a demo app is not a resume item, and anything worth showing should live inside a real project instead. Do not re-add them.

## Related docs (external — NOT tracked in this repo)

Working-state docs live outside the public repo to keep roadmap, recruiter strategy, and WIP drafts off GitHub. All paths below are absolute on the owner's machine.

- `/Users/shaileshchaudhary/Desktop/Coding/docs/portfolio-next/MANUAL.md` — tasks that require the owner's credentials / accounts / writing.
- `/Users/shaileshchaudhary/Desktop/Coding/docs/portfolio-next/TODO.md` — code-executable backlog.
- `/Users/shaileshchaudhary/Desktop/Coding/docs/portfolio-next/PLAN.md` — 3-month plan, target companies, priorities.
- `/Users/shaileshchaudhary/Desktop/Coding/docs/portfolio-next/drafts/` — OSS contribution drafts, Razorpay plan, Loom storyboards, audits, etc.

If a future session needs any of these, read from the path above. Do NOT recreate them inside this repo.
