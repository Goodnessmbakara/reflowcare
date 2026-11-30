#!/usr/bin/env python3
"""Build global L2 overlays that break Track-1 4-slot footprint cycling and
calibrate regional waits for all 212 systems.

Outputs:
  processed/regional_waits_l2.csv      — elective wait weeks per system_code
  processed/regional_footprint_l2.csv  — unique pop / hospitals / beds per system_code

Wait tiers (metric column):
  1) GBR rows copied from uk_rtt_regional.csv (nation/England official clocks)
  2) OECD countries: national elective median (days→weeks) × L1 regional shape
  3) Other countries: L1 regional shape preserved; wait_layer stays informative via
     metric=l1_regional_synthetic (no false L2 claim) OR optional external anchors
     from national_wait_anchors_l2.csv when present

Footprints:
  Re-allocate each country's L1 hospital + population totals using geography zone
  weights (area_type prior × stable zone hash) so no two sister sites share the
  same identical Metropolitan/Urban/Mixed/Rural template. Labeled illustrative L2.
"""

from __future__ import annotations

import csv
import hashlib
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
HEALTH = REPO / "datasets" / "health"
PROCESSED = ROOT / "processed"

AREA_PRIOR = {
    "Metropolitan": 1.00,
    "Urban": 0.72,
    "Mixed": 0.48,
    "Rural": 0.28,
}


