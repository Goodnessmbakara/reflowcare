"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { useRole } from "@/lib/role-context";
import { SourceBadge } from "@/components/SourceBadge";

type Workflow = {
  id: string;
  name: string;
  status: string;
  summary: string;
  ticket_id?: string;
  receipt_id?: string;
  requires_role?: string;
};

export default function AutopilotPage() {
  const { role, requireRole } = useRole();
  const { assumptions } = useAssumptions();
  const [iso3, setIso3] = useState("GBR");
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [mode, setMode] = useState<string | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [ledger, setLedger] = useState<Record<string, unknown>[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function runAll() {
    setError(null);
    try {
      const res = (await api.automations(iso3, role, assumptions)) as {
        mode: string;
        workflows: Workflow[];
        receipt_id: string;
      };
      setMode(res.mode);
      setWorkflows(res.workflows);
      setReceiptId(res.receipt_id);
      const audit = await api.audit();
      setLedger(audit.slice(0, 8));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Run failed");
    }
  }

  async function approveTicket(ticketId: string, needed: "ward_ops" | "pharmacist" | "cfo") {
    if (!requireRole(needed, "Approve autopilot ticket")) {
      try {
        await api.webhook({ ticket_id: ticketId, approved: false, role, actor: "demo" });
      } catch {
        /* ignore */
      }
      return;
    }
    await api.webhook({ ticket_id: ticketId, approved: true, role, actor: "demo" });
    const audit = await api.audit();
    setLedger(audit.slice(0, 8));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-reflow-teal-deep">Autopilot</h1>
          <p className="text-sm text-slate-500">
            Four live workflows · n8n dual-mode fallback · role-locked approvals.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <input
            value={iso3}
            maxLength={3}
            onChange={(e) => setIso3(e.target.value.toUpperCase())}
            className="min-h-[44px] w-24 rounded-lg border border-slate-200 px-2.5 py-2 text-base sm:text-sm"
          />
          <button
            type="button"
            onClick={runAll}
            className="min-h-[44px] flex-1 rounded-lg bg-reflow-teal px-4 py-2 text-sm font-bold text-white sm:flex-none"
          >
            Run all 4
          </button>
        </div>
      </div>

      {mode && (
        <p className="text-xs text-slate-500">
          Mode: <span className="font-semibold text-reflow-teal">{mode}</span>{" "}
          <SourceBadge layer="L1" />
        </p>
      )}
      {error && <p className="text-sm text-health-red">{error}</p>}

      <div className="grid gap-3 md:grid-cols-2">
        {workflows.map((w) => (
          <div key={w.id} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-bold text-reflow-teal-deep">{w.name}</h2>
              <span className="shrink-0 rounded bg-mist px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                {w.status}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-600">{w.summary}</p>
            {w.ticket_id && (
              <button
                type="button"
                onClick={() => approveTicket(w.ticket_id!, "ward_ops")}
                className="mt-2 inline-flex min-h-[36px] items-center text-xs font-semibold text-reflow-teal"
              >
                Approve ticket (Ward Ops)
              </button>
            )}
            {w.receipt_id && (
              <Link
                href={`/app/receipt/${w.receipt_id}`}
                className="mt-2 inline-flex min-h-[36px] items-center text-xs font-semibold text-reflow-teal"
              >
                Open CFO receipt →
              </Link>
            )}
          </div>
        ))}
      </div>

      {receiptId && (
        <Link
          href={`/app/receipt/${receiptId}`}
          className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-reflow-teal"
        >
          Latest receipt {receiptId}
        </Link>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-bold text-reflow-teal">Activity ledger</h2>
          <Link href="/app/audit" className="text-xs font-semibold text-slate-500">
            Full audit →
          </Link>
        </div>
        <ul className="space-y-2">
          {ledger.map((row) => (
            <li
              key={String(row.id)}
              className="break-words rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600"
            >
              <span className="font-semibold text-reflow-teal">{String(row.action)}</span> ·{" "}
              {String(row.role ?? "public")} · {String(row.ts)}
              {row.allowed === false && (
                <span className="ml-2 text-health-red">refused</span>
              )}
            </li>
          ))}
          {!ledger.length && (
            <li className="text-xs text-slate-500">Run autopilot to populate the ledger.</li>
          )}
        </ul>
      </section>
    </div>
  );
}
