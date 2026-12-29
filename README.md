# Sweety

A personal glucose log built with React, Tailwind, Framer Motion, Recharts, Express and PostgreSQL. Track four daily slots, add context and review daily, month-to-date and previous-month reports.

**This app doesn't replace advice from your doctor. Estimates are for tracking only, not for diagnosis or emergency decisions.** Sweety is not emergency monitoring. Use synthetic data for this demo.

![Morning dashboard](screenshots/daily.png)

[Sign in](screenshots/login.png) · [Editor](screenshots/validation.png) · [Monthly report](screenshots/monthly.png) · [Mobile dashboard](screenshots/mobile.png) · [Mobile reports](screenshots/mobile-reports.png)

## Daily reset and reading times

At midnight, the dashboard automatically starts a new day at **0/4**. Yesterday’s readings stay in Reports. You don’t need to refresh the page, run the seed again or reset the database.

| Local time | Slots available for today |
|---|---|
| 00:00–04:59 | Closed overnight |
| 05:00–08:59 | Morning (fasting) |
| 09:00–12:59 | Morning and after breakfast |
| 13:00–18:59 | Morning, after breakfast and after lunch |
| 19:00–23:59 | All four slots |

Each slot opens automatically and stays available until midnight. At 14:00 you can add a missed morning reading, but dinner stays locked until 19:00. Each slot accepts one reading. If the tab was asleep, Sweety checks the time when you return. Sign in again if your two-hour session has expired.

The greeting follows the visual scene. For example, at 09:30 you can see “Good morning” while **After breakfast** is open. Changing the scene never changes the reading schedule.

You can correct existing readings or select a past date in Reports to add a missed entry. The browser uses your device clock, and the API checks the server clock when you save. Set `TZ` to match your device’s time zone.

## Setup

