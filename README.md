# Sweety

A personal blood glucose log built with React, Express and PostgreSQL. Record one whole-number value in mg/dl per meal slot, review daily readings and compare daily averages across a month.

![Daily report](screenshots/daily.png)

[Sign in](screenshots/login.png) · [Reading form and validation](screenshots/validation.png) · [Monthly chart](screenshots/monthly.png)

## Install

Use Node.js 22.18+ and npm. From the project directory run `npm ci`. Copy `.env.example` to `.env` (PowerShell `Copy-Item .env.example .env` or Unix `cp .env.example .env`). Keep this file private.

- For PostgreSQL 16 run `docker compose up -d db` and wait for `docker compose exec db pg_isready -U sweety` to accept connections. The example DATABASE_URL matches this local-only Compose configuration. Alternatively create an empty database and set DATABASE_URL to its connection string with schema creation rights.
- For a quick local demo leave DATABASE_URL blank. PGlite runs PostgreSQL in-process and persists to .data. Run only one process against this directory at a time.
- Set TZ to your local IANA timezone. Set JWT_SECRET to a private random string. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. If omitted in development, restarting the server signs everyone out.

Tables are created automatically by the seed or server. Optionally set DEMO_PASSWORD (8 characters minimum, 72 bytes maximum) and run `npm run seed` once before starting. Sign in as `demo@example.com` with that password. The seed inserts 62 days of synthetic readings and refuses to overwrite an existing demo account.

## Run

- For a single process run `npm run build` then `npm start`. Open http://localhost:3000.
- For development run `npm start` and `npm run dev` in separate terminals. Open the Vite URL. If changing PORT, update the proxy in vite.config.js as well.
- Run `npm test` for validation, leap-year and year-boundary cases, access isolation, CRUD and report calculations. Tests use a disposable in-memory PGlite instance.

## Notes

- The detailed brief specifies PostgreSQL as the only database. The API hashes passwords with bcrypt and uses signed 12-hour HTTP-only cookies. Set NODE_ENV=production and use HTTPS and a persistent secret for secure cookies.
- Dates are calendar days. Use the same time zone on the server and device. Daily shows the chosen day, Month-to-date starts on day one and Monthly covers the preceding calendar month. Averages weight every reading equally. Charts connect recorded daily averages and skip missing days.
- Slots 0 through 3 mean fasting morning, after breakfast, after lunch and after dinner. A full day takes precedence over a duplicate slot error. Saving returns to the affected day.
- Authenticated GET /api/readings?page=1&limit=20 supports up to 100 rows per page. GET /api/reports accepts day (YYYY-MM-DD) and period (daily, mtd or monthly).
- This is an assignment demo for synthetic data. Before real patient use, add authentication throttling, password recovery, revocable sessions, account time zones, backups and a privacy review. Further work could include accessible chart alternatives and consent-based clinician sharing.
