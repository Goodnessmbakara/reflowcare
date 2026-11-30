# ReflowCare

**Track 1 — Health | 10Alytics Global Hackathon 2026 | UN SDG 12**

Smart traffic-cop for hospital capacity and medical supply. Spots nurse burnout early, moves waiting patients to sister hospitals with open beds, rescues near-expiry kits, blocks wasteful purchase orders, and counts money, electricity, water, and smoke saved — with n8n email alerts for one-click approval and a public 15-second country rescue (no login).

## Repository layout

| Path | Contents |
|---|---|
| `PRODUCT_BRIEF.md` | Plain-English product brief |
| `PRD.md` | Product requirements (traffic-cop story + FR-1–FR-9) |
| `DESIGN.md` | Design system and landing / app screen map |
| `docs/SCREEN_MAP.md` | Routes, redirects, APIs, hospital login |
| `datasets/health/` | Official Track 1 synthetic CSVs (L1) |
| `datasets/enrichment/` | Cited 2025–2026 snapshots + `assumptions.json` (L2) |
| `datasets/enrichment/DATA_SOURCES.md` | Source catalog and live-connector map |
| `n8n/` | Four exported workflow JSON files |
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

Open http://localhost:3000

| Route | Access |
|---|---|
| `/` | Public landing + 15-second rescue (no login) |
| `/login` | Pick a hospital network from the dataset, or email sign-in |
| `/app` | Command center — **Today** (requires session cookie) |
| `/app/radar` | Strain / burnout radar |
| `/app/moves` | Patient rebalance |
| `/app/rescue` | Supply swap + PO block |
| `/app/receipts` | Savings documents |
| `/app/activity` | n8n / local robot timeline |
| `/command-center` | Alias → `/app` |

Full route map (including legacy redirects): `docs/SCREEN_MAP.md`. Visual IA: `DESIGN.md`.

## Sign-in

**Primary path:** `/login` → country → Track 1 hospital network (`GET /api/systems`) → **Enter command center**. Session stores `system_code` and filters the dashboard to that network. No forced Ward Ops / Pharmacist / CFO sandbox.

**Optional email path:** accounts live in the same Neon Postgres database as the ticket ledger (`DATABASE_URL`). Passwords are scrypt hashes. The session is an HMAC token in the httpOnly cookie `reflow_session` (7 days, SameSite=Lax).

On startup the API runs `CREATE TABLE IF NOT EXISTS users (...)`. Without `DATABASE_URL`, accounts stay in memory and disappear on restart.

Seeded demo emails (optional password path; default password `reflow-demo` unless `REFLOWCARE_DEMO_PASSWORD` is set):

| Email | Role |
|---|---|
| `ward.ops@reflowcare.demo` | Ward Operations Lead |
| `pharmacy@reflowcare.demo` | Regional Chief Pharmacist |
| `cfo@reflowcare.demo` | Health Authority CFO |

Hospital-network entry uses `POST /api/auth/demo` with `system_code`. Set `REFLOWCARE_DEMO_LOGIN=false` to disable demo entry.

### Production env

Set these on the API host (Fly `fly secrets set`, or Render). Do not commit the values.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon pooled connection string. Accounts, tickets, and audit. |
| `AUTH_SECRET` | Long random string. Signs the session cookie. Required in production. |
| `REFLOWCARE_COOKIE_SECURE` | `true` on HTTPS so the cookie is Secure. |
| `REFLOWCARE_DEMO_LOGIN` | `true` keeps hospital/demo entry. `false` requires a password. |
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

Working prototype: public traffic-cop landing + 15s rescue, hospital-network login, `/app` tabs (Today · Radar · Moves · Rescue · Receipts · Activity), FastAPI L1/L2 engine, dual-mode n8n + local fallback, Neon/in-memory ticket ledger.

## License / submission

Hackathon prototype. Portal locks **22:00 WAT, 29 November 2026**.
