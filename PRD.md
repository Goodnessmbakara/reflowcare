# Product Requirements Document — ReflowCare

> **Track 1: Health · 10Alytics Global Hackathon 2026 · UN SDG 12**  
> **Live app:** `https://reflowcare.vercel.app` · **API:** `https://reflowcare-api.fly.dev`  
> **Portal locks:** 22:00 WAT, 29 November 2026  
> **Design source of truth:** `DESIGN.md`

---

## 1. What ReflowCare is (plain English)

ReflowCare is a smart **traffic-cop** website and robot helper that stops hospitals from running out of beds or throwing good medicine in the trash.

Right now, one hospital can have a giant waiting line of sick people and exhausted nurses, while another hospital down the road has empty beds and boxes of medicine sitting on a shelf going bad. Our website spots when nurses are getting too tired **six months** before a hospital crashes and safely moves waiting patients to nearby sister hospitals that have open space. At the exact same time, it finds extra medicines and surgical kits before they expire, sends them to the busy hospitals that need them, and stops hospitals from buying brand-new boxes when a neighbor already has extras.

Every time it frees up a bed or rescues medicine from being burned as trash, it counts the exact **money, electricity, water, and dirty smoke** saved. Instead of just showing charts on a screen, our **n8n messenger robots** send a real alert to the right hospital boss on **Email** so they can approve the move in **one click** and get an **official savings receipt**. Plus, anyone visiting the website can pick a country and press one button to see what their hospitals could save in **15 seconds** without logging in.

---

## 2. Product purpose (one loop)

| Job | What the product does |
|---|---|
| **Spot** | Forecast nurse burnout and wait cliffs ~6 months / 2 quarters ahead from Track 1 CSVs |
| **Move** | Shift elective backlog from overloaded sister sites to ones with open beds |
| **Rescue** | Find near-expiry kits/meds, swap to busy sites, block duplicate purchase orders |
| **Prove** | Count £ / beds / kWh / liters / CO₂e and issue a signed savings receipt |

Commercial test every feature must pass: unlocks value, cuts a named loss, and saves staff hours.

---

## 3. Data rules (non-negotiable)

| Layer | What | Where |
|---|---|---|
| **L1** | Official **synthetic** Track 1 panel (2018–2024): 32 countries, 212 systems, 5 CSVs | `datasets/health/` |
| **L2** | Cited 2025–2026 benchmarks and unit costs (NHS RTT, King’s Fund, NPA, OECD, WHO GHO) | `datasets/enrichment/` |

- Read L1 CSVs with `encoding="utf-8-sig"` (UTF-8 BOM).
- Never blend an L1 regional figure with an L2 benchmark into one unlabeled number.
- Dual-layer disclosure on public pages, receipts, and slides (see footer copy in `DESIGN.md` / `LandingFooter`).

---

## 4. Who uses it

| Person | How they enter | What they do |
|---|---|---|
| **Public visitor** | `/` — no login | Pick a country → **Run 15-Second Rescue** → read / share receipt |
| **Hospital operator** | `/login` — pick country + **hospital network** from the 212 systems | Open that site’s command center (Today, Radar, Moves, Rescue, Receipts, Activity) |
| **Email account** (optional) | `/login` secondary path | Returning operator with password |

Hospital entry is **not** a forced Ward Ops / Pharmacist / CFO sandbox. Approvals still carry the action’s required role on the audit ledger for n8n tickets.

---

## 5. Screens that ship

Follow `DESIGN.md` SCREEN_MAP. Do not invent a second IA.

### Public (`/`)

1. Hero + country select + **Run 15-Second Rescue** → receipt  
2. Partner / public-data logo bar  
3. Philosophy (“connected loop”)  
4. Impact metrics (£ / bed-day / kWh·L)  
5. Interceptor demo (“Try to Waste £75,000”)  
6. Pilot CTA → hospital login / command center  
7. Footer with L1 + L2 disclosure  

### Sign-in (`/login`)

- Primary: country → hospital network → **Enter command center**  
- Secondary: email + password  

