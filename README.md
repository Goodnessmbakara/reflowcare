# ReflowCare

**Track 1 — Health | 10Alytics Global Hackathon 2026 | UN SDG 12**

AI autopilot for hospital capacity, medical-supply rescue, and environmental impact. Forecasts regional strain from the official synthetic 2018–2024 CSVs, rebalances waitlists and near-expiry stock, and runs four n8n workflows (watchdog, paired swap, PO blocker, CFO/SDG 12 receipt) with a local dual-mode fallback.

## Repository layout

| Path | Contents |
|---|---|
| `PRODUCT_BRIEF.md` | Plain-English product brief |
| `PRD.md` | Functional requirements (FR-1–FR-8) |
| `AGENT_HANDOFF.md` | Build handoff, architecture, judge hooks |
| `datasets/health/` | Official Track 1 synthetic CSVs (L1) |
| `datasets/enrichment/` | Cited 2025–2026 snapshots + `assumptions.json` (L2) |
| `datasets/enrichment/DATA_SOURCES.md` | Source catalog and live-connector map |
| `assets/brand/` | ReflowCare logo set and tokens |
| `docs/BRAND_GUIDE.md` | Brand guide |

Large NHS/WHO raw dumps live under `datasets/enrichment/raw/` locally and are **gitignored**. Rebuild them from `DATA_SOURCES.md`.

## Data governance

- **L1** figures are synthetic (10Alytics Track 1). Always disclose in UI/exports.
- **L2** unit costs and 2025–2026 context are cited public sources (NHS England RTT, King’s Fund, NPA, OECD, WHO GHO). Never blend L1 and L2 into one unlabeled number.

## Run locally

```bash
# API
cd backend && . .venv/bin/activate && uvicorn main:app --reload --port 8000

# Web (proxies /api → :8000)
cd web && npm run dev
```

Open http://localhost:3000 — public Rescue landing (login-free). Command center at `/app` requires a session. `/login` is email and password, plus a one-click judge sandbox. Alias: `/command-center` → `/app`.

Screen map: `docs/SCREEN_MAP.md`.

## Sign-in

Accounts live in the same Neon Postgres database as the ticket ledger (`DATABASE_URL`). There is no separate auth provider. Passwords are scrypt hashes. The session is an HMAC token in the httpOnly cookie `reflow_session` (7 days, SameSite=Lax).

On startup the API runs `CREATE TABLE IF NOT EXISTS users (...)`. Restart the API after deploy; existing ticket and audit rows are left in place. No manual migration command.

Without `DATABASE_URL`, accounts stay in memory: the three demo users are reseeded on every start, and signups disappear when the process restarts.

| Email | Role |
|---|---|
| `ward.ops@reflowcare.demo` | Ward Operations Lead |
| `pharmacy@reflowcare.demo` | Regional Chief Pharmacist |
| `cfo@reflowcare.demo` | Health Authority CFO |

The demo password is `reflow-demo` unless `REFLOWCARE_DEMO_PASSWORD` is set. Judges can also use the one-click sandbox on `/login` (`POST /api/auth/demo`). Set `REFLOWCARE_DEMO_LOGIN=false` to turn that off.

### Production env

Set these on the API host (Fly `fly secrets set`, or Render). Do not commit the values.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon pooled connection string. Accounts, tickets, and audit. |
| `AUTH_SECRET` | Long random string. Signs the session cookie. Required in production. |
| `REFLOWCARE_COOKIE_SECURE` | `true` on HTTPS so the cookie is Secure. |
| `REFLOWCARE_DEMO_LOGIN` | `true` keeps the judge one-click. `false` requires a password. |
| `REFLOWCARE_DEMO_PASSWORD` | Optional override for the three seeded emails. |

The Next.js app does not need `AUTH_SECRET`. It only checks that the cookie exists, then `GET /api/auth/me` validates it. Keep `REFLOWCARE_API_URL` pointed at the API so `/api/*` rewrites stay on the same site origin and the cookie is first-party.

Production today proxies `https://reflowcare.vercel.app/api/*` to `https://reflowcare-api.fly.dev`. The browser never calls Fly directly, so the session cookie stays first-party (`SameSite=Lax`, `Secure` on HTTPS). Do not switch the cookie to `SameSite=None`, and do not set a public `NEXT_PUBLIC_API_URL`.

A red "Not Found" on Create account or Sign in means the Fly process is an older build: `/api/health` works, and `/openapi.json` has no `/api/auth/*` paths. From this repo, with the Fly CLI logged in:

```bash
fly deploy
fly secrets set AUTH_SECRET="$(openssl rand -hex 32)" REFLOWCARE_COOKIE_SECURE=true
fly secrets set DATABASE_URL="postgresql://…"
```

Use the Neon pooled connection string for `DATABASE_URL`. Omit that line if it is already set. Do not commit either value. After the deploy finishes, this should list the auth paths:

```bash
curl -s https://reflowcare-api.fly.dev/openapi.json
```

Then create the account again at `https://reflowcare.vercel.app/login`. On Vercel, `REFLOWCARE_API_URL` must stay `https://reflowcare-api.fly.dev` (no trailing slash). It is already set; the rewrite is what returned the Fly 404.

## Status

Working prototype: Next.js public Rescue + `/app/*` command center, FastAPI CSV ML (ridge forecasts), eco/supply APIs, dual-mode n8n workflows (exported JSON), Facility Sandbox + Facility Tracker (poll-based), Neon dual-mode ticket/audit ledger (`DATABASE_URL`), landing explorer/supply previews.

## License / submission

Hackathon prototype. Portal locks **22:00 WAT, 29 November 2026**.
