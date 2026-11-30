# ReflowCare — Enrichment Data Sources (Layer 2)

> **Governance:** Official Track 1 tables in `datasets/health/` are **synthetic** (2018–2024). Everything in this folder is a **separate, cited Layer 2**. Never blend a synthetic regional figure with a 2025–2026 benchmark into one unlabeled number. UI must show a source badge and a toggle.
> **Researched:** 28 November 2026  
> **Product use:** calibrate unit costs, eco factors, post-2024 backlog context, realtime connectors, and CFO receipts.

---

## 0. How Layer 2 plugs into the product

| Layer | What it is | Where it lives | Join key |
|---|---|---|---|
| **L1 — Official CSVs** | Synthetic 32-country / 212-region panel | `datasets/health/*.csv` | `iso3`, `system_id`, `date_id` |
| **L2a — Snapshot benchmarks** | Frozen cited scalars & country series for the demo | `datasets/enrichment/*.csv` / `assumptions.json` | `iso3` or global scalar |
| **L2a — Region geography** | Cited public zone/region **labels** overlaid on synthetic `system_code` (212 networks). UX/future naming only — never rewrite L1 metrics | `processed/region_geography_l2.csv` | `system_code` |
| **L2b — Live connectors** | Optional fetchers that refresh after submission | FastAPI `/api/enrichment/*` | `iso3`, NHS org code |

**Realtime / future posture (required architecture, not vaporware):**
1. Ship the prototype with **L2a snapshots** so judging never depends on an external API.
2. Expose **L2b connectors** (NHS RTT monthly, WHO GHO, OECD Data Explorer, NHSBSA hospital medicines) behind a “Live refresh” button with last-fetched timestamp.
3. Persist connector configs so a post-hackathon deployment can cron-refresh without rewriting models.

---

## 1. MVP enrichment set (must cite in UI + notebook)

### 1.1 Waiting lists & elective backlog (realtime-capable)

| Source | Latest evidence (as of research date) | Access | Why ReflowCare needs it | Cite / URL |
|---|---|---|---|---|
| **NHS England RTT waiting times** | **Sep 2026:** ~**7.4M** RTT pathways (~**6.2M** unique patients); median wait **12.2 weeks**; **65.8%** waiting ≤18 weeks (below 92% constitutional standard); long waits still present (>52 / >65 / >78 / >104 weeks). Monthly CSV/XLSX releases for 2025–26. | Free CSV / XLSX / PDF statistical press notice | UK “live pressure” calibration vs synthetic UK wait cliff; voter Impact Card “today vs 2024 baseline” | https://www.england.nhs.uk/statistics/statistical-work-areas/rtt-waiting-times/rtt-data-2025-26/ · Sep 2026 SPN PDF |
| **OECD Health Statistics / Health at a Glance 2025 & Europe 2026** | Cross-country elective waits (cataract, hip, knee) through **2024–2025**; Data Explorer series; Health Statistics **2026** edition live on OECD Data Explorer | Free tables / SDMX / PDF | Multi-country post-2024 peer calibration for the 32 ISO3 codes | https://www.oecd.org/en/data/datasets/oecd-health-statistics.html · https://data-explorer.oecd.org/ · https://www.oecd.org/en/publications/2025/11/health-at-a-glance-2025_a894f72e.html |
| **NHS England discharge delays (acute)** | Ongoing monthly delayed-discharge sitrep | Free stats pages | Links LOS / bed-day optimization to real discharge friction | https://www.england.nhs.uk/statistics/statistical-work-areas/discharge-delays-acute-data/ |

### 1.2 Unit costs & CFO scalars (editable in the assumption drawer)

