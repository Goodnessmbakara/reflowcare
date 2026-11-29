"""Dual-mode ticket + audit ledger: Neon Postgres when DATABASE_URL is set, else memory."""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path
from typing import Any

logger = logging.getLogger("reflowcare.ledger")

_SCHEMA = """
CREATE TABLE IF NOT EXISTS tickets (
  ticket_id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  iso3 TEXT NOT NULL,
  required_role TEXT NOT NULL,
  status TEXT NOT NULL,
  fulfillment TEXT NOT NULL DEFAULT 'none',
  summary TEXT NOT NULL,
  kind TEXT,
  created_at TEXT NOT NULL,
  decided_at TEXT,
  decided_by TEXT,
  decided_role TEXT,
  channel TEXT,
  completed_at TEXT,
  completed_by_role TEXT,
  rbac_refused BOOLEAN NOT NULL DEFAULT FALSE,
  last_refused_role TEXT,
  last_refused_at TEXT,
  approval_links JSONB,
  payload JSONB,
  raw JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS tickets_iso3_idx ON tickets (iso3);
CREATE INDEX IF NOT EXISTS tickets_status_idx ON tickets (status);
CREATE INDEX IF NOT EXISTS tickets_created_idx ON tickets (created_at DESC);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  ts TEXT NOT NULL,
  action TEXT NOT NULL,
  role TEXT,
  allowed BOOLEAN NOT NULL,
  detail JSONB NOT NULL,
  prev_hash TEXT NOT NULL,
  hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_events_created_idx ON audit_events (created_at DESC);
"""


def _load_dotenv() -> None:
    try:
        from dotenv import load_dotenv
    except ImportError:
        return
    env_path = Path(__file__).resolve().parent / ".env"
    if env_path.exists():
        load_dotenv(env_path, override=False)


def _database_url() -> str:
    _load_dotenv()
    return (
        (os.getenv("DATABASE_URL") or "").strip()
        or (os.getenv("POSTGRES_URL") or "").strip()
        or (os.getenv("POSTGRES_PRISMA_URL") or "").strip()
    )