### Command center (`/app`, alias `/command-center`)

| Tab | Purpose |
|---|---|
| **Today** | Approvals inbox — one-click approve / decline |
| **Radar** | Strain, burnout forecast, wait cliff by site |
| **Moves** | Patient load rebalance (from → to → why → savings) |
| **Rescue** | Expiry swap + PO block + FHIR-shaped preview |
| **Receipts** | Official savings documents |
| **Activity** | n8n / local robot timeline |

---

## 6. Functional requirements (must ship)

### FR-1 — Spot strain early
Use L1 facts + workforce (causal Q4 fill — Trap 1) to flag burnout / ED risk ~2 quarters ahead and surface regional wait gaps (e.g. UK cliff and intra-UK spread).

### FR-2 — Move patients
Same-country sister-site rebalance with editable sliders (backlog %, LOS target, vacancy relief). Outputs: weeks cut, beds freed, £ unlocked (default **£562 / bed-day**, editable).

### FR-3 — Rescue supply & block POs
Four clinical supply pools; &lt;60-day expiry risk; donor → receiver match; PO guardrail when a neighbour can fill the order; FHIR-shaped supply preview (shape only — no live FHIR server in dataset).

### FR-4 — Count utilities (SDG 12)
Every freed bed-day / rescued kit converts to money, electricity, water, waste, CO₂e via `assumptions.json` (CFO drawer editable). Show the four totals together on receipts.

### FR-5 — n8n robots + local fallback
Four exported workflows in `n8n/`:
1. Burnout watchdog  
2. Paired load + supply swap  
3. PO blocker  
4. CFO / SDG 12 receipt  

Signed webhooks + append-only audit. If n8n is asleep, the same ticket / receipt / audit completes locally. **Primary human channel for the pitch: Email** (Slack optional).

### FR-6 — 15-second public rescue
Zero login. All 32 countries. Shareable impact / receipt page (`/impact/[runId]`). Method honesty: modelled estimate, not a bill; L1/L2 note on the receipt.

### FR-7 — Hospital-network entry
`/login` lists systems from `GET /api/systems`. Session stores `system_code` and filters the dashboard to that network.

### FR-8 — Live approvals queue
Today + Activity show ticket lifecycle: triggered → awaiting → approved / rejected → completed (plus ledger hashes).

### FR-9 — L2 enrichment, fail soft
Load `assumptions.json`; UK RTT strip for GBR; `GET/POST /api/enrichment/*` fails soft to frozen snapshots.

---

## 7. Design & stack

- **Design:** `DESIGN.md` (Roboto + Roboto Mono, teal / eco-teal / health-red tokens, 1440px landing stage).  
- **Stack:** Next.js + Tailwind · FastAPI · dual-mode Neon/in-memory ledger · Lenis/GSAP optional on landing · Framer Motion sparingly in `/app`.  
- **Brand:** Existing logo assets only — do not redraw.

---

## 8. Submission checklist (portal)

- [ ] Live web app (`/` + `/login` + `/app`)  
- [ ] Public GitHub (source, README, notebook, 4× n8n JSON, dataset/source notes)  
- [ ] Dual-layer L1/L2 footer on app + slides  
- [ ] Pitch PDF ≤ 12 slides — **team name + every full name on slide 1**  
- [ ] Demo video ≤ 10 MB — faces, live app, **n8n/email alert visible**  
- [ ] Team group photo  
- [ ] Participant badge posts (LinkedIn/X + official hashtags)  
- [ ] LMS fields complete before **22:00 WAT, 29 Nov 2026**  

---

## 9. Pitch lines (keep short)

- Versus heavy EHR / Foundry builds: CSV + FHIR-shaped payloads + n8n, deployable in days — intercepts wasteful POs and books SDG 12 savings the same day.  
- Versus reactive surplus boards: flags expiry **60+ days** out from workforce and demand shifts, and blocks the vendor order before cash leaves.  
- Versus annual ESG spreadsheets: every rescued kit and avoided bed-day is cash, electricity, water, and smoke on one receipt.