def _read(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        return []
    with path.open(encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def _write(path: Path, rows: list[dict[str, object]], fieldnames: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=fieldnames)
        w.writeheader()
        for row in rows:
            w.writerow({k: row.get(k, "") for k in fieldnames})


def _f(row: dict[str, str], key: str, default: float = 0.0) -> float:
    try:
        return float(row.get(key) or default)
    except (TypeError, ValueError):
        return default


def _zone_weight(area_type: str, zone_name: str, system_code: str) -> float:
    prior = AREA_PRIOR.get((area_type or "").strip(), 0.5)
    digest = hashlib.sha256(f"{system_code}|{zone_name}".encode()).hexdigest()
    # Stable 0..1 from hash → ±18% spread so sister Metro slots never match.
    jitter = 0.82 + (int(digest[:8], 16) / 0xFFFFFFFF) * 0.36
    return max(0.05, prior * jitter)


def oecd_national_weeks() -> dict[str, dict[str, object]]:
    rows = _read(PROCESSED / "oecd_waiting_times_extract.csv")
    by: dict[str, dict[int, list[float]]] = defaultdict(lambda: defaultdict(list))
    for row in rows:
        if row.get("measure_code") != "WAIT_MEDIAN" or row.get("unit_code") != "D":
            continue
        iso = (row.get("iso3") or "").upper()
        if not iso:
            continue
        year = int(float(row.get("year") or 0))
        by[iso][year].append(_f(row, "value"))
    out: dict[str, dict[str, object]] = {}
    for iso, years in by.items():
        year = max(years)
        days = sum(years[year]) / len(years[year])
        out[iso] = {
            "weeks": round(days / 7.0, 2),
            "days": round(days, 1),
            "year": year,
            "source": "OECD Health Statistics / DF_WAITING median days (proc avg) → weeks",
            "url": "https://data-explorer.oecd.org/",
            "metric": "oecd_national_calibrated_l1_shape",
        }
    return out


def external_anchors() -> dict[str, dict[str, object]]:
    """Optional cited national anchors for countries missing OECD wait series."""
    rows = _read(PROCESSED / "national_wait_anchors_l2.csv")
    out: dict[str, dict[str, object]] = {}
    for row in rows:
        iso = (row.get("iso3") or "").upper()
        raw = (row.get("wait_weeks") or "").strip()
        if not iso or not raw:
            continue
        out[iso] = {
            "weeks": float(raw),
            "year": (row.get("period") or "").strip(),
            "source": (row.get("source") or "").strip(),
            "url": (row.get("url") or "").strip(),
            "metric": (row.get("metric") or "national_anchor_calibrated_l1_shape").strip(),
        }
    return out


def main() -> None:
    countries = {r["country_id"]: r for r in _read(HEALTH / "country.csv")}
    systems = _read(HEALTH / "health_system.csv")
    facts = _read(HEALTH / "fact_health_performance.csv")
    dates = {r["date_id"]: r for r in _read(HEALTH / "date.csv")}
    geography = {
        (r.get("system_code") or "").upper(): r for r in _read(PROCESSED / "region_geography_l2.csv")
    }
    uk_regional = {
        (r.get("system_code") or "").upper(): r for r in _read(PROCESSED / "uk_rtt_regional.csv")
    }
    oecd = oecd_national_weeks()
    anchors = external_anchors()

    # L1 2024 regional mean waits
    waits_2024: dict[str, list[float]] = defaultdict(list)
    for fact in facts:
        did = fact.get("date_id")
        year = int(float(dates.get(did, {}).get("year") or 0))
        if year != 2024:
            continue
        waits_2024[fact["system_id"]].append(_f(fact, "elective_wait_weeks"))

    systems_by_country: dict[str, list[dict[str, str]]] = defaultdict(list)
    for system in systems:
        systems_by_country[system["country_id"]].append(system)

    wait_rows: list[dict[str, object]] = []
    footprint_rows: list[dict[str, object]] = []

    for cid, country_systems in systems_by_country.items():
        country = countries[cid]
        iso = country["iso3"].upper()
        # Country L1 wait mean (systems with 2024 facts)
        l1_means: dict[str, float] = {}
        for system in country_systems:
            vals = waits_2024.get(system["system_id"]) or []
            if vals:
                l1_means[system["system_code"].upper()] = sum(vals) / len(vals)
        country_mean = (sum(l1_means.values()) / len(l1_means)) if l1_means else 0.0

        # Footprint totals from L1
        total_pop = sum(_f(s, "population_thousands") for s in country_systems) or 1.0
        total_hosp = sum(_f(s, "hospitals_count") for s in country_systems) or float(len(country_systems))
        # Prefer country.csv population when present (millions → thousands)
        cpop_m = _f(country, "population_millions")
        if cpop_m > 0:
            total_pop = cpop_m * 1000.0

        weights: dict[str, float] = {}
        for system in country_systems:
            code = system["system_code"].upper()
            geo = geography.get(code) or {}
            weights[code] = _zone_weight(
                system.get("area_type") or geo.get("area_type_l1") or "",
                geo.get("zone_name") or system.get("system_name") or code,
                code,
            )
        wsum = sum(weights.values()) or 1.0

        # National wait anchor: cited national file wins over OECD procedure averages.
        anchor = None
        if iso != "GBR" and iso in anchors:
            anchor = anchors[iso]
        elif iso != "GBR" and iso in oecd:
            anchor = oecd[iso]

        for system in country_systems:
            code = system["system_code"].upper()
            geo = geography.get(code) or {}
            zone = geo.get("zone_name") or system.get("system_name") or code
            share = weights[code] / wsum
            pop = round(total_pop * share, 1)
            hosps = max(1, int(round(total_hosp * share)))
            # Beds ≈ 40 per hospital as L1 rough intensity, unique via hospital count
            beds = max(20, hosps * 40)

            footprint_rows.append(
                {
                    "system_code": code,
                    "iso3": iso,
                    "zone_name": zone,
                    "population_thousands": pop,
                    "hospitals_count": hosps,
                    "bed_count": beds,
                    "share": round(share, 6),
                    "layer": "L2",
                    "metric": "geography_weighted_footprint",
                    "source": "L1 country totals reallocated by L2 zone weights (area_type prior × stable zone hash)",
                    "url": geo.get("url") or "",
                    "notes": "Breaks Track-1 identical Metropolitan/Urban/Mixed/Rural templates. Illustrative until census shares replace weights.",
                }
            )

            # --- waits ---
            if iso == "GBR" and code in uk_regional:
                uk = uk_regional[code]
                wait_rows.append(
                    {
                        "system_code": code,
                        "iso3": iso,
                        "zone_name": uk.get("zone_name") or zone,
                        "median_wait_weeks": uk.get("median_wait_weeks"),
                        "pathways": uk.get("pathways") or "",
                        "period": uk.get("period") or "",
                        "layer": uk.get("layer") or "L2",
                        "metric": uk.get("metric") or "uk_official",
                        "source": uk.get("source") or "",
                        "url": uk.get("url") or "",
                        "notes": uk.get("notes") or "",
                    }
                )
                continue

            l1 = l1_means.get(code)
            if l1 is None:
                continue
            if anchor and country_mean > 0:
                calibrated = round(float(anchor["weeks"]) * (l1 / country_mean), 2)
                # Keep demo-readable bounds
                calibrated = max(3.0, min(120.0, calibrated))
                wait_rows.append(
                    {
                        "system_code": code,
                        "iso3": iso,
                        "zone_name": zone,
                        "median_wait_weeks": calibrated,
                        "pathways": "",
                        "period": str(anchor.get("year") or ""),
                        "layer": "L2",
                        "metric": anchor["metric"],
                        "source": str(anchor["source"]),
                        "url": str(anchor.get("url") or ""),
                        "notes": (
                            f"National anchor {anchor['weeks']}w × L1 regional shape "
                            f"({l1:.2f} / country mean {country_mean:.2f}). Not observed regional waits."
                        ),
                    }
                )
            else:
                # No external national wait — keep L1 value but still emit a row so
                # footprint overlays apply; layer L1 to stay honest.
                wait_rows.append(
                    {
                        "system_code": code,
                        "iso3": iso,
                        "zone_name": zone,
                        "median_wait_weeks": round(l1, 2),
                        "pathways": "",
                        "period": "2024",
                        "layer": "L1",
                        "metric": "l1_regional_synthetic",
                        "source": "10Alytics synthetic Track 1 fact_health_performance (2018–2024)",
                        "url": "",
                        "notes": "No OECD/national elective wait anchor yet; L1 regional wait retained. Footprint still L2-unique.",
                    }
                )

    wait_rows.sort(key=lambda r: (str(r["iso3"]), str(r["system_code"])))
    footprint_rows.sort(key=lambda r: (str(r["iso3"]), str(r["system_code"])))

    _write(
        PROCESSED / "regional_waits_l2.csv",
        wait_rows,
        [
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
        ],
    )
    _write(
        PROCESSED / "regional_footprint_l2.csv",
        footprint_rows,
        [
            "system_code",
            "iso3",
            "zone_name",
            "population_thousands",
            "hospitals_count",
            "bed_count",
            "share",
            "layer",
            "metric",
            "source",
            "url",
            "notes",
        ],
    )

    # Summary
    from collections import Counter

    layers = Counter(str(r["layer"]) for r in wait_rows)
    metrics = Counter(str(r["metric"]) for r in wait_rows)
    print(f"Wrote {PROCESSED / 'regional_waits_l2.csv'} ({len(wait_rows)} rows) layers={dict(layers)}")
    print(f"  metrics={dict(metrics)}")
    print(f"Wrote {PROCESSED / 'regional_footprint_l2.csv'} ({len(footprint_rows)} rows)")

    # Prove footprints no longer cycle in 4 identical values for USA
    usa = [r for r in footprint_rows if r["iso3"] == "USA"]
    print("USA unique hospital counts:", len({r["hospitals_count"] for r in usa}), "of", len(usa))


if __name__ == "__main__":
    main()
