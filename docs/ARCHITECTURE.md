# How Job Space is built

Read this before your first change. It explains where things live, how a request
moves through the code, and the rules that keep the app fast and safe.

## The folders

```
prisma/              schema.prisma (the database) and migrations/ (one folder per change)
src/
  proxy.ts           Middleware: sends signed out visitors to /signin, admins to /admin/login
  app/               Routes. A folder is a URL; page.tsx renders it, actions.ts holds its server actions
    admin/           Admin panel. (portal)/ is everything behind the admin sign in
    api/             JSON endpoints: jobs, cron, OAuth callbacks, health
  components/        React components, grouped by feature (jobs/, apply/, qualify/, admin/...)
    ui/              Shared building blocks: Link, Dropdown, Combobox, Select, Switch
    layout/          SiteHeader, DesktopNav, BottomNav, the My space rail, Footer
  lib/
    services/        Every database read and write. Server only.
    <domain>/        Pure rules for one area (qualify/, jobs/, auth/, resume/...). No database,
                     unit tested next to the file (*.test.ts)
    validators/      Zod schemas for forms and API input
    env.ts           Every environment variable, checked at start up
  generated/         Prisma client. Made by `prisma generate`, not committed
e2e/                 Playwright tests
docs/                This file and DEPLOY.md
```

Where a new piece goes:

| You are adding                                | Put it in                                               |
| --------------------------------------------- | ------------------------------------------------------- |
| A page                                        | `src/app/<url>/page.tsx`                                |
| A form submit or button that changes data     | a server action in `src/app/<url>/actions.ts`           |
| A database query                              | a function in `src/lib/services/<area>.ts`              |
| A rule or calculation (scores, dates, prices) | `src/lib/<area>/<name>.ts` with a `.test.ts` beside it  |
| A component used on one feature's pages       | `src/components/<feature>/`                             |
| A component used everywhere                   | `src/components/ui/`                                    |
| A database column or table                    | `prisma/schema.prisma` plus a new migration (see below) |

## How a request flows

```
browser ─► proxy.ts ─► page.tsx (server component) ─► lib/services ─► Postgres
                │            │
                │            └─ client components for anything interactive
                └─ only checks a cookie exists; the page checks it is real
```

A change (saving a profile, booking a round, applying) goes through a server action:

1. **Who is calling.** `getSessionUser()` for learners, `assertAdmin()` for admins. Never
   rely on `proxy.ts`: it only looks for a cookie and anyone can make one.
2. **Rate limit** when it costs money or could be abused: `hitRateLimit(key, LIMITS.x)`.
3. **Validate** the input with a Zod schema from `lib/validators`.
4. **Call a service** in `lib/services`, which does the database work.
5. **Return** `{ ok: true }` or `{ ok: false, error }`. Throw only for real bugs.

## Rules that keep it working

1. **Database code lives in `lib/services` only**, and each service file starts with
   `import "server-only"` so it can't end up in the browser.
2. **Rules are pure and tested.** Anything with logic (levels from scores, booking slots,
   resume parsing, which passport covers a job) lives in `lib/<area>/` with no database
   access, and has a test. Services call these.
3. **Session reads go inside `<Suspense>`.** The app runs with `cacheComponents`: a page is
   pre-rendered and cached, and only the parts in Suspense run per visitor. Reading cookies
   (the session) outside Suspense fails the build.
4. **Public data is cached.** Job lists and job pages use `"use cache"` with
   `cacheTag(JOBS_CACHE_TAG)`. Admin job edits clear that tag. Don't clear it on every
   learner action; at scale that empties the cache all day.
5. **Links come from `@/components/ui/Link`**, not `next/link` (ESLint stops you). It turns
   off prefetching when the learner has Data saver on.
6. **Menus use `ui/Dropdown` or `ui/Combobox`**, never a native `<select>`. See AGENTS.md.
7. **Lists sit in a `SectionBoundary`** (inside their Suspense) so a failed list shows an
   error card and the rest of the page keeps working.
8. **Secrets only come from `env.ts`.** Add a new variable there and to `.env.example` with
   a comment saying what it is.

## Changing the database

1. Edit `prisma/schema.prisma`.
2. `npx prisma migrate dev --name what_changed` creates `prisma/migrations/<time>_what_changed/`.
3. `npx prisma generate` refreshes the client in `src/generated`.
4. Commit the schema and the migration together. Never edit a migration that has already
   run anywhere; add a new one.
5. Production runs `npx prisma migrate deploy` before the new version goes live.

## Sign in and roles

