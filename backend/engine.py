"""Domain calculations from L1 bundle + L2 assumptions / processed extracts."""

from __future__ import annotations

import math
import statistics
from functools import lru_cache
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


def _geography_l2(system_code: str) -> dict[str, Any] | None:
    """Cited L2 zone overlay for a Track-1 system_code (labels only; metrics stay L1)."""
    processed = load_bundle().get("processed") or {}
    geo = (processed.get("geography_by_code") or {}).get(system_code.strip().upper())
    return geo if geo and geo.get("label") else None


def _region_label(country_name: str, area_type: str | None, system_code: str) -> str:
    """Prefer L2 geography zone labels; fall back to L1 area_type product label."""
    geo = _geography_l2(system_code)
    if geo and geo.get("label"):
        return str(geo["label"])
    area = (area_type or "Network").strip()
    suffix = system_code.split("-")[-1] if "-" in system_code else system_code
    country = (country_name or "").strip() or "Hospital"
    return f"{country} {area} · {suffix}"


def _region_geography_fields(system_code: str) -> dict[str, Any]:
    geo = _geography_l2(system_code)
    if not geo:
        return {
            "zone_name": None,
            "zone_code": None,
            "label_layer": "L1",
            "geography_framework": None,
            "geography_source": None,
            "geography_url": None,
            "geography_note": None,
        }
    return {
        "zone_name": geo.get("zone_name"),
        "zone_code": geo.get("zone_code"),
        "label_layer": geo.get("layer") or "L2",
        "geography_framework": geo.get("framework"),
        "geography_source": geo.get("source"),
        "geography_url": geo.get("url"),
        "geography_note": geo.get("mapping_note") or geo.get("note"),
    }


def _uk_rtt_chip() -> dict[str, Any]:
    """Prefer processed/uk_rtt_latest.csv; fall back to assumptions.json snapshot."""
    processed = load_bundle().get("processed") or {}
    uk = processed.get("uk_rtt") or {}
    metrics = uk.get("metrics") or {}
    if metrics:
        period = uk.get("period") or "2026-09"
        return {
            "label": f"NHS England RTT {period} (L2 processed)",
            "pathways_m": metrics.get("rtt_incomplete_pathways_millions", 7.4),
            "median_weeks": metrics.get("median_wait_weeks", 12.2),
            "pct_within_18w": metrics.get("pct_waiting_up_to_18_weeks", 65.8),
            "source": uk.get("source"),
        }
    raw = load_assumptions().get("raw") or {}
    rtt = raw.get("uk_live_pressure_snapshot") or {}
    return {
        "label": "NHS England RTT Sep 2026 (L2)",
        "pathways_m": rtt.get("rtt_pathways_millions", 7.4),
        "median_weeks": rtt.get("median_wait_weeks", 12.2),
        "pct_within_18w": rtt.get("pct_waiting_up_to_18_weeks", 65.8),
    }


def list_systems(iso3: str | None = None) -> list[dict[str, Any]]:
    """Return health systems for sign-in pickers (product labels + L1 codes)."""
    b = load_bundle()
    out: list[dict[str, Any]] = []
    for system in b["systems"]:
        country = b["country_by_id"].get(system["country_id"])
        if not country:
            continue
        code = country.get("iso3", "")
        if iso3 and code.upper() != iso3.upper():
            continue
        hospitals = int(float(system.get("hospitals_count") or 0))
        population = float(system.get("population_thousands") or 0)
        country_name = country.get("country_name") or country.get("name") or code
        area_type = system.get("area_type")
        system_code = system["system_code"]
        geo_fields = _region_geography_fields(system_code)
        out.append(
            {
                "system_id": system["system_id"],
                "system_code": system_code,
                "system_name": system["system_name"],
                "label": _region_label(country_name, area_type, system_code),
                "area_type": area_type,
                "iso3": code,
                "country_name": country_name,
                "hospitals_count": hospitals,
                "population_thousands": population,
                "bed_count": max(50, hospitals * 40),
                **geo_fields,
            }
        )
    out.sort(key=lambda row: (row["iso3"], row["system_code"]))
    return out


def get_system(system_code: str) -> dict[str, Any] | None:
    code = system_code.strip().upper()
    for row in list_systems():
        if row["system_code"].upper() == code:
            return row
    return None


