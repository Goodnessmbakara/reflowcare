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

## Status

Research, brief, PRD, enrichment snapshots, and brand assets are in place. Application build (FastAPI + frontend + n8n) is next.

## License / submission

Hackathon prototype. Portal locks **22:00 WAT, 29 November 2026**.
