# Job Space by PW Skills

A job portal where learners prove themselves once and then apply. A learner signs in
with their phone, builds a profile (or uploads a resume), takes a Qualification round
and gets a **PW Job Passport** with a level (1 to 3). Jobs ask for a level, and the
passport is what they apply with. Admins post jobs, enter round results and move
applications through review.

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Prisma 7 on Postgres · Zod 4.
Mobile first; laptops get their own layouts from the same pages.

## Run it locally

You need Node 22 and a Postgres database (we use [Neon](https://neon.tech)).

```bash
npm ci
cp .env.example .env          # then fill it in, see below
npx prisma migrate deploy     # create the tables
npx prisma generate           # generate the application database client
npx prisma db seed            # optional: sample companies and jobs
npm run dev                   # http://localhost:3000
```

In `.env`, the app won't start without these:

| Key                                  | What to put                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| `DATABASE_URL`, `DIRECT_URL`         | Postgres URLs (pooled for the app, direct for migrations)                       |
| `SESSION_SECRET`, `ADMIN_API_KEY`    | 32+ random characters each: `openssl rand -hex 32`                              |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` | Admin sign in. Make the hash with `npm run admin:password -- "a long password"` |

Everything else in `.env.example` is optional and explained there.

**Signing in locally.** No SMS provider is connected, so in development the sign in code
is printed in the terminal and shown on screen. The admin panel is at `/admin/login`.

## Scripts

| Command                                                 | Does                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                                           | Dev server                                                    |
| `npm run typecheck` / `npm run lint` / `npm run format` | TypeScript, ESLint, Prettier                                  |
| `npm test`                                              | Unit tests (Vitest), the rules in `src/lib/**`                |
| `npm run test:e2e`                                      | Browser tests (Playwright): menus visible, no sideways scroll |
| `npm run build`                                         | Production build                                              |
| `npm run admin:password -- "…"`                         | Hash an admin password for `.env`                             |

Before you push: `npm run typecheck && npm run lint && npm test`.

## Read next

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**: how the code is laid out, where a new
  piece goes, and the rules that keep it working. Start here.
- **[AGENTS.md](AGENTS.md)**: the checks every screen change goes through (phone and
  laptop sizes, menus, dark mode).
- **[docs/DEPLOY.md](docs/DEPLOY.md)**: AWS setup and the launch checklist.

## Not connected yet

The code is ready; these need a provider or details from someone else:

- **SMS** for sign in codes (`src/lib/sms.ts`). Until then, sign in doesn't work in production.
- **Email** (`src/lib/email.ts`) needs an SMTP server (`SMTP_*`, `EMAIL_FROM`). Without one,
  emails are only printed in the terminal in development.
- **WhatsApp** updates (only the opt-in is saved).
- **LineupX**: coding profile sync and the Assessments API (a test link per learner and
  slot, results read back) are built. They need `LINEUPX_SSO_KEY`, and the rounds need
  `LINEUPX_ONLINE_TEST_ID` and `LINEUPX_CENTRE_TEST_ID`. Without a test id that round uses
  `LINEUPX_TEST_URL` and results typed in by an admin.
- **Centres**: the 6 PW IOI campuses (Bengaluru, Noida, Pune, Lucknow, Indore, Patna) are the test centres;
  the 5 old placeholders are turned off. Other PW Skills, PW Pathshala and PW Vidyapeeth
  centres must come from PW ops, imported as a CSV at `/admin/centres`.
