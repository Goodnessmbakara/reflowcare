"""Stdlib-only n8n webhook dispatcher, HMAC signing, and dual-mode config."""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

WORKFLOW_ENV_KEYS: dict[str, tuple[str, str]] = {
    "watchdog": ("N8N_WEBHOOK_WATCHDOG", "reflowcare-watchdog"),
    "paired_swap": ("N8N_WEBHOOK_PAIRED_SWAP", "reflowcare-paired-swap"),
    "po_blocker": ("N8N_WEBHOOK_PO_BLOCKER", "reflowcare-po-blocker"),
    "cfo_receipt": ("N8N_WEBHOOK_CFO_RECEIPT", "reflowcare-cfo-receipt"),
}

DEFAULT_SECRET = "reflowcare-dev-secret"


def get_n8n_config() -> dict[str, Any]:
    """Read n8n webhook URLs, signing settings, and public callback URLs from env."""
    base_url = (os.getenv("N8N_WEBHOOK_BASE_URL") or "").strip().rstrip("/")
    secret = (os.getenv("N8N_WEBHOOK_SECRET") or DEFAULT_SECRET).strip() or DEFAULT_SECRET
    require_sig = (os.getenv("N8N_REQUIRE_SIGNATURE") or "").strip().lower() in {"1", "true", "yes"}
    try:
        timeout_seconds = max(0.5, float(os.getenv("N8N_TIMEOUT_SECONDS") or 4.0))
    except ValueError:
        timeout_seconds = 4.0

    public_api_url = (os.getenv("REFLOWCARE_PUBLIC_API_URL") or "http://127.0.0.1:8000").strip().rstrip("/")
    public_web_url = (os.getenv("REFLOWCARE_PUBLIC_WEB_URL") or "http://localhost:3000").strip().rstrip("/")

    workflows: dict[str, str | None] = {}
    for wf_id, (env_key, default_slug) in WORKFLOW_ENV_KEYS.items():
        override = (os.getenv(env_key) or "").strip()
        if override:
            workflows[wf_id] = override
        elif base_url:
            workflows[wf_id] = f"{base_url}/{default_slug}"
        else:
            workflows[wf_id] = None

    return {
        "base_url": base_url or None,
        "workflows": workflows,
        "secret": secret,
        "using_default_secret": secret == DEFAULT_SECRET,
        "require_signature": require_sig,
        "timeout_seconds": timeout_seconds,
        "public_api_url": public_api_url,
        "public_web_url": public_web_url,
    }


def sign_payload(raw_bytes: bytes, secret: str) -> str:
    """Return sha256=<hex> HMAC signature for outbound or inbound webhook bodies."""
    digest = hmac.new(secret.encode("utf-8"), raw_bytes, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def verify_signature(raw_bytes: bytes, header_sig: str | None, secret: str) -> bool:
    """Verify an X-ReflowCare-Signature header using constant-time comparison."""
    if not header_sig:
        return False
    provided = header_sig.strip()
    if provided.lower().startswith("sha256="):
        provided = provided[7:].strip()
    expected = hmac.new(secret.encode("utf-8"), raw_bytes, hashlib.sha256).hexdigest()
    return hmac.compare_digest(provided.lower(), expected.lower())


def sign_approval_query(ticket_id: str, role: str, approved: bool, secret: str) -> str:
    """Compute HMAC-SHA256 hex signature for 1-click GET approval links."""
    msg = f"{ticket_id}:{role}:{str(approved).lower()}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()


def verify_approval_query(ticket_id: str, role: str, approved: bool, sig: str | None, secret: str) -> bool:
    """Verify 1-click GET approval link signature using constant-time comparison."""
    if not sig:
        return False
    expected = sign_approval_query(ticket_id, role, approved, secret)
    return hmac.compare_digest(sig.strip().lower(), expected.lower())


def build_approval_links(ticket_id: str, required_role: str) -> dict[str, str]:
    """Build signed 1-click approve/reject URLs plus POST webhook callback URL."""
    cfg = get_n8n_config()
    api_base = cfg["public_api_url"]
    secret = cfg["secret"]

    def _link(approved: bool) -> str:
        sig = sign_approval_query(ticket_id, required_role, approved, secret)
        qs = urllib.parse.urlencode(
            {
                "ticket_id": ticket_id,
                "role": required_role,
                "approved": str(approved).lower(),
                "sig": sig,
            }
        )
        return f"{api_base}/api/webhooks/n8n/approve?{qs}"

    return {
        "approve_url": _link(True),
        "reject_url": _link(False),
        "webhook_url": f"{api_base}/api/webhooks/n8n",
    }


def dispatch_to_n8n(workflow_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    """POST signed JSON payload to n8n webhook if configured; soft-fail to local_fallback."""
    cfg = get_n8n_config()
    url = cfg["workflows"].get(workflow_id)
    if not url:
        return {
            "delivered": False,
            "mode": "local_fallback",
            "reason": "webhook_not_configured",
            "url_configured": False,
        }

    raw_bytes = json.dumps(payload, separators=(",", ":"), default=str).encode("utf-8")
    sig = sign_payload(raw_bytes, cfg["secret"])
    headers = {
        "Content-Type": "application/json",
        "X-ReflowCare-Signature": sig,
        "X-ReflowCare-Event": f"reflowcare.{workflow_id}",
        "X-ReflowCare-Timestamp": str(int(time.time())),
    }
    req = urllib.request.Request(url, data=raw_bytes, headers=headers, method="POST")

    try:
        with urllib.request.urlopen(req, timeout=cfg["timeout_seconds"]) as resp:
            status = getattr(resp, "status", 200)
            body_text = resp.read().decode("utf-8", errors="replace")
            parsed: Any
            try:
                parsed = json.loads(body_text) if body_text else None
            except json.JSONDecodeError:
                parsed = body_text[:200]
            return {
                "delivered": True,
                "mode": "n8n_live",
                "status_code": status,
                "url_configured": True,
                "response": parsed,
            }
    except urllib.error.HTTPError as exc:
        return {
            "delivered": False,
            "mode": "local_fallback",
            "url_configured": True,
            "status_code": exc.code,
            "reason": f"HTTP {exc.code}: {exc.reason}",
        }
    except urllib.error.URLError as exc:
        return {
            "delivered": False,
            "mode": "local_fallback",
            "url_configured": True,
            "reason": str(exc.reason),
        }
    except TimeoutError as exc:
        return {
            "delivered": False,
            "mode": "local_fallback",
            "url_configured": True,
            "reason": f"timeout: {exc}",
        }
    except Exception as exc:  # pragma: no cover - defensive fallback
        return {
            "delivered": False,
            "mode": "local_fallback",
            "url_configured": True,
            "reason": str(exc),
        }


def n8n_status_summary() -> dict[str, Any]:
    """Return safe n8n configuration diagnostics without exposing secrets or full URLs."""
    cfg = get_n8n_config()
    configured_map = {wf_id: bool(url) for wf_id, url in cfg["workflows"].items()}
    return {
        "live_configured": any(configured_map.values()),
        "workflows": configured_map,
        "require_signature": cfg["require_signature"],
        "using_default_secret": cfg["using_default_secret"],
        "timeout_seconds": cfg["timeout_seconds"],
        "public_api_url": cfg["public_api_url"],
        "public_web_url": cfg["public_web_url"],
    }