| Metric | Cited value | Period | Publisher | Use in product | URL |
|---|---|---|---|---|---|
| **Blocked / delayed-discharge bed-day cost** | **£562** per bed-day | 2025/26 (up from £536 prior year; £512 in 2022/23) | The King’s Fund (7 Jul 2026) citing NHS figures | Default `bed_day_gbp` in simulator & receipts | https://www.kingsfund.org.uk/insight-and-analysis/press-releases/delayed-discharges-cost-to-nhs-rises-7-5-to-pound2-7bn |
| **Annual delayed-discharge bill (England)** | **£2.7 billion** (+7.5% YoY); ~**13,000** delayed discharges/day (~1 in 10 beds) | 2025/26 | The King’s Fund | Impact narrative & national UK scenario card | same as above |
| **Medicines wastage (England)** | **>~£480 million**/year; ~**3,400 tonnes** partially used medicines disposed (**2025**); FOI to ICBs | 2025 / reported Aug 2026 | National Pharmacy Association via Pharmacy Magazine (10 Aug 2026) | Supply-rescue £ scaling & PO-blocker ROI | https://www.pharmacymagazine.co.uk/news/almost-3-400-tonnes-of-partially-used-medicines-disposed-of-last-year |

### 1.3 Workforce & international recruitment

| Source | What we take | Access | Why | URL |
|---|---|---|---|---|
| **WHO Global Health Observatory / NHWA** | Doctors & nurses per 1,000; projected **~11 million** health-worker shortfall by **2030** | Free GHO API (Alexandria: `who-int` `indicators/*`) | Future pressure layer on top of synthetic `workforce.csv`; Nouhaila international-recruit framing | https://www.who.int/data/gho · https://www.who.int/health-topics/health-workforce |
| **OECD Health Statistics — health workforce** | Cross-country density, migration-relevant series where published | Data Explorer / SDMX | Peer context for `international_recruit_pct` | https://www.oecd.org/en/data/datasets/oecd-health-statistics.html |
| **NHS England / NHS Digital vacancy & workforce pubs** | England vacancy / staff-in-post trends (use latest monthly/quarterly release available at build time) | Free statistical publications | UK vacancy→burnout story vs 2024 synthetic peak | Search NHS Digital “NHS Vacancy Statistics” |

### 1.4 Pharmaceutical / hospital supply (H2 + PO guardrail)

| Source | What we take | Access | Why | URL |
|---|---|---|---|---|
| **NPA medicines waste estimate** | £480m+, 3,400 tonnes (see §1.2) | Cited secondary report of NPA FOI | National waste ceiling for UK scenarios | Pharmacy Magazine link above |
| **NHSBSA Open Data — hospital (secondary care) medicines** | Trust-level hospital medicine issues (list-price indicative cost); monthly | Open API / downloads (Alexandria: `opendata-nhsbsa-net` `hospital-medicines/search`) | Near-realtime hospital medicine throughput proxy for swap / PO logic demos | https://opendata.nhsbsa.net/ |
| **EMA medicine shortages** | Ongoing shortage status for EU-authorized products | Public EMA shortage records (Alexandria: `ema-europa-eu` `records/shortages`) | Optional “supply risk” badge on Autopilot | EMA shortage pages |
| **HL7 FHIR inventory / supply resources** | Payload **shape only** (`SupplyRequest`, `InventoryItem`, `Medication`) | Spec | Judge-facing interoperability preview; no live hospital FHIR server required | https://hl7.org/fhir/ |

### 1.5 Environmental intensity (SDG 12 ledger)