class LedgerStore:
    def __init__(self) -> None:
        self.mode: str = "memory"
        self._tickets: dict[str, dict[str, Any]] = {}
        self._audit: list[dict[str, Any]] = []
        self._conninfo: str | None = None
        self._init_error: str | None = None

    def init(self) -> str:
        url = _database_url()
        if not url:
            self.mode = "memory"
            self._init_error = None
            logger.info("Ledger store: memory (DATABASE_URL unset)")
            return self.mode
        try:
            import psycopg

            # Neon pooled URLs often use sslmode=require; psycopg accepts the URI as-is.
            with psycopg.connect(url, connect_timeout=15) as conn:
                conn.execute(_SCHEMA)
                conn.commit()
            self._conninfo = url
            self.mode = "neon"
            self._hydrate_from_neon()
            logger.info("Ledger store: neon (%s tickets, %s audit rows)", len(self._tickets), len(self._audit))
            return self.mode
        except Exception as exc:  # noqa: BLE001 — fall soft for judging
            self.mode = "memory"
            self._conninfo = None
            self._init_error = str(exc)
            logger.warning("Ledger store: memory fallback (%s)", exc)
            return self.mode

    def connection_url(self) -> str | None:
        return self._conninfo if self.mode == "neon" else None

    def status(self) -> dict[str, Any]:
        return {
            "mode": self.mode,
            "neon_configured": bool(_database_url()),
            "tickets": len(self._tickets) if self.mode == "memory" else self.ticket_count(),
            "audit_rows": len(self._audit) if self.mode == "memory" else self.audit_count(),
            "init_error": self._init_error,
        }

    def _connect(self):
        import psycopg

        assert self._conninfo
        return psycopg.connect(self._conninfo, connect_timeout=15)

    def _hydrate_from_neon(self) -> None:
        if not self._conninfo:
            return
        with self._connect() as conn:
            tickets = conn.execute("SELECT raw FROM tickets ORDER BY created_at ASC").fetchall()
            self._tickets = {row[0]["ticket_id"]: dict(row[0]) for row in tickets if row[0]}
            audits = conn.execute(
                "SELECT id, ts, action, role, allowed, detail, prev_hash, hash "
                "FROM audit_events ORDER BY created_at DESC LIMIT 500"
            ).fetchall()
            self._audit = [
                {
                    "id": r[0],
                    "ts": r[1],
                    "action": r[2],
                    "role": r[3],
                    "allowed": r[4],
                    "detail": r[5] if isinstance(r[5], dict) else json.loads(r[5] or "{}"),
                    "prev_hash": r[6],
                    "hash": r[7],
                }
                for r in audits
            ]

    def save_ticket(self, ticket: dict[str, Any]) -> dict[str, Any]:
        tid = ticket["ticket_id"]
        self._tickets[tid] = ticket
        if self.mode != "neon" or not self._conninfo:
            return ticket
        try:
            with self._connect() as conn:
                conn.execute(
                    """
                    INSERT INTO tickets (
                      ticket_id, workflow_id, iso3, required_role, status, fulfillment,
                      summary, kind, created_at, decided_at, decided_by, decided_role,
                      channel, completed_at, completed_by_role, rbac_refused,
                      last_refused_role, last_refused_at, approval_links, payload, raw, updated_at
                    ) VALUES (
                      %(ticket_id)s, %(workflow_id)s, %(iso3)s, %(required_role)s, %(status)s, %(fulfillment)s,
                      %(summary)s, %(kind)s, %(created_at)s, %(decided_at)s, %(decided_by)s, %(decided_role)s,
                      %(channel)s, %(completed_at)s, %(completed_by_role)s, %(rbac_refused)s,
                      %(last_refused_role)s, %(last_refused_at)s, %(approval_links)s::jsonb, %(payload)s::jsonb,
                      %(raw)s::jsonb, NOW()
                    )
                    ON CONFLICT (ticket_id) DO UPDATE SET
                      workflow_id = EXCLUDED.workflow_id,
                      iso3 = EXCLUDED.iso3,
                      required_role = EXCLUDED.required_role,
                      status = EXCLUDED.status,
                      fulfillment = EXCLUDED.fulfillment,
                      summary = EXCLUDED.summary,
                      kind = EXCLUDED.kind,
                      decided_at = EXCLUDED.decided_at,
                      decided_by = EXCLUDED.decided_by,
                      decided_role = EXCLUDED.decided_role,
                      channel = EXCLUDED.channel,
                      completed_at = EXCLUDED.completed_at,
                      completed_by_role = EXCLUDED.completed_by_role,
                      rbac_refused = EXCLUDED.rbac_refused,
                      last_refused_role = EXCLUDED.last_refused_role,
                      last_refused_at = EXCLUDED.last_refused_at,
                      approval_links = EXCLUDED.approval_links,
                      payload = EXCLUDED.payload,
                      raw = EXCLUDED.raw,
                      updated_at = NOW()
                    """,
                    {
                        "ticket_id": tid,
                        "workflow_id": ticket.get("workflow_id"),
                        "iso3": ticket.get("iso3"),
                        "required_role": ticket.get("required_role"),
                        "status": ticket.get("status"),
                        "fulfillment": ticket.get("fulfillment") or "none",
                        "summary": ticket.get("summary") or "",
                        "kind": ticket.get("kind"),
                        "created_at": ticket.get("created_at"),
                        "decided_at": ticket.get("decided_at"),
                        "decided_by": ticket.get("decided_by"),
                        "decided_role": ticket.get("decided_role"),
                        "channel": ticket.get("channel"),
                        "completed_at": ticket.get("completed_at"),
                        "completed_by_role": ticket.get("completed_by_role"),
                        "rbac_refused": bool(ticket.get("rbac_refused")),
                        "last_refused_role": ticket.get("last_refused_role"),
                        "last_refused_at": ticket.get("last_refused_at"),
                        "approval_links": json.dumps(ticket.get("approval_links") or {}),
                        "payload": json.dumps(ticket.get("payload") or {}),
                        "raw": json.dumps(ticket, default=str),
                    },
                )
                conn.commit()
        except Exception as exc:  # noqa: BLE001
            logger.warning("Neon ticket save failed; memory kept (%s)", exc)
        return ticket

    def get_ticket(self, ticket_id: str) -> dict[str, Any] | None:
        if self.mode == "neon" and self._conninfo:
            try:
                with self._connect() as conn:
                    row = conn.execute(
                        "SELECT raw FROM tickets WHERE ticket_id = %s",
                        (ticket_id,),
                    ).fetchone()
                    if row and row[0]:
                        ticket = dict(row[0])
                        self._tickets[ticket_id] = ticket
                        return ticket
            except Exception as exc:  # noqa: BLE001
                logger.warning("Neon ticket get failed; trying memory (%s)", exc)
        return self._tickets.get(ticket_id)

    def list_tickets(
        self,
        status: str | None = None,
        iso3: str | None = None,
    ) -> list[dict[str, Any]]:
        if self.mode == "neon" and self._conninfo:
            try:
                clauses: list[str] = []
                params: list[Any] = []
                if status:
                    clauses.append("status = %s")
                    params.append(status)
                if iso3:
                    clauses.append("iso3 = %s")
                    params.append(iso3.upper())
                where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
                with self._connect() as conn:
                    rows = conn.execute(
                        f"SELECT raw FROM tickets {where} ORDER BY created_at DESC",
                        params,
                    ).fetchall()
                items = [dict(r[0]) for r in rows if r[0]]
                for t in items:
                    self._tickets[t["ticket_id"]] = t
                return items
            except Exception as exc:  # noqa: BLE001
                logger.warning("Neon ticket list failed; using memory (%s)", exc)

        items = list(self._tickets.values())
        if status:
            items = [t for t in items if t.get("status") == status]
        if iso3:
            iso = iso3.upper()
            items = [t for t in items if t.get("iso3") == iso]
        return list(reversed(items))

    def ticket_count(self) -> int:
        if self.mode == "neon" and self._conninfo:
            try:
                with self._connect() as conn:
                    return int(conn.execute("SELECT COUNT(*) FROM tickets").fetchone()[0])
            except Exception:  # noqa: BLE001
                pass
        return len(self._tickets)

    def pending_count(self) -> int:
        if self.mode == "neon" and self._conninfo:
            try:
                with self._connect() as conn:
                    return int(
                        conn.execute(
                            "SELECT COUNT(*) FROM tickets WHERE status = %s",
                            ("pending_approval",),
                        ).fetchone()[0]
                    )
            except Exception:  # noqa: BLE001
                pass
        return sum(1 for t in self._tickets.values() if t.get("status") == "pending_approval")

    def latest_audit_hash(self) -> str:
        if self._audit:
            return str(self._audit[0].get("hash") or "GENESIS")
        if self.mode == "neon" and self._conninfo:
            try:
                with self._connect() as conn:
                    row = conn.execute(
                        "SELECT hash FROM audit_events ORDER BY created_at DESC LIMIT 1"
                    ).fetchone()
                    if row:
                        return str(row[0])
            except Exception:  # noqa: BLE001
                pass
        return "GENESIS"

    def append_audit(self, row: dict[str, Any]) -> dict[str, Any]:
        self._audit.insert(0, row)
        if self.mode != "neon" or not self._conninfo:
            return row
        try:
            with self._connect() as conn:
                conn.execute(
                    """
                    INSERT INTO audit_events (id, ts, action, role, allowed, detail, prev_hash, hash)
                    VALUES (%(id)s, %(ts)s, %(action)s, %(role)s, %(allowed)s, %(detail)s::jsonb, %(prev_hash)s, %(hash)s)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    {
                        "id": row["id"],
                        "ts": row["ts"],
                        "action": row["action"],
                        "role": row.get("role"),
                        "allowed": bool(row.get("allowed", True)),
                        "detail": json.dumps(row.get("detail") or {}, default=str),
                        "prev_hash": row["prev_hash"],
                        "hash": row["hash"],
                    },
                )
                conn.commit()
        except Exception as exc:  # noqa: BLE001
            logger.warning("Neon audit append failed; memory kept (%s)", exc)
        return row

    def list_audit(self, limit: int = 50) -> list[dict[str, Any]]:
        limit = max(1, min(int(limit or 50), 200))
        if self.mode == "neon" and self._conninfo:
            try:
                with self._connect() as conn:
                    rows = conn.execute(
                        "SELECT id, ts, action, role, allowed, detail, prev_hash, hash "
                        "FROM audit_events ORDER BY created_at DESC LIMIT %s",
                        (limit,),
                    ).fetchall()
                items = [
                    {
                        "id": r[0],
                        "ts": r[1],
                        "action": r[2],
                        "role": r[3],
                        "allowed": r[4],
                        "detail": r[5] if isinstance(r[5], dict) else json.loads(r[5] or "{}"),
                        "prev_hash": r[6],
                        "hash": r[7],
                    }
                    for r in rows
                ]
                self._audit = items + [a for a in self._audit if a["id"] not in {i["id"] for i in items}]
                return items
            except Exception as exc:  # noqa: BLE001
                logger.warning("Neon audit list failed; using memory (%s)", exc)
        return self._audit[:limit]

    def audit_count(self) -> int:
        if self.mode == "neon" and self._conninfo:
            try:
                with self._connect() as conn:
                    return int(conn.execute("SELECT COUNT(*) FROM audit_events").fetchone()[0])
            except Exception:  # noqa: BLE001
                pass
        return len(self._audit)


store = LedgerStore()