Copy `.env.example` to `.env` with `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` on macOS/Linux. Keep this file private. Set a random JWT_SECRET (generate with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`) and choose a DEMO_PASSWORD of at least 8 characters and at most 72 bytes.

### Docker Compose

Install Docker with Compose v2. From this directory run

```sh
docker compose up --build -d
docker compose exec api npm run migrate
docker compose exec api npm run seed
```

Open http://localhost:8080 and sign in as `demo@example.com` with DEMO_PASSWORD. Run the seed once on an empty demo account. It inserts 61 full days of historical sample readings, leaving today empty, and refuses to overwrite an existing user. Nginx serves the React build and proxies /api to Express. PostgreSQL 16 and Redis 7 use named volumes. `docker compose logs -f api` shows development reset links and reminder logs. Stop with `docker compose down`. The Compose passwords, HTTP and development mode are for local testing only.

### Local development

Use Node.js 22.18+ and npm. For PostgreSQL and Redis alone run `docker compose up -d db redis` and set DATABASE_URL and REDIS_URL as below. Alternatively create a PostgreSQL database with a role that can migrate its schema. With both URLs empty the app uses embedded PostgreSQL and skips scheduling.

```sh
npm ci
npm run migrate
npm run seed
npm run build
npm start
```

Open http://localhost:3000. For hot reload keep the backend running, set APP_URL to http://localhost:5173 and run `npm run dev` in another terminal. The Vite proxy targets port 3000. Restart the API after changing environment variables. Stop it before migrating, seeding or resetting embedded storage.

### Environment

| Variable | Purpose |
|---|---|
| DATABASE_URL | PostgreSQL connection, e.g. `postgres://sweety:sweety@localhost:5432/sweety` with Compose. Blank uses .data |
| REDIS_URL | `redis://localhost:6379` for the worker, optional outside Docker |
| TEST_DATABASE_URL | Optional **disposable** PostgreSQL database ending in _test. Tests truncate its Sweety tables. Blank uses memory |
| TEST_REDIS_URL | Optional disposable Redis for a real queue test |
| JWT_SECRET | Signing key, required in production. Blank development keys change on restart |
| DEMO_PASSWORD | Used only when creating the demo account |
| APP_URL | Browser origin for reset links, without trailing slash |
| PORT / TZ | API port and server calendar time zone, default example 3000 and Asia/Kolkata |
| NODE_ENV | development enables local reset links. production needs HTTPS for cookies |
| LOG_LEVEL | Pino log level, e.g. info or silent |
| TRUST_PROXY | 0 directly, 1 only behind a single trusted proxy replacing forwarded IPs |

### Tests and maintenance

- `npm test` runs Supertest against a separate database, then Vitest and React Testing Library. Coverage includes account isolation, password changes, single-use reset, conflicts, limits, calendar windows, estimates, CSV, reminders, validation, unit conversion and scene boundaries.
- `npm run build` followed by `npm run preview:check` uses installed Chrome to exercise desktop and mobile flows against a disposable in-memory app and regenerates screenshots. Run with NODE_ENV=development.
- GitHub Actions uses Node 22, PostgreSQL and Redis on pushes and pull requests, runs migrations, tests and the production build.
- `npm run reset -- --confirm` **deletes all local Sweety users, readings and reminders**. It requires explicit development mode and embedded storage or a localhost database. Back up first. Rerun the seed only if desired.

## Notes

- New readings for today are cumulative. Once a slot opens, you can fill it until midnight. The API checks the time on save, including when moving an existing reading. The dashboard suggests the latest unfilled slot that has opened.
- The Compose CI job builds both images and checks the web client, sign-in, reading changes, persistence across an API restart, CSV export and the Redis schedule using temporary data.

- Versioned Knex migrations run on PostgreSQL at startup and via the migrate script. Embedded PGlite uses the same migration statements with a separate transactional ledger, one process at a time. Existing readings receive migration-time timestamps because earlier versions had no audit dates.
- Each account has four unique date/slot combinations per day. Full-day errors take precedence over duplicates. Opening a tile shows its details and edit form. Deletion and discarding modified forms require confirmation. Notes allow 200 characters and up to 12 comma-separated tags of 40 characters each. Tag filtering affects the list, not statistics or exports.
- Input and storage use whole mg/dl, 40–600. The display toggle divides by 18 for mmol/L and rounds to one decimal. The editor previews conversion. Labels outside 70–180 mg/dl are informational. Keep device and server calendar zones aligned.
- Auto uses local time. Morning begins at 05:00, Day at noon, Sunset at 17:00 and Night at 20:00. The manual override lasts for the tab session. Scroll blends toward the next scene, capped at 48%. Reduced motion disables decorative movement. The pointer button restores the native cursor.
- Daily uses the selected date. Month-to-date starts on the first. Monthly covers the entire preceding month. Charts plot logged values in slot order and omit missing readings. Monthly estimates require 30 readings and use (unrounded average mg/dl + 46.7) / 28.7. Weekly averages compare this Monday through today with the previous Monday–Sunday. Missing comparisons show a dash.
- Authenticated GET /api/readings accepts page, limit (maximum 100) and tag. GET /api/reports accepts day and period (daily, mtd, monthly). GET /api/reports/weekly returns both averages and percentage change. GET /api/reports/export?from=2026-01-01&to=2026-01-31 exports an inclusive interval with mg/dl, quoted notes and semicolon-separated tags. Formula-like text is prefixed with an apostrophe for spreadsheet safety.
- bcrypt hashes passwords. A two-hour HttpOnly, SameSite=Strict JWT avoids refresh-token storage but requires signing in again. Password changes and resets invalidate older tokens. Signing out clears the local cookie. Login, register and password routes share a process-local 10-attempt limit per IP every 15 minutes. Pino excludes credentials, headers, bodies and query strings from request logs.
- Forgot password always responds generically. The API stores only a SHA-256 hash of a random, single-use token for 30 minutes. In development only, open the reset link printed in the API terminal. Never share that log. No email is sent. Production requires a delivery provider.
- BullMQ schedules a 21:00 job in TZ (UTC if unset). It logs users with fewer than four readings and writes at most one reminder_logs row per patient/day. No notifications are sent.
- Before real use, add shared rate-limit storage, account-specific time zones, encrypted backups, privacy review, reset delivery and revocable sessions. Stream large CSV exports and add more browser and accessibility coverage.
