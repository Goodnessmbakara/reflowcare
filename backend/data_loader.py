"""Load L1 synthetic CSVs + L2 assumptions/processed extracts. Causal Q4 workforce forward-fill (Trap 1)."""

from __future__ import annotations

import csv
import json
from functools import lru_cache
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
HEALTH = ROOT / "datasets" / "health"
ENRICH = ROOT / "datasets" / "enrichment"
PROCESSED = ENRICH / "processed"


def _read_csv(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        return []
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def _f(row: dict[str, str] | None, key: str, default: float = 0.0) -> float:
    if not row:
        return default
    try:
        return float(row.get(key) or default)
    except (TypeError, ValueError):
        return default


def _i(row: dict[str, str] | None, key: str, default: int = 0) -> int:
    if not row:
        return default
    try:
        return int(float(row.get(key) or default))
    except (TypeError, ValueError):
        return default


@lru_cache(maxsize=1)
def load_assumptions() -> dict[str, Any]:
    path = ENRICH / "assumptions.json"
    if not path.exists():
        return {
            "bed_day_gbp": 562.0,
            "kit_value": 850.0,
            "kwh_per_bed_day": 40.0,
            "liters_per_bed_day": 400.0,
            "waste_kg_per_bed_day": 4.5,
            "incineration_fee": 750.0,
        }
    raw = json.loads(path.read_text())
    uc = raw.get("unit_costs", {})
    eco = raw.get("eco_intensity_per_acute_bed_day", {})
    return {
        "bed_day_gbp": float(uc.get("bed_day_gbp", {}).get("value", 562)),
        "kit_value": float(uc.get("surgical_kit_value_gbp", {}).get("value", 850)),
        "kwh_per_bed_day": float(eco.get("electricity_kwh", {}).get("default", 40)),
        "liters_per_bed_day": float(eco.get("water_liters", {}).get("default", 400)),
        "waste_kg_per_bed_day": float(eco.get("clinical_waste_kg", {}).get("default", 4.5)),
        "incineration_fee": float(uc.get("incineration_fee_gbp_per_tonne", {}).get("value", 750)),
        "co2e_kg_per_bed_day": float(eco.get("co2e_kg", {}).get("default", 42)),
        "co2e_kg_per_rescued_kg": 2.8,
        "raw": raw,
    }


@lru_cache(maxsize=1)
def load_processed() -> dict[str, Any]:
    """Load cited L2 extracts from datasets/enrichment/processed/ (default offline layer)."""
    uk_rows = _read_csv(PROCESSED / "uk_rtt_latest.csv")
    uk_regional_rows = _read_csv(PROCESSED / "uk_rtt_regional.csv")
    regional_wait_rows = _read_csv(PROCESSED / "regional_waits_l2.csv")
    footprint_rows = _read_csv(PROCESSED / "regional_footprint_l2.csv")
    who_rows = _read_csv(PROCESSED / "who_workforce_density.csv")
    oecd_rows = _read_csv(PROCESSED / "oecd_waiting_times_extract.csv")
    nhsbsa_rows = _read_csv(PROCESSED / "nhsbsa_hospital_medicines_extract.csv")
    nhsbsa_monthly_rows = _read_csv(PROCESSED / "nhsbsa_hospital_medicines_monthly.csv")
    geography_rows = _read_csv(PROCESSED / "region_geography_l2.csv")

    uk_rtt: dict[str, Any] = {"available": bool(uk_rows), "metrics": {}}
    for row in uk_rows:
        metric = (row.get("metric") or "").strip()
        if not metric:
            continue
        uk_rtt["metrics"][metric] = _f(row, "value")
        uk_rtt.setdefault("period", row.get("period"))
        uk_rtt.setdefault("source", row.get("source"))
        uk_rtt.setdefault("url", row.get("url"))
        uk_rtt["iso3"] = (row.get("iso3") or "GBR").upper()

    def _wait_row(row: dict[str, str]) -> dict[str, Any] | None:
        code = (row.get("system_code") or "").strip().upper()
        raw_median = (row.get("median_wait_weeks") or "").strip()
        if not code or not raw_median:
            return None
        return {
            "system_code": code,
            "iso3": (row.get("iso3") or "").strip().upper(),
            "zone_name": (row.get("zone_name") or "").strip(),
            "median_wait_weeks": _f(row, "median_wait_weeks"),
            "pathways": int(_f(row, "pathways") or 0),
            "period": (row.get("period") or "").strip(),
            "layer": (row.get("layer") or "L2").strip().upper() or "L2",
            "metric": (row.get("metric") or "").strip(),
            "source": (row.get("source") or "").strip(),
            "url": (row.get("url") or "").strip(),
            "notes": (row.get("notes") or "").strip(),
        }

    uk_rtt_regional: dict[str, dict[str, Any]] = {}
    for row in uk_regional_rows:
        parsed = _wait_row(row)
        if parsed:
            uk_rtt_regional[parsed["system_code"]] = parsed

    # Global waits: prefer file rows; GBR official uk_rtt_regional still wins in engine merge.
    regional_waits_l2: dict[str, dict[str, Any]] = {}
    for row in regional_wait_rows:
        parsed = _wait_row(row)
        if parsed:
            regional_waits_l2[parsed["system_code"]] = parsed

    regional_footprint_l2: dict[str, dict[str, Any]] = {}
    for row in footprint_rows:
        code = (row.get("system_code") or "").strip().upper()
        if not code:
            continue
        regional_footprint_l2[code] = {
            "system_code": code,
            "iso3": (row.get("iso3") or "").strip().upper(),
            "zone_name": (row.get("zone_name") or "").strip(),
            "population_thousands": _f(row, "population_thousands"),
            "hospitals_count": int(_f(row, "hospitals_count") or 0),
            "bed_count": int(_f(row, "bed_count") or 0),
            "share": _f(row, "share"),
            "layer": (row.get("layer") or "L2").strip().upper() or "L2",
            "metric": (row.get("metric") or "").strip(),
            "source": (row.get("source") or "").strip(),
            "url": (row.get("url") or "").strip(),
            "notes": (row.get("notes") or "").strip(),
        }

    who_by_iso3 = {
        (row.get("iso3") or "").upper(): {
            "iso3": (row.get("iso3") or "").upper(),
            "country_name": row.get("country_name"),
            "doctors_per_1000": _f(row, "doctors_per_1000"),
            "nurses_per_1000": _f(row, "nurses_per_1000"),
            "physicians_year": row.get("physicians_year"),
            "nursing_year": row.get("nursing_year"),
            "source": row.get("source"),
        }
        for row in who_rows
        if row.get("iso3")
    }

    nhsbsa: dict[str, Any] = {
        "available": bool(nhsbsa_rows),
        "rows": len(nhsbsa_rows),
        "monthly_rows": len(nhsbsa_monthly_rows),
        "medicine_queries": sorted(
            {
                (row.get("medicine_query") or "").strip()
                for row in nhsbsa_rows
                if (row.get("medicine_query") or "").strip()
            }
        ),
        "period_from": None,
        "period_to": None,
        "products": [],
    }
    for row in nhsbsa_rows:
        period_from = (row.get("period_from") or "").strip()
        period_to = (row.get("period_to") or "").strip()
        if period_from and (not nhsbsa["period_from"] or period_from < nhsbsa["period_from"]):
            nhsbsa["period_from"] = period_from
        if period_to and (not nhsbsa["period_to"] or period_to > nhsbsa["period_to"]):
            nhsbsa["period_to"] = period_to
        product = (row.get("product_name") or "").strip()
        if product:
            nhsbsa["products"].append(
                {
                    "medicine_query": row.get("medicine_query"),
                    "product_name": product,
                    "quantity": _f(row, "quantity"),
                    "unit": row.get("unit"),
                    "trusts": int(_f(row, "trusts")),
                    "indicative_cost_gbp": _f(row, "indicative_cost_gbp"),
                }
            )

    geography_by_code = {
        (row.get("system_code") or "").strip().upper(): {
            "system_code": (row.get("system_code") or "").strip().upper(),
            "iso3": (row.get("iso3") or "").strip().upper(),
            "layer": (row.get("layer") or "L2").strip().upper() or "L2",
            "zone_name": (row.get("zone_name") or "").strip(),
            "zone_code": (row.get("zone_code") or "").strip(),
            "label": (row.get("label") or "").strip(),
            "framework": (row.get("framework") or "").strip(),
            "mapping_note": (row.get("mapping_note") or "").strip(),
            "note": (row.get("note") or "").strip(),
            "source": (row.get("source") or "").strip(),
            "url": (row.get("url") or "").strip(),
        }
        for row in geography_rows
        if (row.get("system_code") or "").strip()
    }

    return {
        "uk_rtt": uk_rtt,
        "uk_rtt_regional": uk_rtt_regional,
        "regional_waits_l2": regional_waits_l2,
        "regional_footprint_l2": regional_footprint_l2,
        "who_workforce_by_iso3": who_by_iso3,
        "oecd_wait_rows": len(oecd_rows),
        "nhsbsa": nhsbsa,
        "geography_by_code": geography_by_code,
        "geography_rows": len(geography_by_code),
        "sources": {
            "uk_rtt": "datasets/enrichment/processed/uk_rtt_latest.csv",
            "uk_rtt_regional": "datasets/enrichment/processed/uk_rtt_regional.csv",
            "regional_waits_l2": "datasets/enrichment/processed/regional_waits_l2.csv",
            "regional_footprint_l2": "datasets/enrichment/processed/regional_footprint_l2.csv",
            "who": "datasets/enrichment/processed/who_workforce_density.csv",
            "oecd": "datasets/enrichment/processed/oecd_waiting_times_extract.csv",
            "nhsbsa": "datasets/enrichment/processed/nhsbsa_hospital_medicines_extract.csv",
            "nhsbsa_monthly": "datasets/enrichment/processed/nhsbsa_hospital_medicines_monthly.csv",
            "geography": "datasets/enrichment/processed/region_geography_l2.csv",
        },
    }


@lru_cache(maxsize=1)
def load_bundle() -> dict[str, Any]:
    countries = _read_csv(HEALTH / "country.csv")
    dates = _read_csv(HEALTH / "date.csv")
    systems = _read_csv(HEALTH / "health_system.csv")
    facts = _read_csv(HEALTH / "fact_health_performance.csv")
    workforce = _read_csv(HEALTH / "workforce.csv")
    processed = load_processed()

    country_by_id = {r["country_id"]: r for r in countries}
    country_by_iso3 = {r["iso3"]: r for r in countries}
    date_by_id = {_i(r, "date_id"): r for r in dates}
    system_by_id = {r["system_id"]: r for r in systems}

    # Workforce only on Q4 date_ids — index for causal fill
    wf_by_system_date: dict[tuple[str, int], dict[str, str]] = {}
    for w in workforce:
        wf_by_system_date[(w["system_id"], _i(w, "date_id"))] = w

    q4_ids = sorted({_i(d, "date_id") for d in dates if _i(d, "quarter") == 4})

    # Attach workforce via causal forward-fill from last Q4 <= date_id
    enriched_facts: list[dict[str, Any]] = []
    for fact in facts:
        sid = fact["system_id"]
        did = _i(fact, "date_id")
        wf = None
        for q4 in reversed(q4_ids):
            if q4 <= did and (sid, q4) in wf_by_system_date:
                wf = wf_by_system_date[(sid, q4)]
                break
        row: dict[str, Any] = {
            **fact,
            "date_id": did,
            "year": _i(date_by_id.get(did, {}), "year"),
            "quarter": _i(date_by_id.get(did, {}), "quarter"),
            "year_quarter": date_by_id.get(did, {}).get("year_quarter", ""),
            "elective_wait_weeks": _f(fact, "elective_wait_weeks"),
            "ed_4hr_pct": _f(fact, "ed_4hr_pct"),
            "avg_length_of_stay_days": _f(fact, "avg_length_of_stay_days"),
            "beds_per_1000": _f(fact, "beds_per_1000"),
            "icu_occupancy_pct": _f(fact, "icu_occupancy_pct"),
            "readmission_30d_pct": _f(fact, "readmission_30d_pct"),
            "health_spend_per_capita_usd": _f(fact, "health_spend_per_capita_usd"),
            "vacancy_rate_pct": _f(wf, "vacancy_rate_pct") if wf else None,
            "burnout_index": _f(wf, "burnout_index") if wf else None,
            "international_recruit_pct": _f(wf, "international_recruit_pct") if wf else None,
            "workforce_filled_from_q4": _i(wf, "date_id") if wf else None,
        }
        enriched_facts.append(row)

    # Trap 1 stats
    inner_join_kept = sum(1 for f in facts if (f["system_id"], _i(f, "date_id")) in wf_by_system_date)
    trap1 = {
        "perf_rows": len(facts),
        "workforce_rows": len(workforce),
        "inner_join_kept": inner_join_kept,
        "inner_join_dropped": len(facts) - inner_join_kept,
        "drop_pct": round(100 * (len(facts) - inner_join_kept) / max(len(facts), 1), 1),
        "causal_fill_coverage_pct": round(
            100 * sum(1 for r in enriched_facts if r["burnout_index"] is not None) / max(len(enriched_facts), 1),
            1,
        ),
    }

    return {
        "countries": countries,
        "country_by_id": country_by_id,
        "country_by_iso3": country_by_iso3,
        "dates": dates,
        "date_by_id": date_by_id,
        "systems": systems,
        "system_by_id": system_by_id,
        "facts": enriched_facts,
        "workforce": workforce,
        "trap1": trap1,
        "assumptions": load_assumptions(),
        "processed": processed,
    }


def clear_cache() -> None:
    load_bundle.cache_clear()
    load_assumptions.cache_clear()
    load_processed.cache_clear()
