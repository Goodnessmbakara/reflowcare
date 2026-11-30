"""ReflowCare FastAPI — L1 CSV engine + dual-mode n8n workflows for all P0 screens."""

from __future__ import annotations

import hashlib
import html
import json
import os
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

import auth_store
import engine
import ledger_store
import n8n_client
import sessions
from data_loader import load_assumptions, load_bundle

Role = Literal["ward_ops", "pharmacist", "cfo"]
ledger = ledger_store.store
accounts = auth_store.store


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_bundle()
    load_assumptions()
    mode = ledger.init()
    auth_mode = accounts.init(ledger.connection_url())
    print(f"[reflowcare] ledger mode={mode} auth mode={auth_mode}")
    if not sessions.secret_configured():
        print("[reflowcare] AUTH_SECRET unset — using the dev-only session secret")
    yield


def _cors_origins() -> list[str]:
    raw = (os.getenv("REFLOWCARE_CORS_ORIGINS") or "").strip()
    if not raw:
        return ["*"]
    return [origin.strip() for origin in raw.split(",") if origin.strip()] or ["*"]


app = FastAPI(title="ReflowCare API", version="0.3.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

RECEIPTS: dict[str, dict[str, Any]] = {}
RESCUES: dict[str, dict[str, Any]] = {}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _audit(action: str, role: Role | None, detail: dict[str, Any], allowed: bool = True) -> dict[str, Any]:
    row_id = str(uuid.uuid4())
    ts = _now()
    prev_hash = ledger.latest_audit_hash()
    canonical = json.dumps(
        {
            "id": row_id,
            "ts": ts,
            "action": action,
            "role": role,
            "allowed": allowed,
            "detail": detail,
            "prev_hash": prev_hash,
        },
        sort_keys=True,
        default=str,
    ).encode("utf-8")
    row_hash = hashlib.sha256(canonical).hexdigest()
    row = {
        "id": row_id,
        "ts": ts,
        "action": action,
        "role": role,
        "allowed": allowed,
        "detail": detail,
        "prev_hash": prev_hash,
        "hash": row_hash,
    }
    return ledger.append_audit(row)


def _ensure_country(iso3: str) -> None:
    if iso3.upper() not in load_bundle()["country_by_iso3"]:
        raise HTTPException(404, f"Unknown country {iso3}")


def _resolve_po_iso3(region: str, iso3: str) -> str:
    country_map = load_bundle()["country_by_iso3"]
    candidate_iso = iso3.upper()
    prefix = region.split("-", 1)[0].upper() if "-" in region else ""
    if len(prefix) == 3 and prefix in country_map and candidate_iso == "GBR" and prefix != "GBR":
        candidate_iso = prefix
    _ensure_country(candidate_iso)
    return candidate_iso


def _ticket_kind(workflow_id: str) -> str:
    mapping = {
        "watchdog": "Burnout Alert",
        "paired_swap": "Patient Load Swap",
        "supply_swap": "Expiring Supply Transfer",
        "po_blocker": "Intercepted PO",
        "cfo_receipt": "CFO / SDG 12 Receipt",
    }
    return mapping.get(workflow_id, workflow_id)


def _sku_label(sku: str | None) -> str:
    key = (sku or "").strip().lower().replace("-", "_").replace(" ", "_")
    known = {
        "surgical_kit": "Surgical Kits",
        "surgical_kits": "Surgical Kits",
        "iv_antibiotics": "IV Antibiotics",
        "ppe": "PPE",
    }
    if key in known:
        return known[key]
    raw = (sku or "item").strip().replace("_", " ").replace("-", " ")
    return " ".join(part.capitalize() for part in raw.split()) or "Items"


def _region_display(system_code: str | None) -> str | None:
    if not system_code:
        return None
    system = engine.get_system(str(system_code))
    if not system:
        return str(system_code)
    zone = system.get("zone_name")
    if zone:
        return f"{zone} Trust"
    return str(system.get("label") or system.get("system_name") or system_code)


def _distinct_sister_pair(
    donor: str | None,
    receiver: str | None,
    iso3: str,
) -> tuple[str | None, str | None]:
    """Guarantee donor and receiver are different sister hospitals when possible."""
    if donor and receiver and donor != receiver:
        return donor, receiver
    systems = engine.list_systems(iso3)
    codes = [str(row["system_code"]) for row in systems]
    if not codes:
        return donor, receiver
    if donor and not receiver:
        receiver = next((code for code in codes if code != donor), codes[0])
    elif receiver and not donor:
        donor = next((code for code in codes if code != receiver), codes[0])
    elif donor and receiver and donor == receiver:
        alt = next((code for code in codes if code != donor), None)
        if alt:
            receiver = alt
    elif not donor and not receiver and len(codes) >= 2:
        donor, receiver = codes[0], codes[1]
    return donor, receiver


def _ticket_ui_stage(ticket: dict[str, Any]) -> str:
    if ticket.get("rbac_refused"):
        return "refused_rbac"
    status = ticket.get("status")
    fulfillment = ticket.get("fulfillment") or "none"
    if status == "pending_approval" and ticket.get("workflow_id") == "watchdog":
        return "triggered"
    if status == "pending_approval":
        return "awaiting_approval"
    if status == "approved":
        if fulfillment == "completed":
            return "completed"
        return "approved_in_transit"
    if status == "completed":
        return "completed"
    if status == "rejected":
        return "rejected"
    return str(status or "unknown")


def _enrich_ticket(ticket: dict[str, Any]) -> dict[str, Any]:
    out = dict(ticket)
    out["kind"] = _ticket_kind(str(ticket.get("workflow_id") or ""))
    out["ui_stage"] = _ticket_ui_stage(ticket)
    out["ui_stage_label"] = {
        "triggered": "Triggered",
        "awaiting_approval": "Awaiting Approval",
        "approved_in_transit": "Approved & In Transit",
        "completed": "Completed",
        "rejected": "Rejected",
        "refused_rbac": "Refused - RBAC",
    }.get(out["ui_stage"], out["ui_stage"])
    return out


def _create_ticket(
    workflow_id: str,
    iso3: str,
    required_role: Role,
    summary: str,
    payload: dict[str, Any],
) -> dict[str, Any]:
    ticket_id = str(uuid.uuid4())[:8]
    ticket = {
        "ticket_id": ticket_id,
        "workflow_id": workflow_id,
        "iso3": iso3.upper(),
        "required_role": required_role,
        "status": "pending_approval",
        "fulfillment": "none",
        "summary": summary,
        "kind": _ticket_kind(workflow_id),
        "created_at": _now(),
        "approval_links": n8n_client.build_approval_links(ticket_id, required_role),
        "payload": payload,
    }
    return ledger.save_ticket(ticket)


def _format_receipt_markdown(receipt_data: dict[str, Any]) -> str:
    return (
        f"# ReflowCare CFO & SDG 12 Receipt\n\n"
        f"- **Receipt ID:** `{receipt_data['id']}`\n"
        f"- **Country:** {receipt_data['country_name']} ({receipt_data['iso3']})\n"
        f"- **Mode:** `{receipt_data['mode']}`\n"
        f"- **Issued At:** {receipt_data['created_at']}\n\n"
        f"## Financial & Capacity Impact\n"
        f"- **Elective Wait Cut:** {receipt_data['weeks_cut']} weeks\n"
        f"- **Beds Unlocked:** {receipt_data['beds_unlocked']}\n"
        f"- **Total Rescued Value:** £{receipt_data['gbp_rescued']:,} "
        f"(Capacity £{receipt_data['capacity_gbp']:,} + Supply £{receipt_data['supply_gbp']:,})\n"
        f"- **Surgical Kits Rescued:** {receipt_data['kits_rescued']}\n"
        f"- **Incineration Fees Avoided:** £{receipt_data.get('incineration_gbp_avoided', 0):,}\n\n"
        f"## SDG 12 Environmental Ledger\n"
        f"- **Electricity Saved:** {receipt_data['kwh']:,} kWh\n"
        f"- **Water Saved:** {receipt_data['liters']:,} L\n"
        f"- **Clinical Waste Diverted:** {receipt_data['waste_kg']} kg\n"
        f"- **Carbon Cut:** {receipt_data['co2e_tonnes']} t CO₂e\n\n"
        f"---\n"
        f"*L1: Core regional performance & workforce metrics are from the official 10Alytics 2026 synthetic Track 1 dataset (2018–2024).*  \n"
        f"*L2: Unit costs & eco factors come from cited public benchmarks (King's Fund £562/bed-day, NPA £480m/3,400t, NHS RTT Sep 2026).*\n"
    )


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
    dispatch_n8n: bool = True


class POBody(BaseModel):
    region: str = "GBR-R02"
    sku: str = "surgical_kit"
    qty: int = 500
    role: Role = "pharmacist"
    iso3: str = "GBR"
    assumptions: dict[str, float] | None = None
    dispatch_n8n: bool = False


class PairedSwapBody(BaseModel):
    iso3: str = "GBR"
    rebalance_pct: float = Field(25, ge=0, le=40)
    los_target_days: float = Field(5.5, ge=4.0, le=12.0)
    vacancy_reduction_pct: float = Field(2.0, ge=0, le=5.0)
    role: Role = "ward_ops"
    assumptions: dict[str, float] | None = None
    dispatch_n8n: bool = False
    donor: str | None = None
    receiver: str | None = None


class CfoReceiptBody(BaseModel):
    iso3: str = "GBR"
    role: Role = "cfo"
    ticket_id: str | None = None
    assumptions: dict[str, float] | None = None
    dispatch_n8n: bool = False


class SwapApproveBody(BaseModel):
    iso3: str = "GBR"
    donor: str | None = None
    receiver: str | None = None
    sku: str = "surgical_kit"
    qty: int = 120
    role: Role = "pharmacist"


class EcoBody(BaseModel):
    iso3: str = "GBR"
    assumptions: dict[str, float] | None = None


class WebhookBody(BaseModel):
    ticket_id: str
    approved: bool = True
    role: Role
    actor: str = "demo-approver"
    channel: str = "ui"
    workflow_id: str | None = None
    required_role: Role | None = None


class AuthBody(BaseModel):
    email: str
    password: str


class SignupBody(AuthBody):
    name: str
    role: Role = "ward_ops"
    facility_name: str = "ReflowCare Demo Trust"
    iso3: str = "GBR"
    bed_count: int = Field(default=850, ge=1, le=100_000)


class DemoBody(BaseModel):
    role: Role = "ward_ops"
    facility_name: str | None = None
    iso3: str | None = None
    bed_count: int | None = Field(default=None, ge=1, le=100_000)
    system_code: str | None = None


class RoleBody(BaseModel):
    role: Role


def _clean_email(email: str) -> str:
    value = email.strip().lower()
    if "@" not in value or value.startswith("@") or value.endswith("@") or " " in value or len(value) > 254:
        raise HTTPException(400, "Enter a valid email.")
    return value


def _clean_password(password: str) -> str:
    if len(password) < 8 or len(password) > 128:
        raise HTTPException(400, "Use a password between 8 and 128 characters.")
    return password


def _clean_name(name: str) -> str:
    value = name.strip()
    if not value or len(value) > 80:
        raise HTTPException(400, "Enter a name.")
    return value


def _cookie_secure(request: Request) -> bool:
    flag = (os.getenv("REFLOWCARE_COOKIE_SECURE") or "").strip().lower()
    if flag in ("1", "true", "yes", "on"):
        return True
    if flag in ("0", "false", "no", "off"):
        return False
    proto = (request.headers.get("x-forwarded-proto") or request.url.scheme or "").split(",")[0].strip()
    return proto == "https"


def _session_response(user: dict[str, Any], request: Request) -> JSONResponse:
    response = JSONResponse(user)
    response.set_cookie(
        key=sessions.COOKIE_NAME,
        value=sessions.sign_session(user),
        httponly=True,
        secure=_cookie_secure(request),
        samesite="lax",
        max_age=sessions.SESSION_SECONDS,
        path="/",
    )
    return response


def _current_user(request: Request) -> dict[str, Any]:
    user = sessions.read_session(request.cookies.get(sessions.COOKIE_NAME))
    if user is None or user["role"] not in ("ward_ops", "pharmacist", "cfo"):
        raise HTTPException(401, "Sign in to continue.")
    return user


@app.post("/api/auth/signup")
def auth_signup(body: SignupBody, request: Request) -> JSONResponse:
    email = _clean_email(body.email)
    password = _clean_password(body.password)
    name = _clean_name(body.name)
    facility = body.facility_name.strip() or "ReflowCare Demo Trust"
    if len(facility) > 120:
        raise HTTPException(400, "Facility name is too long.")
    iso3 = body.iso3.strip().upper()
    _ensure_country(iso3)
    try:
        user = accounts.create_user(
            email=email,
            password=password,
            name=name,
            role=body.role,
            facility_name=facility,
            iso3=iso3,
            bed_count=body.bed_count,
        )
    except ValueError as exc:
        if str(exc) == "email_taken":
            raise HTTPException(409, "An account with that email already exists.") from exc
        raise HTTPException(400, "Could not create the account.") from exc
    _audit("auth.signup", body.role, {"email": email}, allowed=True)
    return _session_response(user, request)


@app.post("/api/auth/login")
def auth_login(body: AuthBody, request: Request) -> JSONResponse:
    email = _clean_email(body.email)
    if not body.password or len(body.password) > 128:
        _audit("auth.login", None, {"email": email}, allowed=False)
        raise HTTPException(401, "Email or password is wrong.")
    user = accounts.authenticate(email, body.password)
    if user is None:
        _audit("auth.login", None, {"email": email}, allowed=False)
        raise HTTPException(401, "Email or password is wrong.")
    _audit("auth.login", user["role"], {"email": email}, allowed=True)
    return _session_response(user, request)


@app.post("/api/auth/demo")
def auth_demo(body: DemoBody, request: Request) -> JSONResponse:
    if not auth_store.demo_login_enabled():
        raise HTTPException(403, "Demo sign-in is turned off.")
    system = None
    if body.system_code:
        system = engine.get_system(body.system_code)
        if system is None:
            raise HTTPException(404, f"Unknown hospital network {body.system_code}")
    # Hospital entry is ungated: seed any demo lead and overlay the chosen system.
    user = accounts.demo_account(body.role) or accounts.demo_account("ward_ops")
    if user is None:
        raise HTTPException(503, "Demo accounts are not ready.")
    if system:
        # Prefer L2 geography label for display; L1 system_name stays in system payload.
        display = system.get("label") or system["system_name"]
        user["facility_name"] = display
        user["iso3"] = system["iso3"]
        user["bed_count"] = int(system["bed_count"])
        user["system_code"] = system["system_code"]
        user["name"] = f"{display} Operator"
        user["email"] = f"{system['system_code'].lower().replace('-', '.')}@reflowcare.demo"
    else:
        if body.facility_name:
            facility = body.facility_name.strip()
            if not facility or len(facility) > 120:
                raise HTTPException(400, "Enter a facility name.")
            user["facility_name"] = facility
        if body.iso3:
            iso3 = body.iso3.strip().upper()
            _ensure_country(iso3)
            user["iso3"] = iso3
        if body.bed_count is not None:
            user["bed_count"] = body.bed_count
        user["system_code"] = None
    user["demo"] = True
    _audit(
        "auth.demo",
        user["role"],
        {"email": user["email"], "system_code": user.get("system_code")},
        allowed=True,
    )
    return _session_response(user, request)


@app.post("/api/auth/role")
def auth_role(body: RoleBody, request: Request) -> JSONResponse:
    user = _current_user(request)
    if not user.get("demo"):
        raise HTTPException(403, "This account keeps the role it was created with.")
    user["role"] = body.role
    seeded = accounts.demo_account(body.role)
    if seeded:
        user["id"] = seeded["id"]
        user["email"] = seeded["email"]
        user["name"] = seeded["name"]
        user["demo"] = True
    return _session_response(user, request)


@app.post("/api/auth/logout")
def auth_logout() -> JSONResponse:
    response = JSONResponse({"ok": True})
    response.delete_cookie(sessions.COOKIE_NAME, path="/")
    return response


@app.get("/api/auth/me")
def auth_me(request: Request) -> dict[str, Any]:
    return _current_user(request)


@app.get("/api/health")
def health() -> dict[str, Any]:
    b = load_bundle()
    return {
        "status": "ok",
        "ts": _now(),
        "facts": len(b["facts"]),
        "countries": len(b["countries"]),
        "trap1_drop_pct": b["trap1"]["drop_pct"],
        "n8n": n8n_client.n8n_status_summary(),
    }


@app.get("/api/countries")
def countries() -> list[dict[str, Any]]:
    return engine.country_year_metrics(year=2024)


@app.get("/api/systems")
def systems(iso3: str | None = None) -> list[dict[str, Any]]:
    if iso3:
        _ensure_country(iso3)
    return engine.list_systems(iso3)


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
    _audit("rescue.run", None, {"run_id": run_id, "iso3": body.iso3.upper()})
    return payload


@app.get("/api/rescue/{run_id}")
def get_rescue(run_id: str) -> dict[str, Any]:
    if run_id not in RESCUES:
        raise HTTPException(404, "Rescue not found")
    return RESCUES[run_id]


@app.get("/api/overview")
def overview(
    year: int = 2024,
    quarter: int | None = None,
    income_group: str | None = None,
    healthcare_model: str | None = None,
    lite: bool = False,
) -> dict[str, Any]:
    return engine.build_overview(
        year=year,
        quarter=quarter,
        income_group=income_group or None,
        healthcare_model=healthcare_model or None,
        lite=lite,
    )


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


@app.post("/api/supply/approve-swap")
def supply_approve_swap(body: SwapApproveBody) -> dict[str, Any]:
    iso = body.iso3.upper()
    _ensure_country(iso)
    board = engine.supply_board(iso)
    donor, receiver = _distinct_sister_pair(
        body.donor or board["match"].get("donor"),
        body.receiver or board["match"].get("receiver"),
        iso,
    )
    donor_name = _region_display(donor)
    receiver_name = _region_display(receiver)
    sku_label = _sku_label(body.sku)
    fhir_preview = engine.build_fhir_supply_request(iso, donor, receiver, sku=body.sku, qty=body.qty)
    if body.role != "pharmacist":
        _audit(
            "supply.swap_approve",
            body.role,
            {"iso3": iso, "donor": donor, "receiver": receiver, "qty": body.qty},
            allowed=False,
        )
        raise HTTPException(403, "Pharmacist role required to approve inter-hospital swap")

    ticket = _create_ticket(
        workflow_id="supply_swap",
        iso3=iso,
        required_role="pharmacist",
        summary=(
            f"Move {body.qty:,} {sku_label} from {donor_name or donor or '?'} "
            f"to {receiver_name or receiver or '?'}"
        ),
        payload={
            "donor": donor,
            "receiver": receiver,
            "donor_name": donor_name,
            "receiver_name": receiver_name,
            "qty": body.qty,
            "sku": body.sku,
            "sku_label": sku_label,
            "fhir_preview": fhir_preview,
        },
    )
    ticket["status"] = "approved"
    ticket["fulfillment"] = "in_transit"
    ticket["decided_role"] = body.role
    ticket["decided_at"] = _now()
    ledger.save_ticket(ticket)
    row = _audit(
        "supply.swap_approve",
        body.role,
        {
            "iso3": iso,
            "ticket_id": ticket["ticket_id"],
            "donor": donor,
            "receiver": receiver,
            "qty": body.qty,
            "sku": body.sku,
        },
        allowed=True,
    )
    return {
        "ok": True,
        "ticket_id": ticket["ticket_id"],
        "audit_hash": row["hash"],
        "donor": donor,
        "receiver": receiver,
        "qty": body.qty,
        "sku": body.sku,
        "est_gbp_recovery": board.get("est_gbp_recovery", 0),
        "fhir_preview": fhir_preview,
    }


@app.get("/api/eco")
def eco_get(iso3: str = "GBR") -> dict[str, Any]:
    _ensure_country(iso3)
    return engine.build_eco_ledger(iso3)


@app.post("/api/eco")
def eco_post(body: EcoBody) -> dict[str, Any]:
    _ensure_country(body.iso3)
    return engine.build_eco_ledger(body.iso3, body.assumptions)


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


def _evaluate_po(body: POBody) -> dict[str, Any]:
    if body.role != "pharmacist":
        _audit("po.test", body.role, body.model_dump(), allowed=False)
        raise HTTPException(403, "Pharmacist role required to test / block PO")

    resolved_iso = _resolve_po_iso3(body.region, body.iso3)
    board = engine.supply_board(resolved_iso)
    a = {**load_assumptions(), **(body.assumptions or {})}
    donor = board["match"].get("donor")
    # Ordering site is the busy sister; surplus site must be a different hospital.
    ordering_site = body.region
    if donor and ordering_site == donor:
        ordering_site = board["match"].get("receiver") or ordering_site
    donor, ordering_site = _distinct_sister_pair(donor, ordering_site, resolved_iso)
    receiver = ordering_site
    blocked = body.qty >= 200 and donor is not None and donor != receiver
    gbp_protected = int(body.qty * float(a["kit_value"]) * 0.9) if blocked else 0
    sku_label = _sku_label(body.sku)
    co2e = round((body.qty * 0.85 * 2.8) / 1000, 2) if blocked else 0.0
    donor_name = _region_display(donor)
    receiver_name = _region_display(receiver)

    decision: dict[str, Any] = {
        "blocked": blocked,
        "reason": "Sister hospital surplus covers demand" if blocked else "No surplus — allow order",
        "iso3": resolved_iso,
        "region": body.region,
        "sku": body.sku,
        "sku_label": sku_label,
        "qty": body.qty,
        "donor": donor if blocked else None,
        "receiver": receiver if blocked else None,
        "donor_name": donor_name if blocked else None,
        "receiver_name": receiver_name if blocked else None,
        "surplus_region": donor if blocked else None,
        "gbp_protected": gbp_protected,
        "co2e_tonnes": co2e,
        "fhir_preview": engine.build_fhir_supply_request(
            resolved_iso,
            donor,
            receiver,
            sku=body.sku,
            qty=body.qty,
        )
        if blocked
        else None,
    }

    if blocked:
        ticket = _create_ticket(
            workflow_id="po_blocker",
            iso3=resolved_iso,
            required_role="pharmacist",
            summary=(
                f"Stop duplicate {body.qty:,} {sku_label} order for {receiver_name or receiver} — "
                f"use surplus at {donor_name or donor} (saves £{gbp_protected:,})"
            ),
            payload={"decision": decision, **decision},
        )
        decision["ticket_id"] = ticket["ticket_id"]
        decision["approval_links"] = ticket["approval_links"]
        decision["email_subject"] = (
            f"ReflowCare PO blocked · {body.qty}x {body.sku} for {body.region}"
        )
        decision["email_body"] = (
            f"[ReflowCare PO Blocker] Intercepted {body.qty}x {body.sku} order for {body.region}.\n"
            f"Surplus at {donor} saves £{gbp_protected:,}.\n"
            f"Ticket: {ticket['ticket_id']}\n"
            f"Approve swap: {ticket['approval_links']['approve_url']}\n"
            f"Reject: {ticket['approval_links']['reject_url']}"
        )
    else:
        decision["email_subject"] = (
            f"ReflowCare PO allowed · {body.qty}x {body.sku} for {body.region}"
        )
        decision["email_body"] = (
            f"[ReflowCare PO Check] Approved {body.qty}x {body.sku} for {body.region} "
            f"(no sister surplus)."
        )

    if body.dispatch_n8n:
        decision["delivery"] = n8n_client.dispatch_to_n8n("po_blocker", decision)

    _audit("po.test", body.role, decision, allowed=True)
    return decision


@app.post("/api/purchase-orders/test")
def po_test(body: POBody) -> dict[str, Any]:
    return _evaluate_po(body)


@app.post("/api/automations/run")
def automations_run(body: AutomationsBody) -> dict[str, Any]:
    iso = body.iso3.upper()
    _ensure_country(iso)
    metrics = engine.rescue_metrics(iso, body.assumptions)
    board = engine.supply_board(iso)
    scan = engine.watchdog_scan(iso3=iso, limit=10)
    donor, receiver = _distinct_sister_pair(
        board["match"].get("donor"),
        board["match"].get("receiver"),
        iso,
    )
    donor_name = _region_display(donor)
    receiver_name = _region_display(receiver)
    fhir_swap = engine.build_fhir_supply_request(iso, donor, receiver, sku="surgical_kit", qty=120)

    swap_summary = (
        f"Move patients from {donor_name or donor or '?'} to {receiver_name or receiver or '?'} · "
        f"saves £{metrics['gbp_rescued']:,} · frees {metrics['beds_unlocked']} beds"
    )
    swap_ticket = _create_ticket(
        workflow_id="paired_swap",
        iso3=iso,
        required_role="ward_ops",
        summary=swap_summary,
        payload={
            "metrics": metrics,
            "fhir_preview": fhir_swap,
            "donor": donor,
            "receiver": receiver,
            "donor_name": donor_name,
            "receiver_name": receiver_name,
        },
    )
    ticket_id = swap_ticket["ticket_id"]

    a = {**load_assumptions(), **(body.assumptions or {})}
    po_blocked = bool(donor and receiver and donor != receiver)
    po_gbp = int(500 * float(a["kit_value"]) * 0.9) if po_blocked else 0
    po_co2e = round((500 * 0.85 * 2.8) / 1000, 2) if po_blocked else 0.0
    sku_label = _sku_label("surgical_kit")
    po_ticket = (
        _create_ticket(
            workflow_id="po_blocker",
            iso3=iso,
            required_role="pharmacist",
            summary=(
                f"Stop duplicate 500 {sku_label} order for {receiver_name or receiver} — "
                f"use surplus at {donor_name or donor} (saves £{po_gbp:,})"
            ),
            payload={
                "donor": donor,
                "receiver": receiver,
                "donor_name": donor_name,
                "receiver_name": receiver_name,
                "qty": 500,
                "sku": "surgical_kit",
                "sku_label": sku_label,
                "gbp_protected": po_gbp,
                "co2e_tonnes": po_co2e,
            },
        )
        if po_blocked
        else None
    )

    top_alert = scan["alerts"][0] if scan.get("alerts") else None
    top_code = top_alert.get("system_code") if top_alert else None
    top_name = _region_display(top_code) if top_code else None
    burnout = top_alert.get("burnout_index") if top_alert else None
    projected = top_alert.get("projected_burnout_2q") if top_alert else None
    watchdog_ticket = _create_ticket(
        workflow_id="watchdog",
        iso3=iso,
        required_role="ward_ops",
        summary=(
            f"Staff strain warning for {top_name or top_code or iso}: "
            f"burnout {burnout}/100"
            + (f", heading to {projected}/100 in ~6 months" if projected is not None else "")
            if top_alert
            else f"Burnout/ED strain: {scan.get('flagged_count', 0)}/{scan.get('scanned_regions', 0)} regions flagged"
        ),
        payload={
            "scan": scan,
            "system_code": top_code,
            "system_name": top_name,
            "burnout_index": burnout,
            "projected_burnout_2q": projected,
            "projected_ed_4hr_2q": top_alert.get("projected_ed_4hr_2q") if top_alert else None,
            "er_crash_horizon": "6 months" if top_alert else None,
        },
    )

    receipt_id = str(uuid.uuid4())[:8]
    cfg = n8n_client.get_n8n_config()
    receipt_url = f"{cfg['public_web_url']}/app/receipt/{receipt_id}"

    watchdog_payload = {
        "workflow_id": "watchdog",
        "iso3": iso,
        "ticket_id": watchdog_ticket["ticket_id"],
        **scan,
        "email_subject": (
            f"ReflowCare Watchdog Alert ({iso}): {scan['flagged_count']} regions at 2Q strain risk"
        ),
        "email_body": (
            f"[ReflowCare Watchdog] {iso}: {scan['flagged_count']}/{scan['scanned_regions']} regions flagged "
            f"for 2-quarter burnout/ED strain.\n"
            f"Ticket: {watchdog_ticket['ticket_id']}"
        ),
    }
    paired_swap_payload = {
        "workflow_id": "paired_swap",
        "iso3": iso,
        "ticket_id": ticket_id,
        "donor": donor,
        "receiver": receiver,
        "metrics": metrics,
        "fhir_preview": fhir_swap,
        "approval_links": swap_ticket["approval_links"],
        "email_subject": f"ReflowCare patient move ready · {ticket_id}",
        "email_body": (
            f"[ReflowCare Swap] {swap_summary} (ticket {ticket_id}).\n"
            f"Approve: {swap_ticket['approval_links']['approve_url']}\n"
            f"Reject: {swap_ticket['approval_links']['reject_url']}"
        ),
    }
    po_payload = {
        "workflow_id": "po_blocker",
        "iso3": iso,
        "blocked": po_blocked,
        "donor": donor,
        "qty": 500,
        "sku": "surgical_kit",
        "gbp_protected": po_gbp,
        "ticket_id": po_ticket["ticket_id"] if po_ticket else None,
        "approval_links": po_ticket["approval_links"] if po_ticket else None,
    }

    receipt_record: dict[str, Any] = {
        "id": receipt_id,
        "created_at": _now(),
        "mode": "local_fallback",
        "issued_by_role": body.role,
        "receipt_url": receipt_url,
        **metrics,
    }
    receipt_record["markdown"] = _format_receipt_markdown(receipt_record)

    deliveries: dict[str, dict[str, Any]] = {}
    if body.dispatch_n8n:
        deliveries["watchdog"] = n8n_client.dispatch_to_n8n("watchdog", watchdog_payload)
        deliveries["paired_swap"] = n8n_client.dispatch_to_n8n("paired_swap", paired_swap_payload)
        deliveries["po_blocker"] = n8n_client.dispatch_to_n8n("po_blocker", po_payload)
        deliveries["cfo_receipt"] = n8n_client.dispatch_to_n8n(
            "cfo_receipt",
            {
                "workflow_id": "cfo_receipt",
                "receipt_id": receipt_id,
                "receipt_url": receipt_url,
                "markdown": receipt_record["markdown"],
                **metrics,
            },
        )
    else:
        for wf_id in ("watchdog", "paired_swap", "po_blocker", "cfo_receipt"):
            deliveries[wf_id] = {
                "delivered": False,
                "mode": "local_fallback",
                "reason": "dispatch_n8n=false",
                "url_configured": bool(cfg["workflows"].get(wf_id)),
            }

    delivered_count = sum(1 for d in deliveries.values() if d.get("delivered"))
    if delivered_count == 4:
        mode = "n8n_live"
        ledger_hint = "All 4 workflows delivered to n8n webhooks"
    elif delivered_count > 0:
        mode = "n8n_partial"
        ledger_hint = f"{delivered_count}/4 workflows delivered to n8n; remainder via local dual-mode"
    else:
        mode = "local_fallback"
        ledger_hint = "n8n asleep — same outcomes via local dual-mode"

    receipt_record["mode"] = mode
    receipt_record["markdown"] = _format_receipt_markdown(receipt_record)
    RECEIPTS[receipt_id] = receipt_record

    workflows = [
        {
            "id": "watchdog",
            "name": "Burnout watchdog",
            "status": "alert" if scan["flagged_count"] else "ok",
            "summary": (
                f"{scan['flagged_count']} of {scan['scanned_regions']} regions in {iso} "
                f"flagged for 2-quarter burnout / ED strain"
                if scan["flagged_count"]
                else f"No high-strain burnout flags in {iso}"
            ),
            "flagged_count": scan["flagged_count"],
            "alerts": scan["alerts"][:3],
            "delivery": deliveries["watchdog"],
        },
        {
            "id": "paired_swap",
            "name": "Paired load + supply swap",
            "status": "ready",
            "summary": f"{swap_summary} · ticket {ticket_id}",
            "ticket_id": ticket_id,
            "requires_role": "ward_ops",
            "approval_links": swap_ticket["approval_links"],
            "fhir_preview": fhir_swap,
            "delivery": deliveries["paired_swap"],
        },
        {
            "id": "po_blocker",
            "name": "PO blocker (500 surgical kits)",
            "status": "blocked" if po_blocked else "ok",
            "summary": (
                f"Intercepted — {donor} surplus saves £{po_gbp:,}"
                if po_blocked
                else "No surplus match"
            ),
            "ticket_id": po_ticket["ticket_id"] if po_ticket else None,
            "requires_role": "pharmacist",
            "approval_links": po_ticket["approval_links"] if po_ticket else None,
            "delivery": deliveries["po_blocker"],
        },
        {
            "id": "cfo_receipt",
            "name": "CFO & SDG 12 receipt",
            "status": "ready",
            "summary": f"Certificate {receipt_id}",
            "receipt_id": receipt_id,
            "receipt_url": receipt_url,
            "requires_role": "cfo",
            "delivery": deliveries["cfo_receipt"],
        },
    ]

    audit_row = _audit(
        "automations.run",
        body.role,
        {"iso3": iso, "receipt_id": receipt_id, "ticket_id": ticket_id, "mode": mode},
    )
    receipt_record["audit_hash"] = audit_row["hash"]
    receipt_record["issued_by_role"] = body.role
    return {
        "mode": mode,
        "workflows": workflows,
        "ledger_hint": ledger_hint,
        "receipt_id": receipt_id,
        "metrics": metrics,
        "deliveries": deliveries,
        "tickets": {
            "paired_swap": swap_ticket,
            "po_blocker": po_ticket,
        },
    }


@app.get("/api/n8n/status")
def n8n_status() -> dict[str, Any]:
    return {
        **n8n_client.n8n_status_summary(),
        "tickets_total": ledger.ticket_count(),
        "tickets_pending": ledger.pending_count(),
        "ledger": ledger.status(),
        "endpoints": {
            "watchdog": "GET /api/n8n/watchdog",
            "paired_swap": "POST /api/n8n/paired-swap",
            "po_blocker": "POST /api/n8n/po-blocker",
            "cfo_receipt": "POST /api/n8n/cfo-receipt",
            "webhook_callback": "POST /api/webhooks/n8n",
            "one_click_approve": "GET /api/webhooks/n8n/approve",
        },
    }


@app.get("/api/n8n/watchdog")
def n8n_watchdog(
    iso3: str | None = None,
    burnout_threshold: float = 68.0,
    ed_threshold: float = 70.0,
    limit: int = 20,
    dispatch: bool = False,
) -> dict[str, Any]:
    if iso3:
        _ensure_country(iso3)
    scan = engine.watchdog_scan(
        iso3=iso3,
        burnout_threshold=burnout_threshold,
        ed_threshold=ed_threshold,
        limit=limit,
    )
    top = scan["alerts"][0] if scan["alerts"] else None
    top_code = top["system_code"] if top else None
    top_name = _region_display(top_code) if top_code else None
    top_msg = (
        f"Top risk: {top_name or top_code} ({top['country_name']}) — "
        f"burnout {top['burnout_index']}→{top['projected_burnout_2q']}, "
        f"ED 4hr {top['ed_4hr_pct']}%→{top['projected_ed_4hr_2q']}%."
        if top
        else "All scanned regions within thresholds."
    )
    payload: dict[str, Any] = {
        "workflow_id": "watchdog",
        "ts": _now(),
        **scan,
        "email_subject": f"ReflowCare Watchdog Alert ({scan['scope']}): {scan['flagged_count']} regions at 2Q strain risk",
        "email_body": (
            f"[ReflowCare Burnout Watchdog] Scope={scan['scope']} · "
            f"{scan['flagged_count']}/{scan['scanned_regions']} regions flagged (2Q horizon).\n"
            f"Scanned {scan['scanned_regions']} regions at thresholds burnout>={burnout_threshold}, "
            f"ed_4hr<={ed_threshold}.\nFlagged: {scan['flagged_count']}.\n{top_msg}"
        ),
    }
    if dispatch:
        payload["delivery"] = n8n_client.dispatch_to_n8n("watchdog", payload)
    scope_iso = (iso3 or "ALL").upper()
    ticket = _create_ticket(
        workflow_id="watchdog",
        iso3=scope_iso if len(scope_iso) == 3 else "GBR",
        required_role="ward_ops",
        summary=(
            f"Staff strain warning for {top_name or top_code or scope_iso}: "
            f"burnout {top['burnout_index']}/100, 6-month ER crash risk"
            if top
            else f"Burnout/ED strain: {scan['flagged_count']}/{scan['scanned_regions']} regions flagged"
        ),
        payload={
            "scan": scan,
            "dispatched": dispatch,
            "system_code": top_code,
            "system_name": top_name,
            "burnout_index": top["burnout_index"] if top else None,
            "projected_burnout_2q": top["projected_burnout_2q"] if top else None,
            "projected_ed_4hr_2q": top["projected_ed_4hr_2q"] if top else None,
            "er_crash_horizon": "6 months" if top else None,
        },
    )
    payload["ticket_id"] = ticket["ticket_id"]
    payload["ticket"] = _enrich_ticket(ticket)
    _audit(
        "watchdog.scan",
        None,
        {
            "scope": scan["scope"],
            "flagged_count": scan["flagged_count"],
            "dispatched": dispatch,
            "ticket_id": ticket["ticket_id"],
        },
    )
    return payload


@app.post("/api/n8n/paired-swap")
def n8n_paired_swap(body: PairedSwapBody) -> dict[str, Any]:
    iso = body.iso3.upper()
    _ensure_country(iso)
    sim = engine.simulate(
        iso,
        body.rebalance_pct,
        body.los_target_days,
        body.vacancy_reduction_pct,
        body.assumptions,
    )
    metrics = engine.rescue_metrics(iso, body.assumptions)
    board = engine.supply_board(iso)
    donor, receiver = _distinct_sister_pair(
        body.donor or board["match"].get("donor"),
        body.receiver or board["match"].get("receiver"),
        iso,
    )
    donor_name = _region_display(donor)
    receiver_name = _region_display(receiver)
    net_positive = sim["gbp_saved"] > 0 and metrics["co2e_tonnes"] > 0
    if not net_positive:
        _audit("swap.dispatch", body.role, {"iso3": iso, "reason": "non_positive_net_impact"}, allowed=False)
        raise HTTPException(422, "Paired swap blocked: net £ and net CO₂e must both be positive")

    fhir_preview = engine.build_fhir_supply_request(iso, donor, receiver, sku="surgical_kit", qty=120)
    summary = (
        f"Move patients from {donor_name or donor or '?'} to {receiver_name or receiver or '?'} · "
        f"-{sim['weeks_cut']}w wait · +{sim['beds_freed']} beds · £{metrics['gbp_rescued']:,}"
    )
    ticket = _create_ticket(
        workflow_id="paired_swap",
        iso3=iso,
        required_role="ward_ops",
        summary=summary,
        payload={
            "simulation": sim,
            "metrics": metrics,
            "fhir_preview": fhir_preview,
            "donor": donor,
            "receiver": receiver,
            "donor_name": donor_name,
            "receiver_name": receiver_name,
        },
    )
    links = ticket["approval_links"]
    response: dict[str, Any] = {
        "workflow_id": "paired_swap",
        "ticket_id": ticket["ticket_id"],
        "status": ticket["status"],
        "required_role": "ward_ops",
        "iso3": iso,
        "donor": donor,
        "receiver": receiver,
        "simulation": sim,
        "metrics": metrics,
        "fhir_preview": fhir_preview,
        "approval_links": links,
        "email_subject": f"ReflowCare patient move ready · {ticket['ticket_id']}",
        "email_body": (
            f"[ReflowCare Paired Swap] {summary} (ticket {ticket['ticket_id']}).\n"
            f"Approve: {links['approve_url']}\n"
            f"Reject: {links['reject_url']}"
        ),
    }
    if body.dispatch_n8n:
        response["delivery"] = n8n_client.dispatch_to_n8n("paired_swap", response)
    _audit("swap.dispatch", body.role, {"iso3": iso, "ticket_id": ticket["ticket_id"], "donor": donor, "receiver": receiver})
    return response


@app.post("/api/n8n/po-blocker")
def n8n_po_blocker(body: POBody) -> dict[str, Any]:
    return _evaluate_po(body)


@app.post("/api/n8n/cfo-receipt")
def n8n_cfo_receipt(body: CfoReceiptBody) -> dict[str, Any]:
    if body.role != "cfo":
        _audit("receipt.issue", body.role, {"iso3": body.iso3.upper()}, allowed=False)
        raise HTTPException(403, "CFO role required to issue CFO & SDG 12 receipt")
    iso = body.iso3.upper()
    _ensure_country(iso)
    metrics = engine.rescue_metrics(iso, body.assumptions)
    receipt_id = str(uuid.uuid4())[:8]
    cfg = n8n_client.get_n8n_config()
    receipt_url = f"{cfg['public_web_url']}/app/receipt/{receipt_id}"
    record: dict[str, Any] = {
        "id": receipt_id,
        "created_at": _now(),
        "mode": "local_fallback",
        "ticket_id": body.ticket_id,
        "receipt_url": receipt_url,
        **metrics,
    }
    record["email_subject"] = f"ReflowCare CFO & SDG 12 Receipt {receipt_id}"
    record["email_body"] = (
        f"Receipt {receipt_id} ({iso}): £{metrics.get('gbp_rescued', 0):,} saved · "
        f"{metrics.get('co2e_tonnes', 0)} t CO₂e cut.\n{receipt_url}"
    )
    record["markdown"] = _format_receipt_markdown(record)
    if body.dispatch_n8n:
        delivery = n8n_client.dispatch_to_n8n("cfo_receipt", record)
        record["delivery"] = delivery
        if delivery.get("delivered"):
            record["mode"] = "n8n_live"
            record["markdown"] = _format_receipt_markdown(record)
    RECEIPTS[receipt_id] = record
    audit_row = _audit("receipt.issue", body.role, {"iso3": iso, "receipt_id": receipt_id, "ticket_id": body.ticket_id})
    record["audit_hash"] = audit_row["hash"]
    return record


def _apply_ticket_decision(
    ticket_id: str,
    approved: bool,
    role: Role,
    actor: str,
    channel: str,
    signature_verified: bool,
    required_role: Role | None = None,
    ungated: bool = False,
) -> dict[str, Any]:
    ticket = ledger.get_ticket(ticket_id)
    expected_role = (ticket or {}).get("required_role") or required_role
    # Hospital-network sessions are not role-gated; act as the ticket's required role.
    if ungated and expected_role:
        role = expected_role
    if expected_role and role != expected_role:
        if ticket is not None:
            ticket["rbac_refused"] = True
            ticket["last_refused_role"] = role
            ticket["last_refused_at"] = _now()
            ledger.save_ticket(ticket)
        _audit(
            "n8n.approval",
            role,
            {
                "ticket_id": ticket_id,
                "iso3": (ticket or {}).get("iso3"),
                "approved": approved,
                "actor": actor,
                "channel": channel,
                "expected_role": expected_role,
                "reason": "role_mismatch",
            },
            allowed=False,
        )
        raise HTTPException(403, f"{expected_role} role required to act on ticket {ticket_id}")

    decision_label = "approved" if approved else "rejected"
    if ticket is not None:
        ticket["status"] = decision_label
        ticket["decided_by"] = actor
        ticket["decided_role"] = role
        ticket["decided_at"] = _now()
        ticket["channel"] = channel
        if approved:
            ticket["fulfillment"] = "in_transit"
            ticket.pop("rbac_refused", None)
        else:
            ticket["fulfillment"] = "none"
        ledger.save_ticket(ticket)

    row = _audit(
        "n8n.approval",
        role,
        {
            "ticket_id": ticket_id,
            "iso3": (ticket or {}).get("iso3"),
            "approved": approved,
            "decision": decision_label,
            "actor": actor,
            "channel": channel,
            "signature_verified": signature_verified,
        },
        allowed=True,
    )
    return {
        "ok": True,
        "audit_id": row["id"],
        "audit_hash": row["hash"],
        "ticket_id": ticket_id,
        "ticket_status": decision_label,
        "ui_stage": _ticket_ui_stage(ticket) if ticket else decision_label,
        "signature_verified": signature_verified,
    }


@app.post("/api/webhooks/n8n")
async def n8n_webhook(body: WebhookBody, request: Request) -> dict[str, Any]:
    raw_body = await request.body()
    sig = request.headers.get("x-reflowcare-signature")
    cfg = n8n_client.get_n8n_config()

    sig_ok = False
    if sig:
        sig_ok = n8n_client.verify_signature(raw_body, sig, cfg["secret"])
        if not sig_ok:
            _audit(
                "n8n.approval",
                body.role,
                {"ticket_id": body.ticket_id, "actor": body.actor, "reason": "invalid_signature"},
                allowed=False,
            )
            raise HTTPException(401, "Invalid webhook signature")
    elif cfg["require_signature"]:
        _audit(
            "n8n.approval",
            body.role,
            {"ticket_id": body.ticket_id, "actor": body.actor, "reason": "missing_signature"},
            allowed=False,
        )
        raise HTTPException(401, "Missing X-ReflowCare-Signature header")

    session_user = sessions.read_session(request.cookies.get(sessions.COOKIE_NAME))
    hospital_session = bool(session_user and (session_user.get("system_code") or session_user.get("demo")))
    return _apply_ticket_decision(
        ticket_id=body.ticket_id,
        approved=body.approved,
        role=body.role,
        actor=body.actor,
        channel=body.channel,
        signature_verified=sig_ok,
        required_role=body.required_role,
        ungated=hospital_session and body.channel == "ui",
    )


@app.get("/api/webhooks/n8n/approve")
def n8n_webhook_approve(
    request: Request,
    ticket_id: str,
    role: Role,
    approved: bool = True,
    actor: str = "mobile-approver",
    channel: str = "gmail",
    sig: str = "",
) -> Any:
    cfg = n8n_client.get_n8n_config()
    if not n8n_client.verify_approval_query(ticket_id, role, approved, sig, cfg["secret"]):
        _audit(
            "n8n.approval",
            role,
            {"ticket_id": ticket_id, "actor": actor, "channel": channel, "reason": "invalid_query_signature"},
            allowed=False,
        )
        raise HTTPException(401, "Invalid or missing approval link signature")

    result = _apply_ticket_decision(
        ticket_id=ticket_id,
        approved=approved,
        role=role,
        actor=actor,
        channel=channel,
        signature_verified=True,
    )

    if "text/html" in (request.headers.get("accept") or "").lower():
        status_word = html.escape(str(result["ticket_status"]).upper())
        safe_ticket = html.escape(ticket_id)
        safe_role = html.escape(role)
        safe_hash = html.escape(str(result["audit_hash"])[:16])
        body_html = (
            "<!doctype html><html><head><meta charset='utf-8'>"
            "<meta name='viewport' content='width=device-width,initial-scale=1'>"
            "<title>ReflowCare Approval</title></head>"
            "<body style='font-family:system-ui,sans-serif;max-width:480px;margin:48px auto;padding:20px;"
            "background:#f8fafc;color:#0f172a'>"
            "<div style='background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px'>"
            f"<h2 style='margin:0 0 8px;color:#0f766e'>ReflowCare Ticket {status_word}</h2>"
            f"<p style='margin:6px 0'><strong>Ticket:</strong> <code>{safe_ticket}</code></p>"
            f"<p style='margin:6px 0'><strong>Role Scope:</strong> <code>{safe_role}</code></p>"
            f"<p style='margin:6px 0'><strong>Audit Hash:</strong> <code>{safe_hash}…</code></p>"
            "</div></body></html>"
        )
        return HTMLResponse(content=body_html)
    return result


@app.get("/api/tickets")
def list_tickets(
    status: str | None = None,
    ui_stage: str | None = None,
    iso3: str | None = None,
) -> list[dict[str, Any]]:
    items = ledger.list_tickets(status=status, iso3=iso3)
    enriched = [_enrich_ticket(t) for t in items]
    if ui_stage:
        enriched = [t for t in enriched if t.get("ui_stage") == ui_stage]
    return enriched


@app.get("/api/tickets/{ticket_id}")
def get_ticket(ticket_id: str) -> dict[str, Any]:
    ticket = ledger.get_ticket(ticket_id)
    if ticket is None:
        raise HTTPException(404, "Ticket not found")
    return _enrich_ticket(ticket)


@app.post("/api/tickets/{ticket_id}/complete")
def complete_ticket(
    ticket_id: str,
    role: Role = Query(default="ward_ops"),
) -> dict[str, Any]:
    ticket = ledger.get_ticket(ticket_id)
    if ticket is None:
        raise HTTPException(404, "Ticket not found")
    if ticket.get("status") not in ("approved", "completed"):
        raise HTTPException(409, "Only approved tickets can be marked completed")
    ticket["status"] = "completed"
    ticket["fulfillment"] = "completed"
    ticket["completed_at"] = _now()
    ticket["completed_by_role"] = role
    ticket.pop("rbac_refused", None)
    ledger.save_ticket(ticket)
    row = _audit(
        "ticket.complete",
        role,
        {"ticket_id": ticket_id, "workflow_id": ticket.get("workflow_id"), "iso3": ticket.get("iso3")},
    )
    return {"ok": True, "ticket": _enrich_ticket(ticket), "audit_hash": row["hash"]}


@app.get("/api/audit")
def audit_log(limit: int = 50) -> list[dict[str, Any]]:
    return ledger.list_audit(limit)


@app.get("/api/ledger/status")
def ledger_status() -> dict[str, Any]:
    return ledger.status()


@app.get("/api/receipt/{receipt_id}")
def receipt(receipt_id: str) -> dict[str, Any]:
    if receipt_id not in RECEIPTS:
        metrics = engine.rescue_metrics("GBR")
        synth: dict[str, Any] = {"id": receipt_id, "created_at": _now(), "mode": "synthetic", **metrics}
        synth["markdown"] = _format_receipt_markdown(synth)
        return synth
    return RECEIPTS[receipt_id]


@app.get("/api/receipt/{receipt_id}/markdown")
def receipt_markdown(receipt_id: str) -> PlainTextResponse:
    data = receipt(receipt_id)
    md = data.get("markdown") or _format_receipt_markdown(data)
    return PlainTextResponse(content=md, media_type="text/markdown")


@app.get("/api/enrichment/status")
def enrichment_status() -> dict[str, Any]:
    processed = load_bundle().get("processed") or {}
    uk = processed.get("uk_rtt") or {}
    uk_regional = processed.get("uk_rtt_regional") or {}
    who_n = len(processed.get("who_workforce_by_iso3") or {})
    oecd_n = int(processed.get("oecd_wait_rows") or 0)
    nhsbsa = processed.get("nhsbsa") or {}
    return {
        "connectors": [
            {
                "id": "nhs_rtt",
                "label": "NHS England RTT",
                "status": "snapshot" if uk.get("available") or uk_regional else "offline",
                "last_fetched": uk.get("period") or None,
                "national": bool(uk.get("available")),
                "regions": len(uk_regional),
            },
            {
                "id": "who_gho",
                "label": "WHO GHO",
                "status": "snapshot" if who_n else "offline",
                "last_fetched": "2026-06" if who_n else None,
            },
            {
                "id": "oecd",
                "label": "OECD Health",
                "status": "snapshot" if oecd_n else "offline",
                "last_fetched": "2024-2025" if oecd_n else None,
            },
            {
                "id": "nhsbsa",
                "label": "NHSBSA medicines",
                "status": "snapshot" if nhsbsa.get("available") else "offline",
                "last_fetched": nhsbsa.get("period_to") if nhsbsa.get("available") else None,
                "rows": nhsbsa.get("rows") or 0,
                "monthly_rows": nhsbsa.get("monthly_rows") or 0,
                "medicines": len(nhsbsa.get("medicine_queries") or []),
            },
            {
                "id": "geography",
                "label": "Region geography",
                "status": "snapshot" if processed.get("geography_rows") else "offline",
                "last_fetched": "L2 overlay" if processed.get("geography_rows") else None,
                "rows": processed.get("geography_rows") or 0,
            },
            {
                "id": "regional_waits_l2",
                "label": "Regional waits (global)",
                "status": "snapshot" if processed.get("regional_waits_l2") else "offline",
                "last_fetched": "L2 overlay" if processed.get("regional_waits_l2") else None,
                "rows": len(processed.get("regional_waits_l2") or {}),
            },
            {
                "id": "regional_footprint_l2",
                "label": "Regional footprints (global)",
                "status": "snapshot" if processed.get("regional_footprint_l2") else "offline",
                "last_fetched": "L2 overlay" if processed.get("regional_footprint_l2") else None,
                "rows": len(processed.get("regional_footprint_l2") or {}),
            },
        ],
        "message": "using cited L2 snapshot extracts by default",
        "processed": processed.get("sources") or {},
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
