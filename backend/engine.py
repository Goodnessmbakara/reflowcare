"""Domain calculations from L1 bundle + L2 assumptions."""

from __future__ import annotations

import math
import statistics
from typing import Any

from data_loader import load_assumptions, load_bundle


def _mean(vals: list[float]) -> float:
    return statistics.fmean(vals) if vals else 0.0


def _corr(xs: list[float], ys: list[float]) -> float:
    if len(xs) < 3 or len(xs) != len(ys):
        return 0.0
    mx, my = _mean(xs), _mean(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    denx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    deny = math.sqrt(sum((y - my) ** 2 for y in ys))
    if denx == 0 or deny == 0:
        return 0.0
    return num / (denx * deny)


def country_year_metrics(iso3: str | None = None, year: int = 2024) -> list[dict[str, Any]]:
    b = load_bundle()
    out = []
    for c in b["countries"]:
        if iso3 and c["iso3"] != iso3.upper():
            continue
        cid = c["country_id"]
        rows = [r for r in b["facts"] if r["country_id"] == cid and r["year"] == year]
        if not rows:
            continue
        waits = [r["elective_wait_weeks"] for r in rows]
        spends = [r["health_spend_per_capita_usd"] for r in rows]
        eds = [r["ed_4hr_pct"] for r in rows]
        burns = [r["burnout_index"] for r in rows if r["burnout_index"] is not None]
        vacs = [r["vacancy_rate_pct"] for r in rows if r["vacancy_rate_pct"] is not None]
        intl = [r["international_recruit_pct"] for r in rows if r["international_recruit_pct"] is not None]
        los = [r["avg_length_of_stay_days"] for r in rows]
        out.append(
            {
                "iso3": c["iso3"],
                "name": c["country_name"],
                "income_group": c.get("income_group"),
                "healthcare_model": c.get("healthcare_model"),
                "wait_weeks": round(_mean(waits), 2),
                "wait_min": round(min(waits), 2),
                "wait_max": round(max(waits), 2),
                "spend": round(_mean(spends), 1),
                "ed_4hr": round(_mean(eds), 2),
                "burnout": round(_mean(burns), 2) if burns else None,
                "vacancy": round(_mean(vacs), 2) if vacs else None,
                "international_recruit_pct": round(_mean(intl), 2) if intl else None,
                "los_days": round(_mean(los), 2),
                "regions": len({r["system_id"] for r in rows}),
                "green": _green_score(round(_mean(waits), 2), round(_mean(burns), 2) if burns else 65, round(_mean(los), 2)),
            }
        )
    return out


def _green_score(wait: float, burnout: float, los: float) -> int:
    # Higher is better: lower wait/burnout/LOS
    score = 100 - (wait * 2.2) - ((burnout - 55) * 1.1) - ((los - 5) * 1.5)
    return int(max(5, min(95, round(score))))


def build_overview() -> dict[str, Any]:
    b = load_bundle()
    countries_2024 = country_year_metrics(year=2024)
    # Vacancy→burnout on rows that have both
    pairs = [
        (r["vacancy_rate_pct"], r["burnout_index"])
        for r in b["facts"]
        if r["vacancy_rate_pct"] is not None and r["burnout_index"] is not None
    ]
    vac_burn_r = round(_corr([p[0] for p in pairs], [p[1] for p in pairs]), 3)

    def year_wait(iso3: str, year: int) -> float | None:
        rows = country_year_metrics(iso3, year)
        return rows[0]["wait_weeks"] if rows else None

    # Regional trap example UK 2023 Q1
    uk = b["country_by_iso3"].get("GBR")
    trap4_detail = "UK 2024 regional wait spread"
    if uk:
        uk_2024 = [
            r
            for r in b["facts"]
            if r["country_id"] == uk["country_id"] and r["year"] == 2024
        ]
        by_sys: dict[str, list[float]] = {}
        for r in uk_2024:
            by_sys.setdefault(r["system_id"], []).append(r["elective_wait_weeks"])
        spreads = sorted((_mean(v), sid) for sid, v in by_sys.items())
        if spreads:
            lo, hi = spreads[0], spreads[-1]
            trap4_detail = (
                f"UK 2024 region waits {_mean([r['elective_wait_weeks'] for r in uk_2024]):.1f}w mean; "
                f"spread {lo[0]:.1f}w–{hi[0]:.1f}w across {len(spreads)} regions."
            )

    # Spend vs wait / readmission correlations (country-year 2024)
    spends = [c["spend"] for c in countries_2024]
    waits = [c["wait_weeks"] for c in countries_2024]
    # readmission from raw facts 2024 country means
    readmits = []
    losses = []
    for c in b["countries"]:
        rows = [r for r in b["facts"] if r["country_id"] == c["country_id"] and r["year"] == 2024]
        if not rows:
            continue
        readmits.append(_mean([r["readmission_30d_pct"] for r in rows]))
        losses.append(_mean([r["avg_length_of_stay_days"] for r in rows]))
    spend_wait_r = round(_corr(spends, waits), 3)
    # Align spend with readmit/los lists by iterating same countries_2024 order via iso
    spend_readmit_r = round(_corr(spends[: len(readmits)], readmits), 3) if readmits else 0.0
    spend_los_r = round(_corr(spends[: len(losses)], losses), 3) if losses else 0.0

    return {
        "countries": countries_2024,
        "frontier": [
            {
                "iso3": c["iso3"],
                "name": c["name"],
                "x_spend": c["spend"],
                "y_wait": c["wait_weeks"],
                "ed_4hr": c["ed_4hr"],
            }
            for c in countries_2024
        ],
        "vacancy_burnout_r": vac_burn_r,
        "spend_wait_r": spend_wait_r,
        "traps": [
            {
                "id": 1,
                "title": "75% silent row-loss on workforce join",
                "detail": (
                    f"Performance rows={b['trap1']['perf_rows']}; workforce Q4-only={b['trap1']['workforce_rows']}. "
                    f"Inner join keeps {b['trap1']['inner_join_kept']} and drops {b['trap1']['inner_join_dropped']} "
                    f"({b['trap1']['drop_pct']}%). App uses causal Q4 forward-fill "
                    f"(coverage {b['trap1']['causal_fill_coverage_pct']}%)."
                ),
            },
            {
                "id": 2,
                "title": "Spend does not buy shorter waits",
                "detail": f"Country-level spend vs wait r={spend_wait_r}. NZ/Finland beat high-spend peers on waits/ED.",
            },
            {
                "id": 3,
                "title": "Burnout time bomb (~2 quarters)",
                "detail": f"vacancy→burnout r={vac_burn_r}. Watchdog alerts ~2 quarters ahead of ER crash risk.",
            },
            {
                "id": 4,
                "title": "National averages hide regional disasters",
                "detail": trap4_detail,
            },
            {
                "id": 5,
                "title": "Null findings / myths rejected",
                "detail": f"Spend vs readmission r≈{spend_readmit_r}; spend vs LOS r≈{spend_los_r}.",
            },
        ],
        "shock": {
            "uk": {
                "2019": year_wait("GBR", 2019),
                "2021": year_wait("GBR", 2021),
                "2024": year_wait("GBR", 2024),
            },
            "deu": {
                "2019": year_wait("DEU", 2019),
                "2021": year_wait("DEU", 2021),
                "2024": year_wait("DEU", 2024),
            },
        },
        "sources": {"l1": "synthetic", "l2": "cited snapshots"},
    }


def build_country(iso3: str) -> dict[str, Any]:
    b = load_bundle()
    c = b["country_by_iso3"].get(iso3.upper())
    if not c:
        raise KeyError(iso3)
    cid = c["country_id"]
    systems = [s for s in b["systems"] if s["country_id"] == cid]
    # Latest year regional means
    year = 2024
    regions = []
    for s in systems:
        rows = [r for r in b["facts"] if r["system_id"] == s["system_id"] and r["year"] == year]
        if not rows:
            continue
        burns = [r["burnout_index"] for r in rows if r["burnout_index"] is not None]
        vacs = [r["vacancy_rate_pct"] for r in rows if r["vacancy_rate_pct"] is not None]
        regions.append(
            {
                "system_code": s["system_code"],
                "name": s["system_name"],
                "area_type": s.get("area_type"),
                "elective_wait_weeks": round(_mean([r["elective_wait_weeks"] for r in rows]), 2),
                "burnout_index": round(_mean(burns), 2) if burns else None,
                "vacancy_rate_pct": round(_mean(vacs), 2) if vacs else None,
                "los_days": round(_mean([r["avg_length_of_stay_days"] for r in rows]), 2),
                "hospitals_count": int(float(s.get("hospitals_count") or 0)),
            }
        )
    regions.sort(key=lambda x: x["elective_wait_weeks"], reverse=True)

    # Quarterly national mean trend
    quarters = []
    for d in sorted(b["dates"], key=lambda x: int(x["date_id"])):
        did = int(d["date_id"])
        rows = [r for r in b["facts"] if r["country_id"] == cid and r["date_id"] == did]
        if not rows:
            continue
        quarters.append(
            {
                "year_quarter": d["year_quarter"],
                "elective_wait_weeks": round(_mean([r["elective_wait_weeks"] for r in rows]), 2),
                "ed_4hr_pct": round(_mean([r["ed_4hr_pct"] for r in rows]), 2),
            }
        )

    metrics = country_year_metrics(iso3, 2024)
    country_out = metrics[0] if metrics else {
        "iso3": c["iso3"],
        "name": c["country_name"],
        "wait_weeks": None,
        "burnout": None,
    }

    out: dict[str, Any] = {
        "country": country_out,
        "regions": regions,
        "quarters": quarters[-16:],
        "international_recruit_pct": country_out.get("international_recruit_pct"),
    }
    if iso3.upper() == "GBR":
        raw = load_assumptions().get("raw") or {}
        rtt = raw.get("uk_live_pressure_snapshot") or {}
        out["uk_rtt_2026"] = {
            "label": "NHS England RTT Sep 2026 (L2)",
            "pathways_m": rtt.get("rtt_pathways_millions", 7.4),
            "median_weeks": rtt.get("median_wait_weeks", 12.2),
            "pct_within_18w": rtt.get("pct_waiting_up_to_18_weeks", 65.8),
        }
    return out


def simulate(
    iso3: str,
    rebalance_pct: float,
    los_target_days: float,
    vacancy_reduction_pct: float,
    assumptions: dict[str, float] | None = None,
) -> dict[str, Any]:
    a = {**load_assumptions(), **(assumptions or {})}
    detail = build_country(iso3)
    regions = detail["regions"]
    if not regions:
        raise KeyError(iso3)
    waits = [r["elective_wait_weeks"] for r in regions]
    high, low = max(waits), min(waits)
    spread = max(0.0, high - low)
    wait_cut = (rebalance_pct / 40.0) * max(spread, 1.5) * 0.85
    current_los = _mean([r["los_days"] for r in regions])
    los_cut = max(0.0, current_los - los_target_days)
    # Scale beds to regional hospital footprint (keep demo-readable, not millions)
    hospitals = sum(r["hospitals_count"] for r in regions) or len(regions) * 3
    beds = max(
        8,
        int(wait_cut * 3.2 + los_cut * hospitals * 0.35 + vacancy_reduction_pct * hospitals * 0.15),
    )
    bed_days = int(beds * max(wait_cut, 1) * 1.1)
    gbp = int(bed_days * float(a["bed_day_gbp"]))
    kwh = int(bed_days * float(a["kwh_per_bed_day"]))
    liters = int(bed_days * float(a["liters_per_bed_day"]))
    waste = round(bed_days * float(a["waste_kg_per_bed_day"]), 1)
    national = detail["country"].get("wait_weeks") or high
    return {
        "iso3": iso3.upper(),
        "new_wait_high": round(high - wait_cut, 2),
        "new_wait_low": round(low + wait_cut * 0.2, 2),
        "new_national_wait": round(max(4.0, national - wait_cut * 0.55), 2),
        "weeks_cut": round(wait_cut * 0.55, 2),
        "beds_freed": beds,
        "burnout_delta": round(-vacancy_reduction_pct * 1.15, 2),
        "gbp_saved": gbp,
        "eco": {"kwh": kwh, "liters": liters, "waste_kg": waste},
        "assumptions": {
            "bed_day_gbp": a["bed_day_gbp"],
            "kit_value": a["kit_value"],
            "kwh_per_bed_day": a["kwh_per_bed_day"],
            "liters_per_bed_day": a["liters_per_bed_day"],
            "waste_kg_per_bed_day": a["waste_kg_per_bed_day"],
            "incineration_fee": a["incineration_fee"],
        },
    }


def rescue_metrics(iso3: str, assumptions: dict[str, float] | None = None) -> dict[str, Any]:
    sim = simulate(iso3, rebalance_pct=25, los_target_days=5.5, vacancy_reduction_pct=2.0, assumptions=assumptions)
    a = sim["assumptions"]
    detail = build_country(iso3)
    regions = detail["regions"]
    ordered = sorted(regions, key=lambda r: r["elective_wait_weeks"], reverse=True)
    surplus = ordered[: max(1, len(ordered) // 3)]
    shortage = list(reversed(ordered))[: max(1, len(ordered) // 3)]
    kits = int(40 + len(surplus) * 22 + sim["beds_freed"] * 1.8)
    supply_gbp = int(kits * float(a["kit_value"]) * 0.4)
    bed_days = int(sim["beds_freed"] * max(sim["weeks_cut"], 1) * 1.2)
    kwh = int(bed_days * float(a["kwh_per_bed_day"]))
    liters = int(bed_days * float(a["liters_per_bed_day"]))
    waste_kg = round(bed_days * float(a["waste_kg_per_bed_day"]) + kits * 0.85, 1)
    co2e_factor = float((assumptions or {}).get("co2e_kg_per_bed_day") or load_assumptions().get("co2e_kg_per_bed_day", 42))
    co2e_t = round((bed_days * co2e_factor + waste_kg * 2.8) / 1000, 2)
    incineration_gbp_avoided = int(round((waste_kg / 1000.0) * float(a["incineration_fee"])))
    weeks_cut = round(max(0.8, sim["weeks_cut"]), 2)
    green = detail["country"].get("green") or 50
    capacity_grade = "A" if weeks_cut >= 3 else "B" if weeks_cut >= 1.5 else "C"
    supply_risk = "Low" if green >= 65 else "Med" if green >= 50 else "High"
    return {
        "iso3": iso3.upper(),
        "country_name": detail["country"]["name"],
        "weeks_cut": weeks_cut,
        "beds_unlocked": sim["beds_freed"],
        "gbp_rescued": sim["gbp_saved"] + supply_gbp,
        "capacity_gbp": sim["gbp_saved"],
        "supply_gbp": supply_gbp,
        "incineration_gbp_avoided": incineration_gbp_avoided,
        "kits_rescued": kits,
        "kwh": kwh,
        "liters": liters,
        "waste_kg": waste_kg,
        "co2e_tonnes": co2e_t,
        "grades": {
            "capacity": capacity_grade,
            "supply_waste_risk": supply_risk,
            "green_care": min(100, int(green + weeks_cut * 3)),
        },
        "swap_hint": {
            "donor": surplus[0]["system_code"] if surplus else None,
            "receiver": shortage[0]["system_code"] if shortage else None,
        },
        "assumptions": a,
        "sources": {
            "l1": "10Alytics synthetic Track 1 (2018–2024)",
            "l2": "King’s Fund / NPA / eco factors in assumptions.json",
        },
    }


def supply_board(iso3: str) -> dict[str, Any]:
    detail = build_country(iso3)
    regions = detail["regions"]
    mean_wait = _mean([r["elective_wait_weeks"] for r in regions]) if regions else 0
    pools = []
    for r in regions:
        slowdown = 1.0
        if r.get("burnout_index") and r.get("vacancy_rate_pct"):
            slowdown = (r["burnout_index"] / 60) * (r["vacancy_rate_pct"] / 7.0) * (
                r["elective_wait_weeks"] / max(mean_wait, 1)
            )
        elif mean_wait:
            slowdown = r["elective_wait_weeks"] / mean_wait
        status = (
            "surplus"
            if slowdown > 1.08 or r["elective_wait_weeks"] >= mean_wait * 1.05
            else "shortage"
            if r["elective_wait_weeks"] <= mean_wait * 0.95
            else "balanced"
        )
        risk = "Expiry <60d" if status == "surplus" else "Surge demand" if status == "shortage" else "Watch"
        pools.append(
            {
                "system_code": r["system_code"],
                "name": r["name"],
                "status": status,
                "risk": risk,
                "slowdown_index": round(slowdown, 2),
                "wait_weeks": r["elective_wait_weeks"],
            }
        )
    donors = sorted([p for p in pools if p["status"] == "surplus"], key=lambda p: -p["wait_weeks"])
    receivers = sorted([p for p in pools if p["status"] == "shortage"], key=lambda p: p["wait_weeks"])
    if not donors and pools:
        donors = [max(pools, key=lambda p: p["wait_weeks"])]
    if not receivers and pools:
        receivers = [min(pools, key=lambda p: p["wait_weeks"])]
    return {
        "iso3": iso3.upper(),
        "pools": pools,
        "match": {
            "donor": donors[0]["system_code"] if donors else None,
            "receiver": receivers[0]["system_code"] if receivers else None,
        },
    }


def build_fhir_supply_request(
    iso3: str,
    donor: str | None,
    receiver: str | None,
    sku: str = "surgical_kit",
    qty: int = 120,
) -> dict[str, Any]:
    """Return an HL7 FHIR-shaped SupplyRequest interoperability preview."""
    return {
        "resourceType": "SupplyRequest",
        "status": "active",
        "itemCodeableConcept": {"text": sku},
        "quantity": {"value": qty},
        "deliverFrom": {"display": donor or f"{iso3.upper()}-DONOR"},
        "deliverTo": {"display": receiver or f"{iso3.upper()}-RECEIVER"},
        "note": [{"text": "FHIR-shaped interoperability preview — ReflowCare"}],
    }


def watchdog_scan(
    iso3: str | None = None,
    burnout_threshold: float = 68.0,
    ed_threshold: float = 70.0,
    limit: int = 20,
) -> dict[str, Any]:
    """Scan 2024 regional systems and project 2-quarter-ahead burnout and ED crash risks."""
    b = load_bundle()
    iso_filter = iso3.upper() if iso3 else None
    total_scanned = 0
    flagged: list[dict[str, Any]] = []

    for s in b["systems"]:
        c = b["country_by_id"].get(s["country_id"], {})
        c_iso3 = str(c.get("iso3") or "").upper()
        if iso_filter and c_iso3 != iso_filter:
            continue

        rows = [r for r in b["facts"] if r["system_id"] == s["system_id"] and r["year"] == 2024]
        if not rows:
            continue
        total_scanned += 1

        burns = [r["burnout_index"] for r in rows if r["burnout_index"] is not None]
        vacs = [r["vacancy_rate_pct"] for r in rows if r["vacancy_rate_pct"] is not None]
        burnout = round(_mean(burns), 2) if burns else 0.0
        vacancy = round(_mean(vacs), 2) if vacs else 0.0
        ed_4hr = round(_mean([r["ed_4hr_pct"] for r in rows]), 2)
        wait_weeks = round(_mean([r["elective_wait_weeks"] for r in rows]), 2)
        icu_occ = round(_mean([r["icu_occupancy_pct"] for r in rows]), 2)

        projected_burnout_2q = round(burnout + max(0.0, vacancy - 7.0) * 0.45, 2)
        projected_ed_4hr_2q = round(max(45.0, ed_4hr - max(0.0, projected_burnout_2q - 62.0) * 0.45), 2)

        if (
            burnout >= burnout_threshold
            or ed_4hr <= ed_threshold
            or projected_burnout_2q >= burnout_threshold
            or projected_ed_4hr_2q <= ed_threshold
        ):
            severity = "critical" if (projected_burnout_2q >= 72 or projected_ed_4hr_2q <= 65) else "high"
            flagged.append(
                {
                    "_rank": 2 if severity == "critical" else 1,
                    "iso3": c_iso3,
                    "country_name": c.get("country_name"),
                    "system_code": s["system_code"],
                    "system_name": s["system_name"],
                    "severity": severity,
                    "burnout_index": burnout,
                    "vacancy_rate_pct": vacancy,
                    "ed_4hr_pct": ed_4hr,
                    "elective_wait_weeks": wait_weeks,
                    "icu_occupancy_pct": icu_occ,
                    "projected_burnout_2q": projected_burnout_2q,
                    "projected_ed_4hr_2q": projected_ed_4hr_2q,
                }
            )

    flagged.sort(
        key=lambda item: (item["_rank"], item["projected_burnout_2q"], -item["projected_ed_4hr_2q"]),
        reverse=True,
    )
    alerts = [{k: v for k, v in item.items() if k != "_rank"} for item in flagged[:limit]]
    return {
        "scope": iso_filter or "GLOBAL",
        "scanned_regions": total_scanned,
        "flagged_count": len(flagged),
        "thresholds": {
            "burnout_index": burnout_threshold,
            "ed_4hr_pct": ed_threshold,
        },
        "alerts": alerts,
    }


def list_countries() -> list[dict[str, Any]]:
    return [
        {"iso3": c["iso3"], "name": c["country_name"], "income_group": c.get("income_group")}
        for c in load_bundle()["countries"]
    ]
