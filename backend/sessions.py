"""HMAC session tokens stored in an httpOnly cookie. No extra auth provider."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
from typing import Any

COOKIE_NAME = "reflow_session"
SESSION_SECONDS = 60 * 60 * 24 * 7
_DEV_SECRET = "reflowcare-dev-auth-not-for-production"


def auth_secret() -> bytes:
    raw = (os.getenv("AUTH_SECRET") or "").strip()
    if raw:
        return raw.encode("utf-8")
    return _DEV_SECRET.encode("utf-8")


def secret_configured() -> bool:
    return bool((os.getenv("AUTH_SECRET") or "").strip())


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def _b64decode(data: str) -> bytes:
    pad = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + pad)


def sign_session(user: dict[str, Any]) -> str:
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "facility_name": user["facility_name"],
        "iso3": user["iso3"],
        "bed_count": int(user["bed_count"]),
        "demo": bool(user.get("demo")),
        "system_code": (user.get("system_code") or None),
        "exp": int(time.time()) + SESSION_SECONDS,
    }
    body = _b64(json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8"))
    signature = hmac.new(auth_secret(), body.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{body}.{signature}"


def read_session(token: str | None) -> dict[str, Any] | None:
    if not token or "." not in token:
        return None
    body, signature = token.split(".", 1)
    expected = hmac.new(auth_secret(), body.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        return None
    try:
        payload = json.loads(_b64decode(body))
    except (ValueError, json.JSONDecodeError):
        return None
    if not isinstance(payload, dict):
        return None
    if int(payload.get("exp") or 0) < int(time.time()):
        return None
    required = ("sub", "email", "name", "role", "facility_name", "iso3", "bed_count")
    if any(payload.get(key) in (None, "") for key in required):
        return None
    return {
        "id": payload["sub"],
        "email": payload["email"],
        "name": payload["name"],
        "role": payload["role"],
        "facility_name": payload["facility_name"],
        "iso3": payload["iso3"],
        "bed_count": int(payload["bed_count"]),
        "demo": bool(payload.get("demo")),
        "system_code": payload.get("system_code") or None,
    }
