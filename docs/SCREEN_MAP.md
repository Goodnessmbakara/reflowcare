# ReflowCare — Screen Map

> Source of truth for routes, chrome, and build order.  
> Spec: `PRD.md` · Architecture: `AGENT_HANDOFF.md` · Landing: WF2 · Assets: `assets/landing/wf2/`

**Stack:** Next.js (App Router) + Tailwind + Recharts + Lucide → Vercel · FastAPI (proxied `/api`)

---

## Information architecture

```
Public (no login)          Command center (demo roles)
─────────────────          ───────────────────────────
/                          /app → /app/overview
/impact/[runId]            /app/country/[iso3]
                           /app/simulate
                           /app/supply
                           /app/eco
                           /app/autopilot
                           /app/audit
                           /app/receipt/[id]
```

---

## Shared chrome

| Element | Where | Notes |
|---|---|---|
| Logo | Public + app top bar | `assets/brand/reflowcare-logo-full.svg` / mark |
| Role switcher | App only | Ward Ops · Pharmacist · CFO (FR-7) |
| Assumptions drawer | App (global) | £562/bed-day, kit, kWh, liters, waste (FR-4) |
| Enrichment chip | App top bar | Soft-fail live status |
| L1/L2 footer | Every page | Dual disclosure (NFR-1) |
| Source badges | Charts / KPIs | Never blend unlabeled |

---

## Screen inventory (P0)

### A. Public Rescue

| Route | Purpose | Primary components | Assets |
|---|---|---|---|
| `/` | 15s Rescue landing (WF2) | CountrySelect, RunRescueButton, ResultStage, GradeTiles, Share CTA | `wf2/generated/*`, `wf2/ui/*` |
| `/impact/[runId]` | Shareable Impact Card | ImpactCertificate, share/print | `impact-card.png` |

Voting is on the official LMS only (`10alytics.io/hackathon/vote`) — not in-product.

### B. Command center

| Route | Purpose | Primary components | Role gate |
|---|---|---|---|
| `/app` | Redirect → overview | — | — |
| `/app/overview` | Global frontier + 5 traps (FR-1) | Filters, FrontierChart, ShockTracker, TrapsPanel | — |
| `/app/country/[iso3]` | Country deep dive | RegionList, TrendCharts, UkRttStrip | — |
| `/app/simulate` | Capacity / bed-day sim (FR-2) | Sliders, LiveOutputs, CommitRebalance | Ward Ops |
| `/app/supply` | Expiry + swap (FR-3) | PoolCards, Matchmaker, FhirPreview, ApproveSwap | Pharmacist |
| `/app/eco` | Eco ledger (FR-4) | GreenCareScore, ResourceMeters | — |
| `/app/autopilot` | 4 n8n workflows (FR-5) | WorkflowCards, ActivityLedger | Per action |
| `/app/audit` | IAM ledger | AuditTable | — |
| `/app/receipt/[id]` | CFO / SDG 12 cert | ReceiptView, Download | CFO |

### C. Supporting (not full pages)

- AssumptionsDrawer · EnrichmentStatus · RoleDeniedModal · Loading/Empty/OfflineSnapshot

**Out of scope v1:** chat-with-CSV, OAuth login, native mobile, Track 2/3.

---

## Route ↔ API

| Screen | API |
|---|---|
| `/` rescue | `POST /api/rescue` `{ iso3 }` |
| Overview | `GET /api/overview` |
| Country | `GET /api/country/{iso3}` |
| Simulate | `POST /api/simulate` |
| Supply / PO | `POST /api/purchase-orders/test` |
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
