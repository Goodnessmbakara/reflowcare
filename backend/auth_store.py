"""User accounts on the existing Neon ledger, or in memory when DATABASE_URL is unset."""

from __future__ import annotations

import hashlib
import hmac
import logging
import os
import threading
import uuid
from typing import Any

logger = logging.getLogger("reflowcare.auth")

ROLES = ("ward_ops", "pharmacist", "cfo")
DEMO_PASSWORD_DEFAULT = "reflow-demo"

_SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  facility_name TEXT NOT NULL,
  iso3 TEXT NOT NULL,
  bed_count INTEGER NOT NULL,
  demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
"""

DEMO_ACCOUNTS: tuple[dict[str, Any], ...] = (
    {
        "email": "ward.ops@reflowcare.demo",
        "name": "Ward Operations Lead",
        "role": "ward_ops",
        "facility_name": "ReflowCare Demo Trust",
        "iso3": "GBR",
        "bed_count": 850,
    },
    {
        "email": "pharmacy@reflowcare.demo",
        "name": "Regional Chief Pharmacist",
        "role": "pharmacist",
        "facility_name": "ReflowCare Demo Trust",
        "iso3": "GBR",
        "bed_count": 850,
    },
    {
        "email": "cfo@reflowcare.demo",
        "name": "Health Authority CFO",
        "role": "cfo",
        "facility_name": "ReflowCare Demo Trust",
        "iso3": "GBR",
        "bed_count": 850,
    },
)


def demo_password() -> str:
    return (os.getenv("REFLOWCARE_DEMO_PASSWORD") or DEMO_PASSWORD_DEFAULT).strip() or DEMO_PASSWORD_DEFAULT


def demo_login_enabled() -> bool:
    raw = (os.getenv("REFLOWCARE_DEMO_LOGIN") or "true").strip().lower()
    return raw not in ("0", "false", "no", "off")


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    n = 2**14
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=n, r=8, p=1, dklen=32)
    return f"scrypt${n}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        scheme, n_raw, salt_hex, hash_hex = stored.split("$")
        if scheme != "scrypt":
            return False
        digest = hashlib.scrypt(
            password.encode("utf-8"),
            salt=bytes.fromhex(salt_hex),
            n=int(n_raw),
            r=8,
            p=1,
            dklen=32,
        )
        return hmac.compare_digest(digest, bytes.fromhex(hash_hex))
    except (ValueError, TypeError):
        return False


def public_user(row: dict[str, Any], **overrides: Any) -> dict[str, Any]:
    data = {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
        "role": row["role"],
        "facility_name": row["facility_name"],
        "iso3": row["iso3"],
        "bed_count": int(row["bed_count"]),
        "demo": bool(row.get("demo")),
        "system_code": row.get("system_code"),
    }
    data.update(overrides)
    return data


class AuthStore:
    def __init__(self) -> None:
        self.mode = "memory"
        self._conninfo: str | None = None
        self._users: dict[str, dict[str, Any]] = {}
        self._lock = threading.Lock()
        self._init_error: str | None = None

    def init(self, database_url: str | None) -> str:
        self._users = {}
        self._conninfo = None
        self._init_error = None
        if not database_url:
            self.mode = "memory"
            self._seed()
            logger.info("Auth store: memory (ledger has no database)")
            return self.mode
        try:
            import psycopg

            with psycopg.connect(database_url, connect_timeout=15) as conn:
                conn.execute(_SCHEMA)
                conn.commit()
            self._conninfo = database_url
            self.mode = "neon"
            self._seed()
            logger.info("Auth store: neon")
            return self.mode
        except Exception as exc:  # noqa: BLE001 — same soft fallback as the ledger
            self.mode = "memory"
            self._conninfo = None
            self._init_error = str(exc)
            self._seed()
            logger.warning("Auth store: memory fallback (%s)", exc)
            return self.mode

    def status(self) -> dict[str, Any]:
        return {
            "mode": self.mode,
            "demo_login": demo_login_enabled(),
            "init_error": self._init_error,
        }

    def _seed(self) -> None:
        password = demo_password()
        for account in DEMO_ACCOUNTS:
            existing = self.get_by_email(account["email"])
            if existing:
                if existing.get("demo") and not verify_password(password, existing["password_hash"]):
                    self._set_password(existing["id"], password)
                continue
            self.create_user(
                email=account["email"],
                password=password,
                name=account["name"],
                role=account["role"],
                facility_name=account["facility_name"],
                iso3=account["iso3"],
                bed_count=account["bed_count"],
                demo=True,
            )

    def _set_password(self, user_id: str, password: str) -> None:
        hashed = hash_password(password)
        if self.mode == "neon" and self._conninfo:
            import psycopg

            with psycopg.connect(self._conninfo, connect_timeout=15) as conn:
                conn.execute(
                    "UPDATE users SET password_hash = %s WHERE id = %s AND demo = TRUE",
                    (hashed, user_id),
                )
                conn.commit()
            return
        with self._lock:
            if user_id in self._users:
                self._users[user_id]["password_hash"] = hashed

    def create_user(
        self,
        *,
        email: str,
        password: str,
        name: str,
        role: str,
        facility_name: str,
        iso3: str,
        bed_count: int,
        demo: bool = False,
    ) -> dict[str, Any]:
        if role not in ROLES:
            raise ValueError("Unknown role")
        row = {
            "id": str(uuid.uuid4()),
            "email": email,
            "password_hash": hash_password(password),
            "name": name,
            "role": role,
            "facility_name": facility_name,
            "iso3": iso3,
            "bed_count": int(bed_count),
            "demo": demo,
        }
        if self.mode == "neon" and self._conninfo:
            self._insert_neon(row)
        else:
            with self._lock:
                if any(user["email"] == email for user in self._users.values()):
                    raise ValueError("email_taken")
                self._users[row["id"]] = row
        return public_user(row)

    def _insert_neon(self, row: dict[str, Any]) -> None:
        import psycopg
        from psycopg.errors import UniqueViolation

        try:
            with psycopg.connect(self._conninfo, connect_timeout=15) as conn:
                conn.execute(
                    """
                    INSERT INTO users (
                      id, email, password_hash, name, role, facility_name, iso3, bed_count, demo
                    ) VALUES (
                      %(id)s, %(email)s, %(password_hash)s, %(name)s, %(role)s,
                      %(facility_name)s, %(iso3)s, %(bed_count)s, %(demo)s
                    )
                    """,
                    row,
                )
                conn.commit()
        except UniqueViolation as exc:
            raise ValueError("email_taken") from exc

    def _row_from_db(self, record: dict[str, Any]) -> dict[str, Any]:
        return {
            "id": record["id"],
            "email": record["email"],
            "password_hash": record["password_hash"],
            "name": record["name"],
            "role": record["role"],
            "facility_name": record["facility_name"],
            "iso3": record["iso3"],
            "bed_count": int(record["bed_count"]),
            "demo": bool(record["demo"]),
        }

    def get_by_email(self, email: str) -> dict[str, Any] | None:
        if self.mode == "neon" and self._conninfo:
            import psycopg
            from psycopg.rows import dict_row

            with psycopg.connect(self._conninfo, connect_timeout=15, row_factory=dict_row) as conn:
                record = conn.execute("SELECT * FROM users WHERE email = %s", (email,)).fetchone()
            return self._row_from_db(record) if record else None
        with self._lock:
            for user in self._users.values():
                if user["email"] == email:
                    return dict(user)
        return None

    def get_by_id(self, user_id: str) -> dict[str, Any] | None:
        if self.mode == "neon" and self._conninfo:
            import psycopg
            from psycopg.rows import dict_row

            with psycopg.connect(self._conninfo, connect_timeout=15, row_factory=dict_row) as conn:
                record = conn.execute("SELECT * FROM users WHERE id = %s", (user_id,)).fetchone()
            return self._row_from_db(record) if record else None
        with self._lock:
            user = self._users.get(user_id)
            return dict(user) if user else None

    def authenticate(self, email: str, password: str) -> dict[str, Any] | None:
        user = self.get_by_email(email)
        if not user or not verify_password(password, user["password_hash"]):
            return None
        return public_user(user)

    def demo_account(self, role: str) -> dict[str, Any] | None:
        for account in DEMO_ACCOUNTS:
            if account["role"] == role:
                user = self.get_by_email(account["email"])
                return public_user(user) if user else None
        return None


store = AuthStore()