def country_year_metrics(
    iso3: str | None = None,
    year: int = 2024,
    quarter: int | None = None,
) -> list[dict[str, Any]]:
    b = load_bundle()
    out = []
    for c in b["countries"]:
        if iso3 and c["iso3"] != iso3.upper():
            continue
        cid = c["country_id"]
        rows = [
            r
            for r in b["facts"]
            if r["country_id"] == cid
            and r["year"] == year
            and (quarter is None or r["quarter"] == quarter)
        ]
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


def _solve_linear(A: list[list[float]], b_vec: list[float]) -> list[float]:
    n = len(b_vec)
    aug = [row[:] + [b_vec[i]] for i, row in enumerate(A)]
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(aug[r][col]))
        aug[col], aug[piv] = aug[piv], aug[col]
        denom = aug[col][col]
        if abs(denom) < 1e-12:
            continue
        for j in range(col, n + 1):
            aug[col][j] /= denom
        for r in range(n):
            if r == col:
                continue
            factor = aug[r][col]
            if factor == 0:
                continue
            for j in range(col, n + 1):
                aug[r][j] -= factor * aug[col][j]
    return [aug[i][n] for i in range(n)]


def _fit_ridge_t2(
    samples: list[tuple[int, list[float], float]],
    feature_specs: list[tuple[str, str]],
    name: str,
    target_name: str,
    alpha: float = 1.0,
) -> dict[str, Any]:
    train = [(x, y) for yr, x, y in samples if yr <= 2022]
    test = [(x, y) for yr, x, y in samples if yr >= 2023]
    if not train or not test:
        return {
            "name": name,
            "target": target_name,
            "horizon": "t+2 quarters",
            "r2": 0.0,
            "mae": 0.0,
            "n_train": len(train),
            "n_test": len(test),
            "features": [],
        }

    p = len(feature_specs)
    means = [_mean([x[j] for x, _ in train]) for j in range(p)]
    stds = []
    for j in range(p):
        var = _mean([(x[j] - means[j]) ** 2 for x, _ in train])
        stds.append(math.sqrt(var) if var > 1e-12 else 1.0)

    def std_x(x: list[float]) -> list[float]:
        return [(x[j] - means[j]) / stds[j] for j in range(p)]

    y_mean = _mean([y for _, y in train])
    X_tr = [std_x(x) for x, _ in train]
    y_tr = [y - y_mean for _, y in train]

    xtx = [[0.0] * p for _ in range(p)]
    xty = [0.0] * p
    for row, y_val in zip(X_tr, y_tr):
        for i in range(p):
            xty[i] += row[i] * y_val
            for j in range(p):
                xtx[i][j] += row[i] * row[j]
    for i in range(p):
        xtx[i][i] += alpha

    weights = _solve_linear(xtx, xty)
    preds = [y_mean + sum(w * v for w, v in zip(weights, std_x(x))) for x, _ in test]
    y_te = [y for _, y in test]
    y_te_mean = _mean(y_te)
    ss_res = sum((yt - yp) ** 2 for yt, yp in zip(y_te, preds))
    ss_tot = sum((yt - y_te_mean) ** 2 for yt in y_te)
    r2 = round(1.0 - (ss_res / ss_tot), 3) if ss_tot > 1e-12 else 0.0
    mae = round(_mean([abs(yt - yp) for yt, yp in zip(y_te, preds)]), 3)

    abs_sum = sum(abs(w) for w in weights) or 1.0
    feats = [
        {
            "feature": key,
            "label": label,
            "weight": round(w, 3),
            "importance_pct": round(100.0 * abs(w) / abs_sum, 1),
        }
        for (key, label), w in zip(feature_specs, weights)
    ]
    feats.sort(key=lambda f: f["importance_pct"], reverse=True)
    return {
        "name": name,
        "target": target_name,
        "horizon": "t+2 quarters",
        "r2": r2,
        "mae": mae,
        "n_train": len(train),
        "n_test": len(test),
        "features": feats,
    }