| Factor | Default used in product | Evidence / notes | Cite |
|---|---|---|---|
| **Electricity** | **40 kWh / acute bed-day** (slider **35–45**) | Hospitals are energy-intense (often reported as kWh/m² rather than per bed-day). Product uses an editable midpoint labeled as a **modeling assumption** pending site-specific ERIC/estates data. | Document as assumption; cross-check against NHS Estates Returns (ERIC) and peer LCA literature at build time |
| **Water** | **400 L / acute bed-day** (slider **300–1,100**) | NHS **HTM 07-04** acute (>100 beds): good **<0.530 m³** (~530 L) to very poor **≥1.138 m³** (~1,138 L) per patient bed-day. Default 400 is a lean playbook midpoint; drawer cites HTM bands. | https://www.england.nhs.uk/wp-content/uploads/2021/05/HTM_07-04_Final.pdf |
| **Clinical / total waste** | **4.5 kg / bed-day** (slider **3.5–5.5**); Irish acute **total waste ~7.7 kg / inpatient bed-day** as an upper reference | Green Healthcare Programme (Ireland) acute benchmark **7.7 kg/bed-day** total waste (risk + non-risk); product default stays mid-range and labels Irish figure as external benchmark | https://greenhealthcare.ie/guides/ |
| **Waste disposal carbon** | High-temp incineration ~**~1074 kg CO₂e / t** waste (Rizan et al., UK hospital waste streams) | Use for diverted-incineration CO₂e on rescued kits | https://rcem.ac.uk/wp-content/uploads/2023/03/Rizan-Hospital-Waste-2021.pdf |
| **Bed-day CO₂e** | **42 kg CO₂e / bed-day** operational default; methodology also cites **~125 kg CO₂e / bed-day** whole-footprint (Tennison et al. 2019, includes supply chain) | Do not mix the two without labeling | https://pmc.ncbi.nlm.nih.gov/articles/PMC7887664/ |
| **NHS clinical waste strategy** | System-level clinical waste & net-zero framing | Greener NHS / NHS England clinical waste strategy PDF | https://www.england.nhs.uk/wp-content/uploads/2023/03/B2159i-nhs-clinical-waste-strategy.pdf |

### 1.6 Quality / US peer hooks (optional but useful for Magdi / Anindita)

| Source | Use | URL / provider |
|---|---|---|
| **CMS Care Compare hospitals** | US hospital quality / procedure volume peer view | Alexandria `data-cms-gov` `clinician-procedure-volume/hospitals` |
| **IHME GBD** | Disease-burden context for supply demand mix | Alexandria `ihme-gbd-results` |

---

## 2. Recommended live connector map (build order)

| Priority | Connector | Cadence | Fallback if offline |
|---|---|---|---|
| **P0** | Snapshot `assumptions.json` + UK RTT headline CSV (manual download into `enrichment/`) | Frozen for submission | Always available |
| **P0** | WHO GHO doctors/nurses density for the 32 ISO3 codes | On-demand refresh | Cached JSON |
| **P1** | NHS England latest monthly RTT Full CSV | Monthly | Last cached month |
| **P1** | OECD Data Explorer waiting-times / workforce series | On-demand | Cached extract |
| **P1** | NHSBSA hospital medicines search (demo drug / kit proxy) | On-demand | Synthetic H2 pools only |
| **P2** | EMA shortages overlay | On-demand | Hide badge |
| **P2** | Supabase audit + n8n Gmail callbacks | Event-driven | In-memory dual-mode |

---

## 3. Downloaded files (as of 28 Nov 2026)

See also `MANIFEST.json`. **Total ~184 MB** mostly under `raw/` (NHS Full CSVs).

