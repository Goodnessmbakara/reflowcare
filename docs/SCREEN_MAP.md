# ReflowCare — Screen Map

> Source of truth for routes, chrome, and build order.  
> Spec: `PRD.md` · Architecture: `AGENT_HANDOFF.md` · Landing: WF2 · Assets: `assets/landing/wf2/`

**Stack:** Next.js (App Router) + Tailwind + Recharts + Lucide → Vercel · FastAPI (proxied `/api`)

---

## Information architecture

```
Public (no login)                 Command center (demo roles + facility sandbox)
─────────────────                 ───────────────────────────────────────────────
/                                 /app → overview (anonymous) or /app/tracker (sandbox)
/impact/[runId]                   /app/tracker   ← My Facility Tracker (default when signed in)
/login  (Facility Sandbox demo)   /app/overview
/command-center → /app            /app/country/[iso3]
                                  /app/simulate
                                  /app/supply
                                  /app/eco
                                  /app/autopilot
                                  /app/audit
                                  /app/receipt/[id]
```

Public `/` stays **login-free** (FR-6). `/login` is a **demo Facility Sandbox** (localStorage only) — not OAuth.

---

## Shared chrome

| Element | Where | Notes |
|---|---|---|
| Logo | Public + app top bar | `assets/brand/reflowcare-logo-full.svg` / mark |
| Facility Sign In CTA | Public landing navbar | Links to `/login` |
| Facility Badge | App top bar (when sandbox session) | Name · ISO3 · beds from localStorage |
| Role switcher | App only | Ward Operations Lead · Regional Chief Pharmacist · Health Authority CFO (FR-7; 3 API roles) |
| Assumptions drawer | App (global) | £562/bed-day, kit, kWh, liters, waste (FR-4) |
| Enrichment chip | App top bar | Soft-fail live status |
| L1/L2 footer | Every page | Dual disclosure (NFR-1) |
| Source badges | Charts / KPIs | Never blend unlabeled |

---

## Screen inventory (P0)

### A. Public Rescue

| Route | Purpose | Primary components | Assets |
|---|---|---|---|
| `/` | 15s Rescue landing (WF2) + explorer/supply previews | CountrySelect, RunRescueButton, ResultStage, GradeTiles, Share CTA, ExplorerPreview, SupplyPoolsPreview | `wf2/generated/*`, `wf2/ui/*` |
| `/impact/[runId]` | Shareable Impact Card | ImpactCertificate, share/print | `impact-card.png` |
| `/login` | Facility Sandbox (1-click roles + register facility) | RoleSandbox, RegisterFacilityForm | — |
| `/command-center` | Alias redirect → `/app` | — | — |

Voting is on the official LMS only (`10alytics.io/hackathon/vote`) — not in-product.

Landing **previews** (below the 15s hero, before footer depth):
- Compact **32-country recovery explorer** teaser (spend vs wait + UK cliff + GBR RTT chip) → CTA `/app/overview`
- **4 clinical supply pools** risk preview → CTA `/app/supply`  
Full FR-1 traps / filters stay on `/app/overview`. Full FR-3 matchmaker stays on `/app/supply`.

### B. Command center

| Route | Purpose | Primary components | Role gate |
|---|---|---|---|
| `/app` | Redirect → tracker if sandbox session, else overview | FacilitySession check | — |
| `/app/tracker` | My Facility Tracker — live ticket board | TicketBoard, StatusPills, poll `GET /api/tickets` + audit | Per action |
| `/app/overview` | Global frontier + 5 traps (FR-1) | Filters, FrontierChart, ShockTracker, TrapsPanel | — |
| `/app/country/[iso3]` | Country deep dive | RegionList, TrendCharts, UkRttStrip | — |
| `/app/simulate` | Capacity / bed-day sim (FR-2) | Sliders, LiveOutputs, CommitRebalance | Ward Ops |
| `/app/supply` | Expiry + swap (FR-3) | PoolCards, Matchmaker, FhirPreview, ApproveSwap | Pharmacist |
| `/app/eco` | Eco ledger (FR-4) | GreenCareScore, ResourceMeters | — |
| `/app/autopilot` | 4 n8n workflows (FR-5) | WorkflowCards, ActivityLedger | Per action |
| `/app/audit` | IAM ledger | AuditTable | — |
| `/app/receipt/[id]` | CFO / SDG 12 cert | ReceiptView, Download | CFO |

### C. Supporting (not full pages)

- AssumptionsDrawer · EnrichmentStatus · RoleDeniedModal · FacilityBadge · Loading/Empty/OfflineSnapshot

**Out of scope v1:** chat-with-CSV, **OAuth / password login**, native mobile, Track 2/3, multi-tenant facility DB, Supabase Realtime (deferred — tracker uses polling).

**Ledger persistence:** FastAPI dual-mode store — **Neon Postgres** when `DATABASE_URL` is set (Vercel Marketplace `reflowcare-db`), else in-memory. Status: `GET /api/ledger/status`. Tracker still polls.

**Allowed demo auth:** Facility Sandbox at `/login` (localStorage facility badge + role; no passwords).

---

## Ticket UI stages (Facility Tracker)

| UI pill | Backend mapping |
|---|---|
| Triggered | Watchdog / newly raised alert tickets (`workflow_id=watchdog`, `pending_approval`) |
| Awaiting Approval | `status=pending_approval` (non-watchdog) |
| Approved & In Transit | `status=approved` + `fulfillment=in_transit` |
| Completed | `status=completed` or `fulfillment=completed` |
| Refused - RBAC | Audit rows with `allowed=false` (role mismatch); not the same as ticket `rejected` |

Live updates: poll `GET /api/tickets` (+ audit) while Tracker is open. External n8n/WhatsApp approve hits `POST /api/webhooks/n8n` and appears on next poll.

---

## Route ↔ API

| Screen | API |
|---|---|
| `/` rescue | `POST /api/rescue` `{ iso3 }` |
| Explorer preview | `GET /api/overview` (subset) |
| Supply preview | `GET /api/supply/{iso3}` |
| Overview | `GET /api/overview` |
| Country | `GET /api/country/{iso3}` |
| Simulate | `POST /api/simulate` |
| Supply / PO | `POST /api/purchase-orders/test` · `POST /api/supply/approve-swap` |
| Tracker | `GET /api/tickets` · `GET /api/audit` · `POST /api/webhooks/n8n` · `POST /api/tickets/{id}/complete` |
| Autopilot | `POST /api/automations/run` · `POST /api/webhooks/n8n` |
| Enrichment | `GET/POST /api/enrichment/*` |
| Audit | `GET /api/audit` |

---

## Build phases

1. Scaffold (Next.js + tokens + FastAPI stubs + AppShell + RoleProvider)
2. Public Rescue (`/` · `/impact`)
3. Overview + traps
4. Simulate
5. Supply + PO
6. Eco + assumptions drawer
7. Autopilot + audit + receipt (n8n dual-mode)
8. Polish (UK RTT strip, enrichment soft-fail)
9. Facility Sandbox (`/login`) + Facility Tracker + landing explorer/supply previews