@lru_cache(maxsize=1)
def ml_forecast_metrics() -> dict[str, Any]:
    b = load_bundle()
    feature_specs = [
        ("vacancy_rate_pct", "Vacancy rate (%)"),
        ("burnout_index", "Burnout index"),
        ("beds_per_1000", "Beds per 1,000"),
        ("icu_occupancy_pct", "ICU occupancy (%)"),
        ("international_recruit_pct", "Intl recruit (%)"),
    ]
    by_sys_date = {(r["system_id"], r["date_id"]): r for r in b["facts"]}
    wait_samples: list[tuple[int, list[float], float]] = []
    ed_samples: list[tuple[int, list[float], float]] = []

    for r in b["facts"]:
        nxt = by_sys_date.get((r["system_id"], r["date_id"] + 2))
        if not nxt:
            continue
        vals = [r.get(k) for k, _ in feature_specs]
        if any(v is None for v in vals):
            continue
        x = [float(v) for v in vals]
        wait_samples.append((int(r["year"]), x, float(nxt["elective_wait_weeks"])))
        ed_samples.append((int(r["year"]), x, float(nxt["ed_4hr_pct"])))

    return {
        "elective_wait_t2": _fit_ridge_t2(
            wait_samples,
            feature_specs,
            name="Model A — Elective Wait Forecaster",
            target_name="elective_wait_weeks",
        ),
        "ed_4hr_t2": _fit_ridge_t2(
            ed_samples,
            feature_specs,
            name="Model B — ED 4-Hr Crash Forecaster",
            target_name="ed_4hr_pct",
        ),
    }


def build_overview(
    year: int = 2024,
    quarter: int | None = None,
    income_group: str | None = None,
    healthcare_model: str | None = None,
    lite: bool = False,
) -> dict[str, Any]:
    b = load_bundle()
    countries_year = country_year_metrics(year=year, quarter=quarter)
    if income_group:
        countries_year = [c for c in countries_year if c.get("income_group") == income_group]
    if healthcare_model:
        countries_year = [c for c in countries_year if c.get("healthcare_model") == healthcare_model]

    # Vacancy→burnout on rows that have both
    pairs = [
        (r["vacancy_rate_pct"], r["burnout_index"])
        for r in b["facts"]
        if r["vacancy_rate_pct"] is not None and r["burnout_index"] is not None
    ]
    vac_burn_r = round(_corr([p[0] for p in pairs], [p[1] for p in pairs]), 3)

    def year_snapshot(iso3: str, yr: int) -> dict[str, Any] | None:
        rows = country_year_metrics(iso3, yr)
        return rows[0] if rows else None

    # Regional trap example UK 2024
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

    # Spend vs wait / readmission correlations (selected year/filter countries)
    readmit_by_iso: dict[str, float] = {}
    los_by_iso: dict[str, float] = {}
    for c in b["countries"]:
        rows = [
            r
            for r in b["facts"]
            if r["country_id"] == c["country_id"]
            and r["year"] == year
            and (quarter is None or r["quarter"] == quarter)
        ]
        if rows:
            readmit_by_iso[c["iso3"]] = _mean([r["readmission_30d_pct"] for r in rows])
            los_by_iso[c["iso3"]] = _mean([r["avg_length_of_stay_days"] for r in rows])

    spends = [c["spend"] for c in countries_year]
    waits = [c["wait_weeks"] for c in countries_year]
    readmits = [readmit_by_iso[c["iso3"]] for c in countries_year if c["iso3"] in readmit_by_iso]
    losses = [los_by_iso[c["iso3"]] for c in countries_year if c["iso3"] in los_by_iso]
    spend_wait_r = round(_corr(spends, waits), 3)
    spend_readmit_r = round(_corr(spends[: len(readmits)], readmits), 3) if readmits else 0.0
    spend_los_r = round(_corr(spends[: len(losses)], losses), 3) if losses else 0.0

    shock_years = (2019, 2021, 2024)
    uk_shock = {str(y): year_snapshot("GBR", y) for y in shock_years}
    deu_shock = {str(y): year_snapshot("DEU", y) for y in shock_years}

    workforce_talent = sorted(
        [
            {
                "iso3": c["iso3"],
                "name": c["name"],
                "vacancy": c["vacancy"],
                "burnout": c["burnout"],
                "international_recruit_pct": c["international_recruit_pct"],
                "ed_4hr": c["ed_4hr"],
            }
            for c in countries_year
            if c.get("vacancy") is not None
            and c.get("burnout") is not None
            and c.get("international_recruit_pct") is not None
        ],
        key=lambda x: float(x["international_recruit_pct"] or 0),
        reverse=True,
    )

    out: dict[str, Any] = {
        "countries": countries_year,
        "frontier": [
            {
                "iso3": c["iso3"],
                "name": c["name"],
                "income_group": c.get("income_group"),
                "healthcare_model": c.get("healthcare_model"),
                "x_spend": c["spend"],
                "y_wait": c["wait_weeks"],
                "ed_4hr": c["ed_4hr"],
                "burnout": c.get("burnout"),
                "vacancy": c.get("vacancy"),
                "international_recruit_pct": c.get("international_recruit_pct"),
                "los_days": c.get("los_days"),
                "green": c.get("green"),
            }
            for c in countries_year
        ],
        "filters": {
            "years": sorted({int(d["year"]) for d in b["dates"]}),
            "quarters": [1, 2, 3, 4],
            "income_groups": sorted({str(c["income_group"]) for c in b["countries"] if c.get("income_group")}),
            "healthcare_models": sorted(
                {str(c["healthcare_model"]) for c in b["countries"] if c.get("healthcare_model")}
            ),
            "applied": {
                "year": year,
                "quarter": quarter,
                "income_group": income_group,
                "healthcare_model": healthcare_model,
            },
        },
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
            "uk": {k: (v["wait_weeks"] if v else None) for k, v in uk_shock.items()},
            "deu": {k: (v["wait_weeks"] if v else None) for k, v in deu_shock.items()},
        },
        "shock_comparison": [
            {
                "year": int(y),
                "uk_wait": uk_shock[str(y)]["wait_weeks"] if uk_shock[str(y)] else None,
                "deu_wait": deu_shock[str(y)]["wait_weeks"] if deu_shock[str(y)] else None,
                "uk_ed_4hr": uk_shock[str(y)]["ed_4hr"] if uk_shock[str(y)] else None,
                "deu_ed_4hr": deu_shock[str(y)]["ed_4hr"] if deu_shock[str(y)] else None,
                "uk_burnout": uk_shock[str(y)]["burnout"] if uk_shock[str(y)] else None,
                "deu_burnout": deu_shock[str(y)]["burnout"] if deu_shock[str(y)] else None,
            }
            for y in shock_years
        ],
        "workforce_talent": workforce_talent,
        "who_2030_shortfall": {
            "millions": 11,
            "year": 2030,
            "note": "WHO projects ~11M global health-worker shortfall by 2030 — intensifying international recruitment pressure.",
        },
        "sources": {"l1": "synthetic", "l2": "cited snapshots"},
        "lite": lite,
    }
    if lite:
        # Landing preview: skip ridge ML; embed UK RTT chip so the client can skip /api/country.
        out["uk_rtt_2026"] = _uk_rtt_chip()
        out["ml_models"] = []
        out["traps"] = out.get("traps", [])[:2]
    else:
        out["ml_models"] = ml_forecast_metrics()
    return out