| Path | Status | Notes |
|---|---|---|
| `assumptions.json` | ✅ | Editable £/eco defaults + citations |
| `DATA_SOURCES.md` | ✅ | This catalog |
| `MANIFEST.json` | ✅ | Byte sizes / row counts |
| `processed/who_workforce_density.csv` | ✅ downloaded+derived | **32/32** ISO3 from WHO GHO (`HWF_0001`, `HWF_0006`) |
| `processed/uk_rtt_latest.csv` | ✅ derived | Sep 2026 SPN headlines (7.4M pathways, 12.2w median, 65.8% ≤18w) |
| `processed/uk_rtt_regional.csv` | ✅ derived | **All 12** `GBR-R0x` L2 waits for Moves. `R01`–`R08`: England RTT Incomplete Pathways medians (Sep 2026). `R09` Scotland 90w + `R12` Highlands ~86.4w: PHS new outpatient medians. `R10` Wales 17.3w: WG RTT median. `R11` NI 59.1w: DoH first OP median (Jun 2026). `metric` column labels clocks — **do not treat as identical standards**. Rebuild: `scripts/build_uk_rtt_regional.py` |
| `processed/regional_waits_l2.csv` | ✅ derived | **212/212** systems, all **L2**. Mix of official (GBR/AUS/ESP/OECD), **country-specific** (EGY MoHP initiative avg; BRA SUS mean; ZAF public ortho typical), and labeled peers (HI/UMI OECD; Klazura LMIC multi-site for IND/KEN/RWA + study-site countries). Rebuild: `scripts/build_global_regional_l2.py` |
| `processed/regional_footprint_l2.csv` | ✅ derived | **212/212** unique hospital/pop footprints — breaks Track-1 Metropolitan/Urban/Mixed/Rural template cycling. Illustrative geography-weighted shares until census overlays replace them. |
| `processed/national_wait_anchors_l2.csv` | ✅ cited | Country anchors where OECD DF_WAITING missing. **Upgraded 30 Nov 2026 research:** EGY MoHP 2–3w initiative avg; BRA SUS mean 2y4m; ZAF ortho typical 6–12mo; LMIC remainder Klazura 2023. Still peer: USA/DEU/FRA/JPN/KOR/CHE/AUT + MEX/TUR/CHN |
| `processed/oecd_waiting_times_extract.csv` | ✅ downloaded+filtered | **1,795** rows; **12/32** Track-1 countries have OECD wait series (expected gap) |
| `raw/oecd_waiting_times.csv` | ✅ | Full OECD SDMX DF_WAITING pull (~1.6 MB) |
| `raw/who_*.json` | ✅ | Full GHO indicator dumps (~2.3 MB each) |
| `raw/nhs_rtt_full_csv_Sep26.zip` + `raw/nhs_rtt_sep26/*.csv` | ✅ | Latest Full CSV extract |
| `raw/nhs_rtt_full_csv_Mar26.zip` + `raw/nhs_rtt_mar26/` | ✅ | Prior month for trend |
| `raw/nhs_rtt_incomplete_commissioner_Sep26.xlsx` | ✅ | Commissioner incomplete pathways |
| `raw/nhs_rtt_overview_timeseries_Sep26.xlsx` | ✅ | National timeseries incl. missing-trust estimates |
| `raw/nhs_rtt_spn_Sep26.pdf` | ✅ | Official statistical press notice |
| `processed/nhsbsa_hospital_medicines_extract.csv` | ✅ cited snapshot | **783** VMP product rows · **29** medicine queries (IV antibiotics, anaesthetics, fluids, ED staples) · Oct 2025–Sep 2026 · powers Rescue **L2 surplus/shortfall** (England-native; peer-calibrated to other ISO3 hospital mass) |
| `processed/nhsbsa_hospital_medicines_monthly.csv` | ✅ cited snapshot | **1,243** month×VMP rows for 10 key medicines; live refresh still soft-fail |
| `processed/region_geography_l2.csv` | ✅ L2 label overlay | **212/212** systems · public zone names (e.g. Nigeria geopolitical zones) · `layer=L2` · illustrative mapping onto Track-1 codes |
| ERIC / CIHI / EMA live pulls | ⏳ not yet | Wire via soft-fail connectors during build |

---

## 4. Citation footer copy (use verbatim variants)

**Synthetic (L1):**  
> Core regional performance and workforce figures come from the official 10Alytics 2026 **synthetic** Track 1 dataset (2018–2024). They are not real hospital statistics.

**Enrichment (L2):**  
> Unit costs, 2025–2026 backlog context, and environmental intensity factors come from cited public sources (NHS England RTT, The King’s Fund, NPA/Pharmacy Magazine, OECD Health Statistics, WHO GHO, Green Healthcare Programme, peer-reviewed LCA). See `datasets/enrichment/DATA_SOURCES.md`.

