"""ReflowCare FastAPI — L1 CSV engine + dual-mode automations for all P0 screens."""

from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import engine
from data_loader import load_assumptions, load_bundle

Role = Literal["ward_ops", "pharmacist", "cfo"]

app = FastAPI(title="ReflowCare API", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

AUDIT: list[dict[str, Any]] = []
RECEIPTS: dict[str, dict[str, Any]] = {}
RESCUES: dict[str, dict[str, Any]] = {}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _audit(action: str, role: Role | None, detail: dict[str, Any], allowed: bool = True) -> dict[str, Any]:
    row = {
        "id": str(uuid.uuid4()),
        "ts": _now(),
        "action": action,
        "role": role,
        "allowed": allowed,
        "detail": detail,
    }
    AUDIT.insert(0, row)
    return row


def _ensure_country(iso3: str) -> None:
    if iso3.upper() not in load_bundle()["country_by_iso3"]:
        raise HTTPException(404, f"Unknown country {iso3}")


class RescueBody(BaseModel):
    iso3: str = "GBR"
    assumptions: dict[str, float] | None = None


class SimulateBody(BaseModel):
    iso3: str = "GBR"
    rebalance_pct: float = Field(20, ge=0, le=40)
    los_target_days: float = Field(5.5, ge=4.0, le=12.0)
    vacancy_reduction_pct: float = Field(2, ge=0, le=5)
    assumptions: dict[str, float] | None = None
    role: Role = "ward_ops"
    commit: bool = False


class AutomationsBody(BaseModel):
    iso3: str = "GBR"
    role: Role = "ward_ops"
    assumptions: dict[str, float] | None = None


class POBody(BaseModel):
    region: str = "GBR-R02"
    sku: str = "surgical_kit"
    qty: int = 500
    role: Role = "pharmacist"
    iso3: str = "GBR"


class WebhookBody(BaseModel):
    ticket_id: str
    approved: bool = True
    role: Role
    actor: str = "demo-approver"


@app.on_event("startup")
def warm_data() -> None:
    load_bundle()
    load_assumptions()


@app.get("/api/health")
def health() -> dict[str, Any]:
    b = load_bundle()
    return {
        "status": "ok",
        "ts": _now(),
        "facts": len(b["facts"]),
        "countries": len(b["countries"]),
        "trap1_drop_pct": b["trap1"]["drop_pct"],
    }


@app.get("/api/countries")
def countries() -> list[dict[str, Any]]:
    return engine.country_year_metrics(year=2024)


@app.post("/api/rescue")
def rescue(body: RescueBody) -> dict[str, Any]:
    _ensure_country(body.iso3)
    try:
        metrics = engine.rescue_metrics(body.iso3, body.assumptions)
    except KeyError as e:
        raise HTTPException(404, str(e)) from e
    run_id = str(uuid.uuid4())[:8]
    payload = {"run_id": run_id, "created_at": _now(), **metrics}
    RESCUES[run_id] = payload
    _audit("rescue.run", None, {"run_id": run_id, "iso3": body.iso3})
    return payload


@app.get("/api/rescue/{run_id}")
def get_rescue(run_id: str) -> dict[str, Any]:
    if run_id not in RESCUES:
        raise HTTPException(404, "Rescue not found")
    return RESCUES[run_id]


@app.get("/api/overview")
def overview() -> dict[str, Any]:
    return engine.build_overview()


@app.get("/api/country/{iso3}")
def country_detail(iso3: str) -> dict[str, Any]:
    _ensure_country(iso3)
    try:
        return engine.build_country(iso3)
    except KeyError as e:
        raise HTTPException(404, str(e)) from e


@app.get("/api/supply/{iso3}")
def supply(iso3: str) -> dict[str, Any]:
    _ensure_country(iso3)
    try:
        return engine.supply_board(iso3)
    except KeyError as e:
        raise HTTPException(404, str(e)) from e


@app.post("/api/simulate")
def simulate(body: SimulateBody) -> dict[str, Any]:
    _ensure_country(body.iso3)
    try:
        result = engine.simulate(
            body.iso3,
            body.rebalance_pct,
            body.los_target_days,
            body.vacancy_reduction_pct,
            body.assumptions,
        )
    except KeyError as e:
        raise HTTPException(404, str(e)) from e
    if body.commit:
        if body.role != "ward_ops":
            _audit("simulate.commit", body.role, result, allowed=False)
            raise HTTPException(403, "Ward Ops role required to commit rebalance")
        _audit("simulate.commit", body.role, result, allowed=True)
    return result


@app.post("/api/purchase-orders/test")
def po_test(body: POBody) -> dict[str, Any]:
    if body.role != "pharmacist":
        _audit("po.test", body.role, body.model_dump(), allowed=False)
        raise HTTPException(403, "Pharmacist role required to test / block PO")
    board = engine.supply_board(body.iso3)
    a = load_assumptions()
    blocked = body.qty >= 200 and board["match"].get("donor") is not None
    decision = {
        "blocked": blocked,
        "reason": "Sister hospital surplus covers demand" if blocked else "No surplus — allow order",
        "region": body.region,
        "sku": body.sku,
        "qty": body.qty,
        "surplus_region": board["match"].get("donor") if blocked else None,
        "gbp_protected": int(body.qty * float(a["kit_value"]) * 0.9) if blocked else 0,
    }
    _audit("po.test", body.role, decision, allowed=True)
    return decision


@app.post("/api/automations/run")
def automations_run(body: AutomationsBody) -> dict[str, Any]:
    _ensure_country(body.iso3)
    metrics = engine.rescue_metrics(body.iso3, body.assumptions)
    board = engine.supply_board(body.iso3)
    ticket_id = str(uuid.uuid4())[:8]
    receipt_id = str(uuid.uuid4())[:8]
    surplus_n = sum(1 for p in board["pools"] if p["status"] == "surplus")
    donor = board["match"].get("donor")
    receiver = board["match"].get("receiver")
    workflows = [
        {
            "id": "watchdog",
            "name": "Burnout watchdog",
            "status": "alert" if surplus_n else "ok",
            "summary": (
                f"{surplus_n} regions in {body.iso3} flagged high strain / surplus risk"
                if surplus_n
                else f"No high-strain surplus flags in {body.iso3}"
            ),
        },
        {
            "id": "paired_swap",
            "name": "Paired load + supply swap",
            "status": "ready",
            "summary": (
                f"{donor or '?'} → {receiver or '?'} · "
                f"Net +£{metrics['gbp_rescued']:,} · +{metrics['beds_unlocked']} beds · ticket {ticket_id}"
            ),
            "ticket_id": ticket_id,
            "requires_role": "ward_ops",
        },
        {
            "id": "po_blocker",
            "name": "PO blocker (500 surgical kits)",
            "status": "blocked" if donor else "ok",
            "summary": "Intercepted — sister surplus available" if donor else "No surplus match",
            "requires_role": "pharmacist",
        },
        {
            "id": "cfo_receipt",
            "name": "CFO & SDG 12 receipt",
            "status": "ready",
            "summary": f"Certificate {receipt_id}",
            "receipt_id": receipt_id,
            "requires_role": "cfo",
        },
    ]
    receipt = {
        "id": receipt_id,
        "created_at": _now(),
        "mode": "local_fallback",
        **metrics,
    }
    RECEIPTS[receipt_id] = receipt
    _audit("automations.run", body.role, {"iso3": body.iso3, "receipt_id": receipt_id})
    return {
        "mode": "local_fallback",
        "workflows": workflows,
        "ledger_hint": "n8n asleep — same outcomes via local dual-mode",
        "receipt_id": receipt_id,
        "metrics": metrics,
    }


@app.post("/api/webhooks/n8n")
def n8n_webhook(body: WebhookBody) -> dict[str, Any]:
    row = _audit(
        "n8n.approval",
        body.role,
        {"ticket_id": body.ticket_id, "approved": body.approved, "actor": body.actor},
        allowed=True,
    )
    return {"ok": True, "audit_id": row["id"]}


@app.get("/api/audit")
def audit_log(limit: int = 50) -> list[dict[str, Any]]:
    return AUDIT[:limit]


@app.get("/api/receipt/{receipt_id}")
def receipt(receipt_id: str) -> dict[str, Any]:
    if receipt_id not in RECEIPTS:
        metrics = engine.rescue_metrics("GBR")
        return {"id": receipt_id, "created_at": _now(), "mode": "synthetic", **metrics}
    return RECEIPTS[receipt_id]


@app.get("/api/enrichment/status")
def enrichment_status() -> dict[str, Any]:
    return {
        "connectors": [
            {"id": "nhs_rtt", "label": "NHS England RTT", "status": "snapshot", "last_fetched": "2026-09-01"},
            {"id": "who_gho", "label": "WHO GHO", "status": "snapshot", "last_fetched": "2026-06-01"},
            {"id": "oecd", "label": "OECD Health", "status": "offline", "last_fetched": None},
            {"id": "nhsbsa", "label": "NHSBSA medicines", "status": "offline", "last_fetched": None},
        ],
        "message": "offline — using cited snapshot",
        "trap1": load_bundle()["trap1"],
    }


@app.post("/api/enrichment/refresh")
def enrichment_refresh() -> dict[str, Any]:
    time.sleep(0.05)
    return {"ok": True, "message": "soft-fail: kept last good snapshot", "status": enrichment_status()}


@app.get("/api/assumptions")
def assumptions() -> dict[str, Any]:
    a = load_assumptions()
    return {k: v for k, v in a.items() if k != "raw"}