- **Learners** sign in with their phone and a 6 digit code. The phone number is who they
  are. The session is a signed cookie (`js_session`). Bumping `User.sessionVersion` signs
  them out everywhere.
- **Google and LinkedIn** attach to that account through a verified email address
  (`lib/auth/oauth.ts`, `api/auth/[provider]`).
- **Admins** have their own sign in at `/admin/login` with an email and a scrypt password
  hash, and their own cookie (`js_admin`, sent only to `/admin`).
- **The jobs API** (`/api/jobs`) takes an `ADMIN_API_KEY` header for writes.

## The learner journey

```
Sign in ─► Profile ─► Qualify ─► Apply ─► Done
            │           │
            │           ├─ book a round (online or at a centre): /qualify/book
            │           ├─ take it on LineupX at the slot time:   /qualify/[code]/start
            │           └─ result, read from LineupX (or admin):  /qualify/[code]/result
            └─ resume upload fills it in: lib/resume/
```

A cleared round issues a **Passport** (`Passport` table) with a level and a number of
applications (3, online or centre), valid for 3 months. Applying uses one. A passport covers
jobs at its level and below. A job's level is set from its pay (`lib/jobs/level.ts`), never
typed in.
The rules are in `lib/qualify/rules.ts`.

### Test centres

- Admins keep the list at `/admin/centres` (add, edit, turn off, CSV import). Each centre
  has a brand, an address and exact latitude and longitude.
- Every job picks its centres in the job form. Level 3 jobs need at least one
  (`services/jobs.ts`, `resolveCentres`). Level 1 and 2 jobs may have none: then the round
  is online only.
- The booking page lists only the job's centres, nearest first when the learner shares
  their location, otherwise their city first (`lib/qualify/centres.ts`, `sortCentres`).
  The browser does the distance maths, so the location never reaches the server.
- `createBooking` checks the centre again on the server (`canBookAt`).
- A Level 3 job's round is centre only: the booking page hides the online option and
  `createBooking` refuses an online booking for it (`CENTRE_ONLY`).
- A centre with bookings can't be deleted (the foreign key is RESTRICT), only turned off.

### Rounds on LineupX

- The start page asks LineupX once for the learner's own link (`getTestLink`) and keeps it on
  the booking. LineupX finds the learner by email, so only a verified email is sent: the link
  signs in whoever opens it.
- Results: `api/cron/lineupx-results` asks LineupX about every finished slot still waiting
  (every 5 minutes for 6 hours, then hourly for 3 days). The result page also asks once when
  the learner comes back from LineupX. Only an attempt started inside the slot counts.
  Sections named like our four areas give the area scores; otherwise every area gets the
  overall percentage. No attempt 30 minutes after the slot: absent. Anything unclear is left
  for an admin, with a note on `/admin/rounds`.

## Outside services

| Service                 | Code                                                                                       | State                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| LineupX coding profiles | `lib/lineupx/`, `lib/services/coding.ts`, `api/cron/lineupx-sync`                          | Built, needs `LINEUPX_SSO_KEY`                              |
| LineupX rounds          | `lib/lineupx/assessments.ts`, `lib/services/lineupx-rounds.ts`, `api/cron/lineupx-results` | Built, needs the key and the two test ids                   |
| S3 for resumes          | `lib/storage.ts`, `lib/services/resume.ts`                                                 | Built, needs `S3_BUCKET`; local dev keeps files in Postgres |
| SMS, email              | `lib/sms.ts`, `lib/email.ts`                                                               | Not connected: log in development, refuse in production     |

## Security in one place

- Per-IP limits read the visitor's IP from the entries our own proxies add
  (`TRUSTED_PROXY_HOPS`), never from what the visitor sends.
- Security headers (no framing, nosniff, permissions, HSTS) are set in `next.config.ts`.
- Redirects after sign in only go to paths inside the app (`lib/auth/next-path.ts`).
- Resumes are private. A learner opens only their own (`/profile/resume`); an admin
  downloads the one sent with an application. Both go through the app, never a public link.
- Every resume upload is its own `ResumeFile` row that never changes. The profile points at
  the current one and each application at the one it was sent with, so replacing a resume
  never changes what an employer already has. A replaced file is deleted only once no
  application uses it.

## Files to split when you next touch them

These work but are long. Split them when you change them, not as a separate project:

- `components/apply/ProfileForm.tsx` (about 1,000 lines): one component per section.
- `components/admin/JobForm.tsx` (about 800 lines): the same.
- `components/jobs/JobDetail.tsx` and `components/recruiters/sections.tsx` (about 600 each).
- `lib/services/qualify.ts`: bookings, passports and admin results could be three files.