---

## 5. Additional high-value sources (deep research, 28 Nov 2026)

| Source | Category | Why add | URL |
|---|---|---|---|
| **NHS UEC Daily Situation Reports** | Near-realtime beds / occupancy / long-stay | Daily England capacity signal for “live ops” strip | https://www.england.nhs.uk/statistics/statistical-work-areas/bed-availability-and-occupancy/critical-care-and-general-acute-beds-urgent-and-emergency-care-daily-situation-reports |
| **NHS Workforce Statistics** | Workforce FTE / headcount | Nov 2025: **1,379,812 FTE** (trusts/core); monthly CSV | https://digital.nhs.uk/data-and-information/publications/statistical/nhs-workforce-statistics/november-2025 |
| **OECD Health Workforce Migration (WFMI)** | Foreign- vs domestically trained | Direct Nouhaila hook next to synthetic `international_recruit_pct` | OECD Data Explorer `DSD_HEALTH_WFMI@DF_HEALTH_WFMI` |
| **CIHI Canada wait times (2008–2025)** | Elective + ED | Canada peer for the 32-country set (hip/knee; ED boarding) | https://www.cihi.ca/en/topics/access-and-wait-times/data-tables |
| **NHS ERIC (Estates Returns)** | Energy / water / waste estates | Site-level utility denominators when calculating real kWh | NHS Digital ERIC publications |
| **FHIR InventoryReport + InventoryItem (R5)** | Standards | Supply payload preview (Trial Use — label as preview) | https://hl7.org/fhir/inventoryreport.html |
| **GS1 EPCIS 2.0** | Standards | Movement / expiry event semantics for swap tickets | https://www.gs1.org/standards/epcis |
| **OWID Chart API** | Fallback series | Simple CSV country-time previews | https://docs.owid.io/projects/etl/api/chart-api/ |

**Realtime tiering (from deep research):**
1. Daily: NHS UEC SitRep (when wired)
2. Monthly: NHS RTT + NHS Workforce
3. On-demand / quarterly: WHO GHO, OECD SDMX, Eurostat
4. Annual: ERIC, CIHI workbooks
5. Always store: retrieval time, source last-updated, observation period, vintage, unit, validation status

## 6. Research notes / gaps

- **Wait-anchor research pass (30 Nov 2026):** Country-specific upgrades landed for **EGY** (MoHP End Waiting Lists avg 2–3 weeks), **BRA** (SUS mean ~2y4m), **ZAF** (public ortho typical 6–12 months). Still peer / multi-site: USA/DEU/FRA/JPN/KOR/CHE/AUT (no OECD elective RTT; specialist-appointment surveys are a different clock), MEX/TUR/CHN (UMI OECD peer), IND/KEN/RWA (Klazura multi-site; no national elective median found). NGA/ETH/UGA/MWI use Klazura with study sites in-country.
- Per-bed-day **electricity and water** are less consistently published than waste or £/bed-day. Keep them **editable** and never present them as CSV facts. Prefer ERIC when available.
- Prefer the **NPA 2025 £480m / 3,400 t** FOI estimate over older **£300m (≈2010)** medicines-waste figures still circulating in secondary cites.
- NPA figures are **system medicines waste**, not hospital-only surgical-kit expiry. Label that when scaling H2 rescue £.
- Irish **7.7 kg** is an older programme benchmark for **total** waste; product default **4.5 kg** stays the mid-range factor. Do not treat pandemic-era clinical-waste spikes as normal ops.
- Waiting-list clocks differ (NHS RTT vs OECD elective vs CIHI priority procedures). Never join them as if identical.
- FHIR InventoryReport/InventoryItem R5 are Trial Use / Draft — show as **interoperability preview**, not a live hospital inventory claim.
- Refresh citations if a newer NHS month lands before submission lock (**22:00 WAT, 29 Nov 2026**).
- Full structured dump from the research agent is retained in the session tool log; this file is the build-facing subset.
