# Agent Technical Handoff — ReflowCare (Track 1: Health)

> **Purpose:** Complete context transfer for any engineering/ML/frontend AI agent taking over build execution in `/Users/abba/Desktop/reflowcare`.
> **Status:** Research, EDA, judge profiling, problem alignment, Product Brief ([PRODUCT_BRIEF.md](file:///Users/abba/Desktop/reflowcare/PRODUCT_BRIEF.md)), and PRD ([PRD.md](file:///Users/abba/Desktop/reflowcare/PRD.md)) are complete and **reconciled to the team playbook** (`/Users/abba/Downloads/10Alytics 2026 Hackathon — Team Onboarding & Winning Strategy Playbook.pdf`). Next phase = **Build & Verify the Working Prototype**.
> **Deadline:** Stage 1 upload portal locks at **10:00 PM WAT, Sunday 29 November 2026**. Zero late submissions. Live finale is **Sunday 6 December 2026**, Top 10–12 teams, **10-minute pitch (9:00–10:00 PM WAT)** plus live Q&A.

---

## 1. Locked Strategic Direction

The user selected a **unified Track 1 (Health — UN SDG 12) product** that merges:
1. **H1 (`Core Objectives` + 5 CSVs):** Multi-country capacity strain, COVID-19 shock & recovery (`2018–2024`), spending-vs-outcome efficiency, `vacancy_rate_pct → burnout_index` spiral, international talent (`international_recruit_pct`), and intra-country regional wait/LOS optimization.
2. **H2 (`Problem Statement`):** Predictive medical supply expiry radar & automated inter-hospital stock swaps triggered by H1 capacity/workforce forecasts.
3. **Environmental Footprint (`SDG 12`):** Transparent resource ledger converting excess bed-days, avoidable 30-day readmissions, and expiring medical supplies into **Electricity (`kWh/MWh`), Water (`Liters`), Clinical Waste (`kg/tonnes`), and Carbon (`kg CO₂e`)**.
4. **AI Automations (4 live n8n workflows, not a chart-only tab):**
   1. **Burnout / ER Crash Watchdog** — alert 2 quarters (~6 months) ahead.
   2. **Paired patient-load + supply-swap dispatch.**
   3. **Wasteful purchase-order blocker** (test case: “Order 500 Surgical Kits”).
   4. **CFO & SDG 12 impact receipt / certificate.**
   Primary path fires **signed n8n webhooks** to **WhatsApp, Slack, and Email** (Telegram optional), writes an immutable audit row, and pushes the approval callback into a live on-screen Activity Ledger. A **dual-mode local Python fallback** must keep the browser demo fully working if n8n or a webhook is asleep. No paid LLM key is required for the core path. Export the workflows as **n8n JSON in the public GitHub repo**. The demo video must show the web app, n8n, and a real phone/Slack alert in one split screen.

**Product Name (locked):** **`ReflowCare`**. Keep branding in a single UI constant.

---

## 2. Exact Workspace File Map

- `/Users/abba/Desktop/reflowcare/PRODUCT_BRIEF.md` — Simple-English brief for the 3-person pod.
- `/Users/abba/Desktop/reflowcare/PRD.md` — Complete functional & non-functional requirements (`FR-1` to `FR-6`).
- `/Users/abba/Desktop/reflowcare/hackathon_2026_research.md` — 2026 rules, rubric weights, submission mechanics, prior winners.
- `/Users/abba/Desktop/reflowcare/hackathon_2026_ideation_playbook.md` — Cross-track research, judge dossiers, and market validation.
- `/Users/abba/Desktop/reflowcare/datasets/health/` *(L1 — official synthetic CSVs)*:
  - `country.csv` (`32` countries + header)
  - `date.csv` (`28` quarters + header, `2018 Q1–2024 Q4`)
  - `health_system.csv` (`212` regional health systems + header)
  - `fact_health_performance.csv` (`5,936` performance rows + header)
  - `workforce.csv` (`1,484` annual/system workforce rows + header)
  - `DATA_DICTIONARY.md` — Official governance rules & definitions
  - `CHALLENGE_BRIEF.docx` — Official guidance & expected findings
- `/Users/abba/Desktop/reflowcare/datasets/enrichment/` *(L2 — cited 2025–2026 + realtime connectors)*:
  - `DATA_SOURCES.md` — full source catalog, join keys, live connector map
  - `assumptions.json` — editable £/eco defaults with citations (King’s Fund £562, NPA £480m / 3,400 t, NHS RTT Sep 2026 snapshot)
- **Workspace cleanup (28 Nov 2026):** Track 2 (`datasets/finance/`) and Track 3 (`datasets/education/`) were **deleted**. This repo is Track 1 Health only.

---

## 3. Exact Health Dataset Schema & Verified Empirical Constants

> **CRITICAL PYTHON INGESTION WARNING:** All 5 Health CSVs start with a **UTF-8 BOM (`\ufeff`)**. Always open with `encoding="utf-8-sig"` in Python (if you forget `utf-8-sig`, the first column key will be `\ufeffcountry_id`!).
> **PYTHON ENVIRONMENT WARNING:** System `python3` does **not** have `pandas` installed globally. Use **Python stdlib (`csv`, `json`, `math`, `statistics`)** OR create a local virtual environment (`python3 -m venv .venv`) before installing `fastapi`, `uvicorn`, `scikit-learn`, `scipy`, `pandas`, etc.

### 3.1 Exact Table Columns & Join Keys (`datasets/health/`)
1. **`country.csv`** (`country_id` PK):
   `country_id, iso3, country_name, who_region, income_group, is_oecd_member, is_eu_member, healthcare_model, population_millions`
2. **`date.csv`** (`date_id` PK):
   `date_id, quarter_start_date, quarter_end_date, year, quarter, year_quarter, uk_fiscal_year, pandemic_phase, is_acute_pandemic`
3. **`health_system.csv`** (`system_id` PK, `country_id` FK):
   `system_id, country_id, system_code, system_name, area_type, population_thousands, hospitals_count`
4. **`fact_health_performance.csv`** (`perf_id` PK, FKs: `system_id`, `country_id`, `date_id`):
   `perf_id, system_id, country_id, date_id, beds_per_1000, icu_occupancy_pct, ed_4hr_pct, elective_wait_weeks, excess_mortality_per_100k, mortality_per_1000, readmission_30d_pct, avg_length_of_stay_days, cardiovascular_prevalence_pct, diabetes_prevalence_pct, cancer_incidence_per_100k, respiratory_illness_pct, health_spend_per_capita_usd`
5. **`workforce.csv`** (`workforce_id` PK, FKs: `system_id`, `country_id`, `date_id`):
   `workforce_id, system_id, country_id, date_id, survey_year, doctors_per_1000, nurses_per_1000, vacancy_rate_pct, burnout_index, international_recruit_pct`

### 3.2 Verified Empirical Numbers (Safe to Cite / Validate Tests Against)
*Zero missing/null values exist across the 5 tables.*
- **UK Divergence Cliff:** Only country worsening after 2021: elective wait `7.8w` (2019) → `13.8w` (2021) → **`15.5w` (2024)** (`+7.7w` vs 2019). Germany spiked `8.8w → 22.3w → 8.9w`; Sweden (`8.9 → 9.0w`), Norway (`7.8 → 7.9w`), Finland (`8.5 → 8.6w`), Denmark (`8.8 → 9.1w`) all recovered.
- **Vacancy → Burnout Spiral:** `vacancy_rate_pct` vs `burnout_index` correlation is **`r = +0.580`**. Global burnout peaked in **2022 (`72.3`)**, improved by `-8.8` pts in Other High Income (`72.2 → 63.4`) by 2024, yet remained stuck at **`69.9` in UK** (highest of 32 countries in 2024) with **`13.6%` vacancy** (vs EU `7.2%`, Other HI `6.8%`). UK 2018–2024 avg spend (`$4,781`, `$5,399` in 2024) trailed EU (`$5,537` avg, `$6,126` in 2024) by `$756/cap`; UK acute beds fell `2.47 → 2.32` (EU `3.92`).
- **Efficiency Frontier (2024):**
  - **New Zealand** spends **`$4,697/cap`** (64% less than **US** at **`$13,065/cap`**) yet outperforms US on elective wait (`6.7w` vs `7.4w`), ED 4-hr (`75.7%` vs `75.1%`), readmission (`12.4%` vs `13.1%`), and burnout (`65.3` vs `66.5`).
  - **Finland** (`$5,901/cap`) leads all 32 countries on ED 4-hr (`83.3%`) and lowest burnout (`57.8`).
  - **Inpatient Length of Stay:** **Japan (`16.2d`)** and **South Korea (`17.6d`)** vs **Netherlands (`4.9d`)** and **Norway (`5.2d`)**.
- **Intra-Country Regional Spread (2024):** UK `12.2w–19.3w` (58% spread), Canada `7.5w–12.5w`, India `11.0w–16.6w`.
- **International Talent (`international_recruit_pct`):** NZ `42.6%`, Switzerland `40.9%`, Norway `40.0%`, UK `30.3%`, Canada `25.3%`.
- **5 Mandatory Data Traps (dedicated “Data Integrity & Trap Audit” panel).** Traps 2–5 were already in the brief. **Trap 1 was missing and is binding.**
  1. **75% silent row-loss on `workforce.csv` (verified).** Performance is quarterly (`5,936` rows, 28 quarters). Workforce is an **annual Q4 survey only** (`date_id` **4, 8, 12, 16, 20, 24, 28** — 2018 Q4 through 2024 Q4, `1,484` rows). A standard inner join on `(system_id, date_id)` **keeps 1,484 and deletes 4,452 rows (75%)**, including **2020 Q2**. A careless average or backward fill **leaks 2024 into 2018**. Required fix: **causal, time-aware forward-fill from the last observed Q4 only** (no future leakage). Surface this bug in the UI. Do **not** inner-join workforce onto every quarter.
  2. **Spend does not buy shorter waits.** NZ (`$4,697`) and Finland (`$5,901`, ED 4-hr `83.3%`) beat the US (`$13,065`). UK waits went `7.8w` (2019) → `15.5w` (2024) while spend rose.
  3. **Delayed burnout time bomb.** `vacancy_rate_pct` vs `burnout_index` is **`r = +0.580`**. The ER crash shows up **about 2 quarters later** (ED 4-hr peak **`83.5%` in 2020 Q2**, crash **`64.64%` in 2022 Q3**, synced to 2022 burnout peak `72.3`). The product must warn ~6 months ahead.
  4. **National averages hide regional disasters (verified).** UK **2023 Q1**: **`11.9w` (GBR-R06) vs `19.4w` (GBR-R02)** inside one country and quarter. UK **2024** spread is **`12.2w–19.3w`**. Canada `7.5w–12.5w`, India `11.0w–16.6w`.
  5. **Null findings / myths rejected by the data** (show explicitly, do not hide):
     - `readmission_30d_pct` (`13.27% → 13.19% → 13.25%`, `r = -0.03` vs spend) and `avg_length_of_stay_days` (`7.32d → 7.35d → 7.32d`, `r = 0.00` vs spend).
     - Low-income recorded cancer fell `77.1 → 68.5/100k` vs high-income `664.9 → 688.5/100k` (surveillance under-recording + crude-rate bias; contrast age-adjusted `diabetes_prevalence_pct`).
     - Zero winter seasonality and zero urban/rural rate gradient in `area_type`.
     - Emergency care burns roughly **3×–4×** the supplies, energy, and money of planned care — use this only as a labeled scenario assumption, not as a column in the CSVs.

---

## 4. Binding Technical Architecture (from the team playbook)

Design for **Technical Implementation 20%** (“does the prototype actually work?”), **Innovation 20%**, **UX 10%**, plus Impact, Problem Relevance, and Pitch. Rubric mechanic: each criterion scored **1–5**, multiplied by its weight, scaled **×25**. Day-2 finale uses a separate **5-point** live rubric.

```text
[Next.js / React + Tailwind + Recharts + Lucide]  — Vercel
        ^ sliders, PO test, role switch          | live ledger + receipts
        v                                        ^
[FastAPI: strain forecaster + SciPy/PuLP + eco calculator + SHAP]
        | signed webhook                         ^ 1-click approval callback
        v                                        |
[n8n] → WhatsApp / Slack / Email
      → Activity ledger + My Facility Tracker (in-memory + poll; Supabase Realtime deferred)
      → CFO + SDG 12 certificate
      + dual-mode local fallback if webhooks sleep
[Public GitHub] source + Jupyter notebook + exported n8n JSON + dataset/source notes
```

1. **Analytics & ML Engine (`backend/engine.py` or `scripts/build_data.py`):**
   - Join performance, country, date, and health system on keys. Attach workforce with **causal Q4 forward-fill** (Trap 1). Never inner-join workforce onto all 28 quarters.
   - Fit real interpretable models (`GradientBoostingRegressor` or **LightGBM**, with **Ridge/OLS fallback**). Publish **R², MAE, feature importances, and SHAP**.
     - **Model A (Strain & Crash Forecaster):** Predict `elective_wait_weeks` and `ed_4hr_pct` at **t+2 quarters** from `vacancy_rate_pct`, `burnout_index`, `beds_per_1000`, `icu_occupancy_pct`, and `international_recruit_pct`.
     - **Model B (Burnout Driver Model):** Quantify burnout sensitivity to vacancy and ICU occupancy.
   - **Optimizer (`scipy.optimize.linprog` or PuLP):** Inside one `country_id`, shift elective backlog from high-wait regions to lower-wait regions with spare capacity. Constraints: `icu_occupancy_pct < 88%` and a burnout ceiling. Net £ and net CO₂e must be positive before a ticket is issued.
   - **Bed-day & cash calculator:** Excess bed-days vs a peer LOS benchmark (`min(5.5d, peer_p25_los)`), valued at the **King’s Fund blocked-bed benchmark £562/bed-day** (show the USD equivalent and label it). Also surface avoidable 30-day readmissions and agency-nurse overtime as loss lines, labeled as published benchmarks.
   - **Supply expiry & swap (`H2`):** `Throughput_Slowdown_Index = (burnout_index / 60) * (vacancy_rate_pct / 7.0) * (elective_wait_weeks / baseline_wait)`. High slowdown + high `hospitals_count` → expiring stock within **60 days** across *Surgical Kits, Acute Pharmaceuticals, ED Triage Packs, Sterile PPE*. Surging regions are receiver hubs. Match inside the same country. Emit a **FHIR-aligned supply payload preview** (shape only; this dataset has no real FHIR server).
   - **Eco ledger defaults** (midpoints of the playbook ranges). These are assumptions, not CSV columns, and **must be editable**:
     - Electricity **35–45 kWh/bed-day**, default `40`
     - Water **300–500 L/bed-day**, default `400`
     - Clinical waste **3.5–5.5 kg/bed-day**, default `4.5`, plus rescued supply kg
     - Carbon: `42 kg CO₂e` per bed-day + `2.8 kg CO₂e` per rescued supply kg, minus transfer CO₂
2. **2025–2026 enrichment + realtime layer (see `datasets/enrichment/DATA_SOURCES.md`):**
   - Starter CSVs end **2024 Q4** and have **no unit costs or eco intensities**. Layer 2 fills that gap.
   - **Verified snapshot facts already wired into `assumptions.json`:**
     - NHS England RTT **Sep 2026:** ~**7.4M** pathways, median **12.2 weeks**, **65.8%** ≤18 weeks.
     - King’s Fund **Jul 2026:** delayed discharges **£2.7bn** in 2025/26; bed-day **£562** (was £536 / £512).
     - NPA **2025** (reported Aug 2026): **>£480m** medicines waste; ~**3,400 tonnes** disposed in England.
     - OECD **Health at a Glance 2025** + **Health Statistics 2026** for cross-country waits/workforce.
     - WHO GHO / NHWA for density + **~11M** worker shortfall by **2030**.
     - NHSBSA hospital medicines open data + EMA shortages as optional live supply signals.
   - **Realtime posture:** ship frozen L2a snapshots for judging; implement L2b connectors (`/api/enrichment/*`) with last-fetched timestamps for NHS RTT monthly, WHO GHO, OECD Data Explorer, NHSBSA. Cron-ready after the hackathon.
   - **Never blend** synthetic L1 with L2 in one unlabeled number. Source toggle + citation on every enriched figure.
3. **Backend API (`FastAPI` in `backend/main.py`):**
   - `GET /api/overview` — 32 countries, efficiency frontier, **5** trap stats.
   - `GET /api/country/{iso3}` — regions, 2018–2024 quarters, causally filled workforce trend.
   - `POST /api/simulate` — `{iso3, rebalance_pct, los_target_days, vacancy_reduction_pct, assumptions{bed_day_gbp, kit_value, kwh_per_bed_day, liters_per_bed_day, waste_kg_per_bed_day, incineration_fee}}`.
   - `POST /api/automations/run` — runs all **4** workflows and returns alert feed, swap tickets, PO decision, and receipt.
   - `POST /api/purchase-orders/test` — body like `{region, sku: "surgical_kit", qty: 500}`. Intercepts when sister-hospital surplus exists.
   - `POST /api/webhooks/n8n` — **signed** callback: who approved, which role scope, tamper-evident timestamp. Updates the ledger.
   - `GET /api/enrichment/status` + `POST /api/enrichment/refresh` — L2 connector health / soft-fail live pull (NHS RTT, WHO GHO, OECD, NHSBSA).
4. **Data & audit store:** Dual-mode ledger in `backend/ledger_store.py` — **Neon Postgres** (`DATABASE_URL` from Vercel Marketplace `reflowcare-db`) for persistent `tickets` + hash-chained `audit_events`, with **in-memory fallback** if the URL is unset or Neon is unreachable. **My Facility Tracker** polls `GET /api/tickets` (+ audit) so WhatsApp/Slack approvals via `POST /api/webhooks/n8n` refresh the open UI. Check mode via `GET /api/ledger/status`. Supabase Realtime remains deferred.
5. **Frontend (Next.js, TypeScript, Tailwind, Recharts, Lucide, Vercel):**
   1. **Global frontier & 5-trap audit** — synthetic-data footer on every view (`/app/overview`).
   2. **15-second public mode, no login.** Pick a country, tap **Run Autonomous Rescue**. In under 2 seconds, animated counters: weeks cut, beds freed, supply £ rescued, electricity and water saved. End on a **1-tap shareable Impact Card**. LMS voting is external only (`10alytics.io/hackathon/vote`) — do not embed vote CTAs in the product. Optional landing previews (explorer + 4 supply pools) deep-link into `/app/*`.
   3. **Facility Sandbox (`/login`)** — 1-click role entry + register facility (name, ISO3, beds, role) into localStorage; Facility Badge in app chrome. Not OAuth. Routes stay `/app/*`; `/command-center` redirects to `/app`.
   4. **My Facility Tracker (`/app/tracker`)** — ticket board with status pills; default when sandbox session exists.
   5. **Regional load & supply simulator** — live sliders for backlog shift %, LOS target, and vacancy / `international_recruit_pct` retention.
   6. **Editable CFO & eco assumption drawer** — £ per bed-day, kit value, kWh, liters, waste kg, incineration fee. The whole £ and SDG 12 case recalculates.
   7. **AI autopilot** — Dispatch Regional Swap, Test Purchase Order (500 kits), live Activity Ledger, downloadable receipt.
   8. **Role switcher** in the top bar: **Ward Operations Lead**, **Regional Chief Pharmacist**, **Health Authority CFO** (3 API roles). Agents cannot move patients or block a PO outside that role’s scope. The audit log is append-only in the UI.

---

## 5. Judge Hooks (all 7 external judges + 10Alytics)

| Judge | Build this, or the hook is missing |
|---|---|
| **Keyao An** (OpenAI, enterprise identity; ex-Meta WhatsApp Business AI) | Role-locked agents + a real interactive **WhatsApp** approval step |
| **Victor Asanmi** (Experian IAM; Inyotta Analytica) | **Signed webhooks** and an immutable audit row: who, which permission scope, timestamp |
| **Gbolahan Olumade** (Interswitch) | Command center that predicts burnout and ER failure **2 quarters ahead**, not a historical post-mortem |
| **Andrei Uleia** (climate & circular-economy investor) | Bed-days wired to kWh, liters, clinical-waste incineration, and circular kit reuse |
| **Magdi Moussa** | Expiring stock and duplicate POs framed as **trapped working capital**, with real R² / MAE / SHAP — not a chatbot |
| **Nouhaila Chelkhaoui** | `international_recruit_pct` as a workforce stabilizer, plus closing unfair regional wait gaps with no new IT stack |
| **Anindita Bhowmick** (Anibotix) | Real optimizer + live n8n execution. No prompt-wrapper vapourware |
| **Adeiza Suleman, Efemena Ikpro, Lola Femi** | Honest EDA, Trap 1 called out, synthetic-data footer, executive £ P&L |

Do **not** ship a “chat with the CSV” box. AI is a structured, role-authorized background agent.

---

## 6. Submission Checklist (portal will reject misses)

- [ ] **Dual-layer footer** on every page/export/slide: L1 synthetic notice + L2 citation (or link to `datasets/enrichment/DATA_SOURCES.md`).
- [ ] **Enrichment wired:** `assumptions.json` loads; UK RTT 2026 strip shows for GBR; Live refresh fails soft.
- [ ] **CFO framing on every tab:** £ / $, beds freed, kWh, liters, tonnes — not percentages alone.
- [ ] **Public GitHub**, confirmed in an incognito window: source, `README.md` (uvicorn + frontend + n8n import), **Jupyter notebook** (cleaning, Trap 1, 2025–2026 joins, ML metrics), **exported n8n JSON**, dataset/source notes.
- [ ] **Slide deck:** one PDF, **≤ 12 slides**. Slide 1 has **team name and full names of every contributor**.
- [ ] **Demo video ≤ 10MB** (MP4, MOV, or MKV): faces briefly, live web app, **n8n actually firing**, phone or Slack alert visible.
- [ ] **Team group photo** — required for 100% submission health.
- [ ] **Product name locked:** **`ReflowCare`** (one UI constant). Color palette still open for the team.
- [ ] **Social visibility (kickoff slide 54):** each member posts the official participant badge on LinkedIn/X with the official hashtags. Treat this as part of assessment, not optional marketing.
- [ ] Re-check every portal field **3 hours** before 22:00 WAT on 29 Nov 2026.
- [ ] **Git:** never `git push -f` / `--force-with-lease`.

---

## 7. Pitch lines already decided (do not reinvent)

- Versus Palantir Foundry / Epic: those take 18–36 months and do not intercept a wasteful PO or book SDG 12 savings. This stack is CSV + FHIR-shaped payloads + n8n, deployable in days.
- Versus manual surplus boards (Warp It and similar): those are reactive. This one flags expiry **60+ days out** from workforce and demand shifts and blocks the vendor order before cash leaves.
- Versus annual ESG spreadsheets: every rescued kit and avoided bed-day is cash, electricity, water, and clinical waste on the same day.
- Commercial test each feature must pass: unlocks value, cuts a named loss, and saves staff hours (10-second reallocation; 1-click PO redline; instant CFO/SDG 12 certificate).
