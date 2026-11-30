# ReflowCare — Screen Map

> Source of truth for routes and chrome.  
> Spec: `PRD.md` · Design / IA: `DESIGN.md`

**Stack:** Next.js (App Router) + Tailwind + Lucide → Vercel · FastAPI (proxied `/api`)

---

## Information architecture

```
Public (no login)                 Sign-in                         Command center (session required)
─────────────────                 ────────                        ─────────────────────────────────
/                                 /login                          /app              Today (approvals)
/impact/[runId]                     ├─ hospital network picker    /app/radar        Strain / burnout
/command-center → /app              └─ optional email/password    /app/moves        Patient rebalance
                                                                  /app/rescue       Supply swap + PO
                                                                  /app/receipts     Savings documents
                                                                  /app/activity     n8n / local robots
                                                                  /app/receipt/[id] Single receipt
```

Public `/` stays login-free (15-second country rescue).  
`/login` is **hospital-network entry** from Track 1 systems (`GET /api/systems`) — not a forced role sandbox.  
`/app/*` is gated by the `reflow_session` cookie (`web/src/middleware.ts`).

### Legacy redirects (old tab names → current)

| Old path | Redirects to |
|---|---|
| `/command-center` | `/app` |
| `/app/tracker` | `/app` |
| `/app/overview` | `/app/radar` |
| `/app/simulate` | `/app/moves` |
| `/app/supply` | `/app/rescue` |
| `/app/eco` | `/app/receipts` |
| `/app/autopilot` | `/app/activity` |
| `/app/audit` | `/app/activity` |
| `/app/country/:iso3` | `/app/radar?iso3=:iso3` |

---

## Shared chrome

| Element | Where | Notes |
|---|---|---|
| Logo | Public nav + app top bar + footer | `/brand/reflowcare-logo-full.svg` (and dark variant) |
| Choose Hospital / Open Command Center | Public landing nav | Links to `/login` |
| Session menu | App top bar | Facility / network name, `system_code`, unit costs, sign out |
| Assumptions drawer | App (global) | £562/bed-day, kit, kWh, liters, waste |
| L1/L2 footer | Every page | Dual synthetic + cited disclosure |
| Partner logo bar | Public `/` only | NHS RTT, King’s Fund, NPA, OECD, WHO, 10Alytics |

No role switcher in the shell. Approvals use the ticket’s required role on the ledger; hospital sessions are not role-gated in the UI.

---

## Screen inventory

### A. Public

| Route | Purpose | Primary pieces |
|---|---|---|
| `/` | Traffic-cop landing + 15s rescue | `LandingNav`, `LandingHero` (country + Run 15-Second Rescue), `PartnerBar`, `PhilosophySection`, `ImpactMetrics`, `InterceptorDemo`, `PilotCTA`, `LandingFooter` |
| `/impact/[runId]` | Shareable savings receipt | `ReceiptDocument` |
| `/login` | Hospital network entry (+ optional email) | Country select → system select → Enter command center |
| `/command-center` | Alias | Redirect → `/app` |

LMS voting stays on `10alytics.io` — not in-product.

### B. Command center (`AppShell` nav)

| Route | Tab label | Purpose | Main APIs |
|---|---|---|---|
| `/app` | Today | Approvals inbox — one-click approve / decline | `GET /api/tickets`, `POST /api/webhooks/n8n` |
| `/app/radar` | Radar | Strain, burnout forecast, wait cliff, site filter | `GET /api/overview`, `GET /api/country/{iso3}` |
| `/app/moves` | Moves | Patient load rebalance (from → to → why → savings) | `POST /api/simulate`, `POST /api/n8n/paired-swap` |
| `/app/rescue` | Rescue | Expiry swap, PO block, FHIR-shaped preview | `GET /api/supply/{iso3}`, `POST /api/supply/approve-swap`, `POST /api/purchase-orders/test` |
| `/app/receipts` | Receipts | List + open savings documents | `GET /api/receipt/{id}`, eco / CFO receipt routes |
| `/app/activity` | Activity | Dispatch / resend robot timeline | `POST /api/automations/run`, `GET /api/audit`, n8n routes |
| `/app/receipt/[id]` | (detail) | Single receipt view / print | `GET /api/receipt/{id}` |

Site filter: session `system_code` + `useSite()` (iso3 / hospital). Radar can refine the selected network.

### C. Supporting (not full pages)

- `AssumptionsDrawer` · `SessionMenu` · `DataFooter` · `AuthGate` · loading / empty / error blocks  
- Dual-mode ledger: Neon when `DATABASE_URL` is set, else in-memory (`GET /api/ledger/status`)

**Out of scope v1:** chat-with-CSV, OAuth providers, native mobile, Track 2/3, Supabase Realtime (tracker polls).

---

## Ticket UI stages (Today / Activity)

| UI stage | Backend mapping |
|---|---|
| Triggered | Watchdog / newly raised (`pending_approval`) |
| Awaiting Approval | `status=pending_approval` |
| Approved & In Transit | `status=approved` + `fulfillment=in_transit` |
| Completed | `status=completed` or `fulfillment=completed` |
| Rejected | `status=rejected` |

Live updates: poll `GET /api/tickets` while Today is open. External Gmail one-click approve hits `POST /api/webhooks/n8n` (or signed GET approve) and appears on the next poll.

---

## Auth & hospital entry

| Step | Detail |
|---|---|
| List networks | `GET /api/systems` or `GET /api/systems?iso3=GBR` |
| Enter | `POST /api/auth/demo` with `{ "system_code": "GBR-R02" }` → httpOnly `reflow_session` |
| Session fields | email, name, facility_name, iso3, bed_count, system_code, demo |
| Optional email | `POST /api/auth/login` / `signup` |
| Who am I | `GET /api/auth/me` |
| Sign out | `POST /api/auth/logout` |

Dashboard opens filtered to that hospital network when `system_code` is present.

---

## Route ↔ API (quick)

| Screen | API |
|---|---|
| `/` rescue | `POST /api/rescue` |
| Login hospital list | `GET /api/countries`, `GET /api/systems` |
| Today | `GET /api/tickets` · `POST /api/webhooks/n8n` |
| Radar | `GET /api/overview` · `GET /api/country/{iso3}` |
| Moves | `POST /api/simulate` · `POST /api/n8n/paired-swap` |
| Rescue / PO | `GET /api/supply/{iso3}` · `POST /api/supply/approve-swap` · `POST /api/purchase-orders/test` |
| Activity | `POST /api/automations/run` · `GET /api/audit` · n8n×4 |
| Enrichment | `GET/POST /api/enrichment/*` |
| Assumptions | `GET /api/assumptions` |