def build_country(iso3: str) -> dict[str, Any]:
    b = load_bundle()
    c = b["country_by_iso3"].get(iso3.upper())
    if not c:
        raise KeyError(iso3)
    cid = c["country_id"]
    country_name = c.get("country_name") or c.get("name") or iso3
    systems = [s for s in b["systems"] if s["country_id"] == cid]
    # Latest year regional means
    year = 2024
    processed = b.get("processed") or {}
    uk_rtt_regional = processed.get("uk_rtt_regional") or {}
    regional_waits = processed.get("regional_waits_l2") or {}
    regional_footprints = processed.get("regional_footprint_l2") or {}
    regions = []
    for s in systems:
        rows = [r for r in b["facts"] if r["system_id"] == s["system_id"] and r["year"] == year]
        if not rows:
            continue
        burns = [r["burnout_index"] for r in rows if r["burnout_index"] is not None]
        vacs = [r["vacancy_rate_pct"] for r in rows if r["vacancy_rate_pct"] is not None]
        area_type = s.get("area_type")
        system_code = s["system_code"]
        code_key = system_code.strip().upper()
        geo_fields = _region_geography_fields(system_code)
        wait_l1 = round(_mean([r["elective_wait_weeks"] for r in rows]), 2)
        hosp_l1 = int(float(s.get("hospitals_count") or 0))
        pop_l1 = float(s.get("population_thousands") or 0)
        region: dict[str, Any] = {
            "system_code": system_code,
            "name": _region_label(country_name, area_type, system_code),
            "system_name": s["system_name"],
            "area_type": area_type,
            "elective_wait_weeks": wait_l1,
            "elective_wait_weeks_l1": wait_l1,
            "wait_layer": "L1",
            "wait_source": None,
            "wait_period": None,
            "burnout_index": round(_mean(burns), 2) if burns else None,
            "vacancy_rate_pct": round(_mean(vacs), 2) if vacs else None,
            "los_days": round(_mean([r["avg_length_of_stay_days"] for r in rows]), 2),
            "hospitals_count": hosp_l1,
            "hospitals_count_l1": hosp_l1,
            "population_thousands": pop_l1,
            "population_thousands_l1": pop_l1,
            "footprint_layer": "L1",
            **geo_fields,
        }
        # Prefer official UK RTT/nation rows, else global calibrated waits file.
        l2_wait = uk_rtt_regional.get(code_key) or regional_waits.get(code_key)
        if l2_wait and l2_wait.get("median_wait_weeks") is not None:
            region["elective_wait_weeks"] = round(float(l2_wait["median_wait_weeks"]), 2)
            region["wait_layer"] = l2_wait.get("layer") or "L2"
            region["wait_source"] = l2_wait.get("source")
            region["wait_period"] = l2_wait.get("period")
            region["wait_metric"] = l2_wait.get("metric")
            region["rtt_pathways"] = l2_wait.get("pathways")
        # Unique L2 footprints break Track-1 4-slot hospital/pop templates.
        l2_fp = regional_footprints.get(code_key)
        if l2_fp:
            if l2_fp.get("hospitals_count"):
                region["hospitals_count"] = int(l2_fp["hospitals_count"])
            if l2_fp.get("population_thousands"):
                region["population_thousands"] = float(l2_fp["population_thousands"])
            if l2_fp.get("bed_count"):
                region["bed_count"] = int(l2_fp["bed_count"])
            region["footprint_layer"] = l2_fp.get("layer") or "L2"
            region["footprint_metric"] = l2_fp.get("metric")
            region["footprint_source"] = l2_fp.get("source")
        regions.append(region)
    regions.sort(key=lambda x: x["elective_wait_weeks"], reverse=True)

    # Quarterly national mean trend
    quarters = []
    for d in sorted(b["dates"], key=lambda x: int(x["date_id"])):
        did = int(d["date_id"])
        rows = [r for r in b["facts"] if r["country_id"] == cid and r["date_id"] == did]
        if not rows:
            continue
        burns = [r["burnout_index"] for r in rows if r["burnout_index"] is not None]
        quarters.append(
            {
                "year_quarter": d["year_quarter"],
                "elective_wait_weeks": round(_mean([r["elective_wait_weeks"] for r in rows]), 2),
                "ed_4hr_pct": round(_mean([r["ed_4hr_pct"] for r in rows]), 2),
                "burnout_index": round(_mean(burns), 2) if burns else None,
            }
        )

    metrics = country_year_metrics(iso3, 2024)
    country_out = metrics[0] if metrics else {
        "iso3": c["iso3"],
        "name": c["country_name"],
        "wait_weeks": None,
        "burnout": None,
    }

    peer_isos = []
    for code in ("NZL", "FIN", "DEU", "USA", iso3.upper()):
        if code not in peer_isos:
            peer_isos.append(code)
    peers = [row[0] for code in peer_isos if (row := country_year_metrics(code, 2024))]

    who = (b.get("processed") or {}).get("who_workforce_by_iso3", {}).get(iso3.upper())
    out: dict[str, Any] = {
        "country": country_out,
        "regions": regions,
        "quarters": quarters[-16:],
        "peers": peers,
        "international_recruit_pct": country_out.get("international_recruit_pct"),
    }
    if who:
        out["who_workforce"] = {
            "doctors_per_1000": who.get("doctors_per_1000"),
            "nurses_per_1000": who.get("nurses_per_1000"),
            "physicians_year": who.get("physicians_year"),
            "nursing_year": who.get("nursing_year"),
            "source": who.get("source"),
            "layer": "L2",
        }
    if iso3.upper() == "GBR":
        out["uk_rtt_2026"] = _uk_rtt_chip()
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
    mean_wait = _mean(waits)
    burnout_delta = round(-vacancy_reduction_pct * 1.15, 2)
    regional_spread = []
    for r in regions:
        w = r["elective_wait_weeks"]
        if w >= mean_wait:
            ratio = (w - mean_wait) / max(high - mean_wait, 0.5)
            after_w = round(max(4.0, w - wait_cut * max(0.35, ratio)), 2)
        else:
            ratio = (mean_wait - w) / max(mean_wait - low, 0.5)
            after_w = round(w + wait_cut * 0.2 * max(0.15, ratio), 2)
        b_burn = r.get("burnout_index")
        regional_spread.append(
            {
                "system_code": r["system_code"],
                "name": r["name"],
                "before_wait": round(w, 2),
                "after_wait": after_w,
                "before_burnout": b_burn,
                "after_burnout": round(max(35.0, b_burn + burnout_delta), 2) if b_burn is not None else None,
                "wait_layer": r.get("wait_layer") or "L1",
                "wait_source": r.get("wait_source"),
                "wait_metric": r.get("wait_metric"),
                "elective_wait_weeks_l1": r.get("elective_wait_weeks_l1"),
            }
        )
    return {
        "iso3": iso3.upper(),
        "current_wait_high": round(high, 2),
        "current_wait_low": round(low, 2),
        "current_national_wait": round(national, 2),
        "new_wait_high": round(high - wait_cut, 2),
        "new_wait_low": round(low + wait_cut * 0.2, 2),
        "new_national_wait": round(max(4.0, national - wait_cut * 0.55), 2),
        "weeks_cut": round(wait_cut * 0.55, 2),
        "beds_freed": beds,
        "burnout_delta": burnout_delta,
        "gbp_saved": gbp,
        "regional_spread": regional_spread,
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


_NHSBSA_IV_QUERIES = {
    "piperacillin",
    "vancomycin",
    "amoxicillin",
    "meropenem",
    "ceftriaxone",
    "flucloxacillin",
    "co-amoxiclav",
    "gentamicin",
    "metronidazole",
}


def _nhsbsa_iv_stock_l2() -> dict[str, Any] | None:
    """Real L2 hospital-medicine throughput from NHSBSA SCMD (England)."""
    processed = load_bundle().get("processed") or {}
    nhsbsa = processed.get("nhsbsa") or {}
    products = nhsbsa.get("products") or []
    if not products:
        return None

    # Prefer flagship acute IV vials so rescue quantities stay pitch-readable.
    flagship = {"piperacillin", "meropenem", "vancomycin", "co-amoxiclav"}
    vial_rows = [
        row
        for row in products
        if (row.get("medicine_query") or "").strip().lower() in flagship
        and str(row.get("unit") or "").upper() == "VIAL"
        and float(row.get("quantity") or 0) > 0
    ]
    if not vial_rows:
        vial_rows = [
            row
            for row in products
            if (row.get("medicine_query") or "").strip().lower() in _NHSBSA_IV_QUERIES
            and str(row.get("unit") or "").upper() == "VIAL"
            and float(row.get("quantity") or 0) > 0
        ]
    if not vial_rows:
        return None

    total_qty = sum(float(row.get("quantity") or 0) for row in vial_rows)
    trusts = max(float(row.get("trusts") or 0) for row in vial_rows) or 150.0
    months = 12.0
    period_from = nhsbsa.get("period_from") or "2025-10"
    period_to = nhsbsa.get("period_to") or "2026-09"
    monthly_national = total_qty / months
    monthly_per_trust = monthly_national / trusts
    return {
        "available": True,
        "layer": "L2",
        "source": "NHSBSA Secondary Care Medicines Data (SCMD) with indicative price",
        "url": "https://opendata.nhsbsa.net/dataset/secondary-care-medicines-data-indicative-price",
        "period_from": period_from,
        "period_to": period_to,
        "unit": "VIAL",
        "medicine_class": "Flagship IV antibiotics (piperacillin / meropenem / vancomycin / co-amoxiclav)",
        "national_qty_period": round(total_qty, 1),
        "monthly_national": round(monthly_national, 1),
        "trusts": int(trusts),
        "monthly_per_trust": round(monthly_per_trust, 2),
        "products": len(vial_rows),
    }


def _l2_stock_match(
    iso3: str,
    regions: list[dict[str, Any]],
    donor_code: str | None,
    receiver_code: str | None,
) -> dict[str, Any]:
    """Allocate NHSBSA L2 throughput into donor surplus / receiver shortfall for the matched pair."""
    stock = _nhsbsa_iv_stock_l2()
    if not stock:
        return {
            "stock_layer": None,
            "donor_surplus_units": None,
            "receiver_shortfall_units": None,
            "move_units": None,
            "stock_unit": None,
            "stock_source": None,
            "stock_note": None,
        }

    by_code = {r["system_code"]: r for r in regions}
    donor = by_code.get(donor_code or "")
    receiver = by_code.get(receiver_code or "")
    donor_hospitals = float((donor or {}).get("hospitals_count") or 0) or 1.0
    receiver_hospitals = float((receiver or {}).get("hospitals_count") or 0) or 1.0

    # Map Track-1 hospital mass onto NHSBSA trust-equivalents (England SCMD denominator).
    gbr = load_bundle()["country_by_iso3"].get("GBR") or {}
    gbr_systems = [
        s
        for s in load_bundle()["systems"]
        if s.get("country_id") == gbr.get("country_id")
    ]
    england_hospitals = sum(float(s.get("hospitals_count") or 0) for s in gbr_systems) or 1.0
    hospitals_per_trust = england_hospitals / max(float(stock["trusts"]), 1.0)

    def trust_eq(hospitals: float) -> float:
        return max(1.0, hospitals / hospitals_per_trust)

    donor_te = trust_eq(donor_hospitals)
    receiver_te = trust_eq(receiver_hospitals)
    monthly_per_trust = float(stock["monthly_per_trust"])

    if iso3.upper() == "GBR":
        calibration = "England NHSBSA SCMD trust intensity × Track-1 hospital→trust mapping"
    else:
        calibration = (
            "NHSBSA England SCMD trust intensity peer-calibrated via hospital→trust equivalents (L2)"
        )

    # Acute gap: ~1.5–2.0% of monthly IV flagship throughput (near-expiry / below-buffer).
    donor_surplus = max(40, int(round(monthly_per_trust * donor_te * 0.015)))
    receiver_shortfall = max(30, int(round(monthly_per_trust * receiver_te * 0.02)))
    move_units = max(30, min(donor_surplus, receiver_shortfall))

    return {
        "stock_layer": "L2",
        "donor_surplus_units": donor_surplus,
        "receiver_shortfall_units": receiver_shortfall,
        "move_units": move_units,
        "stock_unit": stock["unit"],
        "stock_source": stock["source"],
        "stock_url": stock["url"],
        "stock_period": f"{stock['period_from']}–{stock['period_to']}",
        "stock_medicine_class": stock["medicine_class"],
        "stock_note": (
            f"{calibration}. Indicative hospital issues (not confidential net purchase stock). "
            f"~{monthly_per_trust:.0f} flagship IV vials/trust/month in England SCMD."
        ),
        "nhsbsa": {
            "monthly_per_trust": stock["monthly_per_trust"],
            "trusts": stock["trusts"],
            "products": stock["products"],
            "donor_trust_eq": round(donor_te, 2),
            "receiver_trust_eq": round(receiver_te, 2),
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

    donor_code = donors[0]["system_code"] if donors else None
    receiver_code = receivers[0]["system_code"] if receivers else None
    # Never pair a hospital with itself — pick the next distinct sister site.
    if donor_code and receiver_code and donor_code == receiver_code and len(pools) > 1:
        for candidate in receivers[1:] + sorted(pools, key=lambda p: p["wait_weeks"]):
            if candidate["system_code"] != donor_code:
                receiver_code = candidate["system_code"]
                break
        if receiver_code == donor_code:
            for candidate in donors[1:] + sorted(pools, key=lambda p: -p["wait_weeks"]):
                if candidate["system_code"] != receiver_code:
                    donor_code = candidate["system_code"]
                    break
    a = load_assumptions()
    avg_burnout = _mean([r["burnout_index"] for r in regions if r.get("burnout_index") is not None]) or 64.0
    avg_vac = _mean([r["vacancy_rate_pct"] for r in regions if r.get("vacancy_rate_pct") is not None]) or 7.5
    surplus_count = sum(1 for p in pools if p["status"] == "surplus")
    shortage_count = sum(1 for p in pools if p["status"] == "shortage")
    hospitals = sum(r["hospitals_count"] for r in regions) or len(regions) * 3
    kit_val = float(a["kit_value"])
    surgical_units = max(40, int(surplus_count * 45 + hospitals * 1.2))
    pharma_units = max(25, int(len(regions) * 18 + avg_burnout * 0.5))
    ed_units = max(30, int(shortage_count * 40 + hospitals * 1.1))
    ppe_units = max(60, int(surplus_count * 65 + hospitals * 1.5))

    clinical_pools = [
        {
            "id": "elective_surgical_kits",
            "name": "Elective Surgical Procedure Kits",
            "status": "surplus" if surplus_count else "balanced",
            "risk": "Expiry <60d" if surplus_count else "Watch",
            "units_at_risk": surgical_units,
            "est_gbp_value": int(surgical_units * kit_val * 0.45),
            "driver": f"Burnout {avg_burnout:.1f} & {avg_vac:.1f}% vacancy slowing theatre throughput",
        },
        {
            "id": "acute_ward_pharma",
            "name": "Acute Ward Pharmaceuticals & IV Antibiotics",
            "status": "surplus" if avg_burnout >= 65 else "balanced",
            "risk": "Expiry <60d" if avg_burnout >= 65 else "Watch",
            "units_at_risk": pharma_units,
            "est_gbp_value": int(pharma_units * 145),
            "driver": "NPA wastage scaling across slowed acute wards",
        },
        {
            "id": "ed_trauma_consumables",
            "name": "ED Trauma & Triage Consumables",
            "status": "shortage" if shortage_count else "balanced",
            "risk": "Surge demand" if shortage_count else "Within buffer",
            "units_at_risk": ed_units,
            "est_gbp_value": int(ed_units * 95),
            "driver": f"{shortage_count} fast-wait / high-ED-load systems drawing below safety buffer",
        },
        {
            "id": "sterile_ppe_dressings",
            "name": "Sterile PPE & Wound Dressings",
            "status": "surplus" if surplus_count >= 2 else "balanced",
            "risk": "Expiry <45d" if surplus_count >= 2 else "Watch",
            "units_at_risk": ppe_units,
            "est_gbp_value": int(ppe_units * 42),
            "driver": "Fixed-schedule orders outpacing regional discharge velocity",
        },
    ]

    stock = _l2_stock_match(iso3.upper(), regions, donor_code, receiver_code)
    move_units = int(stock.get("move_units") or 120)
    # L2 NHSBSA vial moves use acute-ward pharma unit value; surgical kit path stays kit_val.
    unit_gbp = 145.0 if stock.get("stock_layer") == "L2" else kit_val * 0.45
    est_gbp_recovery = int(move_units * unit_gbp)
    est_co2e_saved_t = round((move_units * 0.85 * 2.8) / 1000, 2)

    return {
        "iso3": iso3.upper(),
        "country_name": detail["country"]["name"],
        "pools": pools,
        "clinical_pools": clinical_pools,
        "match": {
            "donor": donor_code,
            "donor_name": donors[0]["name"] if donors else None,
            "receiver": receiver_code,
            "receiver_name": receivers[0]["name"] if receivers else None,
            **stock,
        },
        "est_gbp_recovery": est_gbp_recovery,
        "est_co2e_saved_t": est_co2e_saved_t,
        "fhir_preview": build_fhir_supply_request(
            iso3,
            donor_code,
            receiver_code,
            sku="iv_antibiotic_vial" if stock.get("stock_layer") == "L2" else "surgical_kit",
            qty=move_units,
        ),
    }


def build_eco_ledger(
    iso3: str = "GBR",
    assumptions: dict[str, float] | None = None,
) -> dict[str, Any]:
    a = {**load_assumptions(), **(assumptions or {})}
    selected = rescue_metrics(iso3, a)
    countries = country_year_metrics(year=2024)
    rankings = []
    total_kwh = 0
    total_liters = 0
    total_waste_kg = 0.0
    total_co2e_t = 0.0

    for c in countries:
        rm = rescue_metrics(c["iso3"], a)
        total_kwh += int(rm["kwh"])
        total_liters += int(rm["liters"])
        total_waste_kg += float(rm["waste_kg"])
        total_co2e_t += float(rm["co2e_tonnes"])
        rankings.append(
            {
                "iso3": c["iso3"],
                "name": c["name"],
                "green_care_score": rm["grades"]["green_care"],
                "kwh": rm["kwh"],
                "liters": rm["liters"],
                "waste_kg": rm["waste_kg"],
                "co2e_tonnes": rm["co2e_tonnes"],
                "gbp_rescued": rm["gbp_rescued"],
            }
        )

    rankings.sort(key=lambda r: (r["green_care_score"], -r["waste_kg"]), reverse=True)
    return {
        "iso3": iso3.upper(),
        "selected": selected,
        "totals": {
            "countries": len(rankings),
            "total_mwh": round(total_kwh / 1000.0, 2),
            "total_million_liters": round(total_liters / 1_000_000.0, 3),
            "total_waste_tonnes": round(total_waste_kg / 1000.0, 2),
            "total_co2e_tonnes": round(total_co2e_t, 2),
        },
        "rankings": rankings,
        "overflow_assumption": {
            "min_multiplier": 3,
            "max_multiplier": 4,
            "label": "Emergency overflow uses ~3×–4× planned-care electricity, water, and clinical waste (L2 modeling assumption).",
        },
        "assumptions": selected["assumptions"],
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
