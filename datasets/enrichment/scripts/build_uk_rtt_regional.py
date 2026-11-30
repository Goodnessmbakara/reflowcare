#!/usr/bin/env python3
"""Build GBR-R0x L2 regional waits for Moves.

England (GBR-R01..R08): aggregate NHS England RTT Incomplete Pathways (Sep 2026).
Nations (GBR-R09..R12): cited official nation statistics (different wait clocks —
never treat as identical to England RTT without the metric label).
"""

from __future__ import annotations

import csv
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "raw" / "nhs_rtt_sep26" / "20260930-RTT-September-2026-full-extract.csv"
OUT = ROOT / "processed" / "uk_rtt_regional.csv"

SOURCE = "NHS England RTT Full CSV, September 2026 (Incomplete Pathways, Total TF C_999)"
URL = "https://www.england.nhs.uk/statistics/statistical-work-areas/rtt-waiting-times/rtt-data-2026-27/"
PERIOD = "2026-09"

# Provider Parent ICB → (system_code, zone_name)
# East Midlands fringe (GBR-R08) is a Midlands subset so Moves has a distinct rural-ish donor/receiver.
ICB_TO_SLOT: dict[str, tuple[str, str]] = {
    # London → GBR-R01
    "NHS WEST AND NORTH LONDON INTEGRATED CARE BOARD": ("GBR-R01", "London"),
    "NHS NORTH EAST LONDON INTEGRATED CARE BOARD": ("GBR-R01", "London"),
    "NHS SOUTH EAST LONDON INTEGRATED CARE BOARD": ("GBR-R01", "London"),
    "NHS SOUTH WEST LONDON INTEGRATED CARE BOARD": ("GBR-R01", "London"),
    # South East → GBR-R02
    "NHS SURREY AND SUSSEX INTEGRATED CARE BOARD": ("GBR-R02", "South East"),
    "NHS KENT AND MEDWAY INTEGRATED CARE BOARD": ("GBR-R02", "South East"),
    "NHS HAMPSHIRE AND ISLE OF WIGHT INTEGRATED CARE BOARD": ("GBR-R02", "South East"),
    "NHS THAMES VALLEY INTEGRATED CARE BOARD": ("GBR-R02", "South East"),
    # South West → GBR-R03
    "NHS BATH AND NORTH EAST SOMERSET, SWINDON AND WILTSHIRE INTEGRATED CARE BOARD": (
        "GBR-R03",
        "South West",
    ),
    "NHS BRISTOL, NORTH SOMERSET AND SOUTH GLOUCESTERSHIRE INTEGRATED CARE BOARD": (
        "GBR-R03",
        "South West",
    ),
    "NHS CORNWALL AND THE ISLES OF SCILLY INTEGRATED CARE BOARD": ("GBR-R03", "South West"),
    "NHS DEVON INTEGRATED CARE BOARD": ("GBR-R03", "South West"),
    "NHS DORSET INTEGRATED CARE BOARD": ("GBR-R03", "South West"),
    "NHS GLOUCESTERSHIRE INTEGRATED CARE BOARD": ("GBR-R03", "South West"),
    "NHS SOMERSET INTEGRATED CARE BOARD": ("GBR-R03", "South West"),
    # East of England → GBR-R04
    "NHS ESSEX INTEGRATED CARE BOARD": ("GBR-R04", "East of England"),
    "NHS NORFOLK AND SUFFOLK INTEGRATED CARE BOARD": ("GBR-R04", "East of England"),
    "NHS CENTRAL EAST INTEGRATED CARE BOARD": ("GBR-R04", "East of England"),
    # Midlands (excl. East Midlands fringe) → GBR-R05
    "NHS BIRMINGHAM AND SOLIHULL INTEGRATED CARE BOARD": ("GBR-R05", "Midlands"),
    "NHS BLACK COUNTRY INTEGRATED CARE BOARD": ("GBR-R05", "Midlands"),
    "NHS COVENTRY AND WARWICKSHIRE INTEGRATED CARE BOARD": ("GBR-R05", "Midlands"),
    "NHS HEREFORDSHIRE AND WORCESTERSHIRE INTEGRATED CARE BOARD": ("GBR-R05", "Midlands"),
    "NHS SHROPSHIRE, TELFORD AND WREKIN INTEGRATED CARE BOARD": ("GBR-R05", "Midlands"),
    "NHS STAFFORDSHIRE AND STOKE-ON-TRENT INTEGRATED CARE BOARD": ("GBR-R05", "Midlands"),
    # North West → GBR-R06
    "NHS CHESHIRE AND MERSEYSIDE INTEGRATED CARE BOARD": ("GBR-R06", "North West"),
    "NHS GREATER MANCHESTER INTEGRATED CARE BOARD": ("GBR-R06", "North West"),
    "NHS LANCASHIRE AND SOUTH CUMBRIA INTEGRATED CARE BOARD": ("GBR-R06", "North West"),
    # North East & Yorkshire → GBR-R07
    "NHS NORTH EAST AND NORTH CUMBRIA INTEGRATED CARE BOARD": ("GBR-R07", "North East & Yorkshire"),
    "NHS HUMBER AND NORTH YORKSHIRE INTEGRATED CARE BOARD": ("GBR-R07", "North East & Yorkshire"),
    "NHS SOUTH YORKSHIRE INTEGRATED CARE BOARD": ("GBR-R07", "North East & Yorkshire"),
    "NHS WEST YORKSHIRE INTEGRATED CARE BOARD": ("GBR-R07", "North East & Yorkshire"),
    # East Midlands fringe → GBR-R08
    "NHS DERBY AND DERBYSHIRE INTEGRATED CARE BOARD": ("GBR-R08", "East Midlands fringe"),
    "NHS LEICESTER, LEICESTERSHIRE AND RUTLAND INTEGRATED CARE BOARD": (
        "GBR-R08",
        "East Midlands fringe",
    ),
    "NHS LINCOLNSHIRE INTEGRATED CARE BOARD": ("GBR-R08", "East Midlands fringe"),
    "NHS NORTHAMPTONSHIRE INTEGRATED CARE BOARD": ("GBR-R08", "East Midlands fringe"),
    "NHS NOTTINGHAM AND NOTTINGHAMSHIRE INTEGRATED CARE BOARD": ("GBR-R08", "East Midlands fringe"),
}

SLOT_ORDER = [
    ("GBR-R01", "London"),
    ("GBR-R02", "South East"),
    ("GBR-R03", "South West"),
    ("GBR-R04", "East of England"),
    ("GBR-R05", "Midlands"),
    ("GBR-R06", "North West"),
    ("GBR-R07", "North East & Yorkshire"),
    ("GBR-R08", "East Midlands fringe"),
]

SLOT_NOTES = {
    "GBR-R01": "Aggregated Incomplete Pathways (C_999) for London ICBs as Provider Parent.",
    "GBR-R02": "Aggregated Incomplete Pathways (C_999) for South East ICBs as Provider Parent.",
    "GBR-R03": "Aggregated Incomplete Pathways (C_999) for South West ICBs as Provider Parent.",
    "GBR-R04": "Aggregated Incomplete Pathways (C_999) for East of England ICBs as Provider Parent (incl. Central East).",
    "GBR-R05": "Aggregated Incomplete Pathways (C_999) for West Midlands ICBs as Provider Parent.",
    "GBR-R06": "Aggregated Incomplete Pathways (C_999) for North West ICBs as Provider Parent.",
    "GBR-R07": "Aggregated Incomplete Pathways (C_999) for North East & Yorkshire ICBs as Provider Parent.",
    "GBR-R08": "East Midlands ICB subset split from Midlands so GBR-R08 has a distinct L2 wait (illustrative fringe slot).",
}

# Official nation snapshots (not England RTT). Clocks differ — see metric field.
# Highlands median = pathway-weighted mean of PHS board medians for NHS Highland,
# Orkney, Shetland, Western Isles (New Outpatient, MonthEnding 20260930).
_NATION_ROWS: list[dict[str, object]] = [
    {
        "system_code": "GBR-R09",
        "iso3": "GBR",
        "zone_name": "Scotland",
        "median_wait_weeks": 90.0,
        "pathways": 508014,
        "period": "2026-09",
        "layer": "L2",
        "metric": "scotland_new_outpatient_median",
        "source": "Public Health Scotland Stage of Treatment — New Outpatient ongoing waits (Scotland total S92000003, Specialty Z9, MonthEnding 20260930)",
        "url": "https://www.opendata.nhs.scot/dataset/stage-of-treatment-waiting-times",
        "notes": "Different clock from England RTT Incomplete Pathways. PHS new outpatient median weeks.",
    },
    {
        "system_code": "GBR-R10",
        "iso3": "GBR",
        "zone_name": "Wales",
        "median_wait_weeks": 17.3,
        "pathways": 721400,
        "period": "2026-09",
        "layer": "L2",
        "metric": "wales_rtt_median",
        "source": "Welsh Government NHS activity and performance summary — RTT median wait to start treatment, September 2026",
        "url": "https://www.gov.wales/nhs-activity-and-performance-summary-september-and-october-2026-html",
        "notes": "Wales RTT median (pathways waiting to start treatment). Closest peer to England RTT among UK nations.",
    },
    {
        "system_code": "GBR-R11",
        "iso3": "GBR",
        "zone_name": "Northern Ireland",
        "median_wait_weeks": 59.1,
        "pathways": 504537,
        "period": "2026-06",
        "layer": "L2",
        "metric": "ni_first_outpatient_median",
        "source": "Department of Health NI — first consultant-led outpatient waiting times, position 30 June 2026",
        "url": "https://www.health-ni.gov.uk/news/publication-quarterly-northern-ireland-outpatient-inpatient-and-day-case-and-diagnostic-waiting-times-statistics-position-30-june-2026",
        "notes": "Different clock from England RTT. NI first outpatient median weeks (encompass official statistics in development).",
    },
    {
        "system_code": "GBR-R12",
        "iso3": "GBR",
        "zone_name": "Highlands & Islands",
        "median_wait_weeks": 86.4,
        "pathways": 27629,
        "period": "2026-09",
        "layer": "L2",
        "metric": "scotland_highlands_islands_new_outpatient_weighted_median",
        "source": "Public Health Scotland Stage of Treatment — New Outpatient board medians weighted by NumberWaiting (Highland S08000022, Orkney S08000025, Shetland S08000026, Western Isles S08000028), MonthEnding 20260930",
        "url": "https://www.opendata.nhs.scot/dataset/stage-of-treatment-waiting-times",
        "notes": "Illustrative fringe slot: pathway-weighted mean of board medians (92/91/61/33). Different clock from England RTT.",
    },
]


def _week_cols(fieldnames: list[str]) -> list[str]:
    return [c for c in fieldnames if c.startswith("Gt ")]


def _bucket_bounds(col: str) -> tuple[float, float]:
    if col == "Gt 104 Weeks SUM 1":
        return 104.0, 105.0
    m = re.match(r"Gt (\d+) To (\d+) Weeks", col)
    if not m:
        raise ValueError(col)
    return float(m.group(1)), float(m.group(2))


def _median_from_buckets(buckets: dict[str, float], week_cols: list[str]) -> float | None:
    total = sum(buckets[c] for c in week_cols)
    if total <= 0:
        return None
    target = total / 2.0
    cum = 0.0
    for col in week_cols:
        count = buckets[col]
        if cum + count >= target:
            lo, hi = _bucket_bounds(col)
            width = max(hi - lo, 1.0)
            frac = (target - cum) / count if count else 0.0
            return round(lo + frac * width, 2)
        cum += count
    lo, _ = _bucket_bounds(week_cols[-1])
    return round(lo, 2)


def main() -> None:
    if not RAW.exists():
        raise SystemExit(f"Missing RTT extract: {RAW}")

    region_buckets: dict[str, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    unmapped: dict[str, float] = defaultdict(float)

    with RAW.open(newline="", encoding="utf-8", errors="replace") as fh:
        reader = csv.DictReader(fh)
        if not reader.fieldnames:
            raise SystemExit("RTT CSV has no header")
        week_cols = _week_cols(list(reader.fieldnames))
        for row in reader:
            if row.get("RTT Part Type") != "Part_2":
                continue
            if row.get("Treatment Function Code") != "C_999":
                continue
            parent = (row.get("Provider Parent Name") or "").strip().upper()
            slot = ICB_TO_SLOT.get(parent)
            for col in week_cols:
                try:
                    val = float(row.get(col) or 0)
                except ValueError:
                    val = 0.0
                if val == 0:
                    continue
                if slot:
                    region_buckets[slot[0]][col] += val
                else:
                    unmapped[parent or "(blank)"] += val

    rows_out: list[dict[str, object]] = []
    for system_code, zone_name in SLOT_ORDER:
        buckets = region_buckets.get(system_code) or {}
        pathways = int(round(sum(buckets.get(c, 0.0) for c in week_cols)))
        median = _median_from_buckets({c: buckets.get(c, 0.0) for c in week_cols}, week_cols)
        rows_out.append(
            {
                "system_code": system_code,
                "iso3": "GBR",
                "zone_name": zone_name,
                "median_wait_weeks": median if median is not None else "",
                "pathways": pathways,
                "period": PERIOD,
                "layer": "L2",
                "metric": "england_rtt_incomplete_median",
                "source": SOURCE,
                "url": URL,
                "notes": SLOT_NOTES[system_code],
            }
        )
    rows_out.extend(_NATION_ROWS)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "system_code",
        "iso3",
        "zone_name",
        "median_wait_weeks",
        "pathways",
        "period",
        "layer",
        "metric",
        "source",
        "url",
        "notes",
    ]
    with OUT.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows_out)

    print(f"Wrote {OUT}")
    for row in rows_out:
        print(
            f"  {row['system_code']} {row['zone_name']}: "
            f"median={row['median_wait_weeks']}w pathways={row['pathways']:,} "
            f"metric={row.get('metric')}"
        )
    if unmapped:
        print("Unmapped Provider Parent pathway mass:")
        for name, mass in sorted(unmapped.items(), key=lambda x: -x[1])[:10]:
            print(f"  {mass:,.0f}  {name}")


if __name__ == "__main__":
    main()
