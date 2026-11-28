"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function AuditPage() {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .audit()
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }, []);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <p className="eyebrow text-eco-teal">Immutable Governance Log</p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-3xl">
          Audit ledger
        </h1>
        <p className="mt-2 text-[15px] leading-[1.55] text-slate-600">
          Append-only who / role scope / action / timestamp — IAM hook for Victor &amp; Keyao.
        </p>
      </div>
      {error && <p className="text-sm text-health-red">{error}</p>}

      <div className="divide-y divide-slate-200 border border-slate-200 bg-white sm:hidden">
        {rows.map((r) => (
          <div key={String(r.id)} className="p-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono font-semibold text-reflow-teal-deep">{String(r.action)}</p>
              {r.allowed === false ? (
                <span className="shrink-0 bg-health-red/10 px-2 py-0.5 font-mono text-[10px] font-bold text-health-red">
                  No
                </span>
              ) : (
                <span className="shrink-0 bg-ok-green/10 px-2 py-0.5 font-mono text-[10px] font-bold text-ok-green">
                  Yes
                </span>
              )}
            </div>
            <p className="mt-1 font-mono text-slate-600">Role: {String(r.role ?? "—")}</p>
            <p className="mt-1 break-all font-mono text-[11px] text-slate-500 tabular-nums">
              {String(r.ts)}
            </p>
          </div>
        ))}
        {!rows.length && (
          <div className="px-4 py-8 text-center text-sm text-slate-500">
            No audit rows yet — run a rescue or autopilot action.
          </div>
        )}
      </div>

      <div className="hidden overflow-x-auto border border-slate-200 bg-white sm:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-mist font-mono text-[11px] uppercase tracking-[0.12em] text-slate-500">
            <tr>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Allowed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={String(r.id)} className="hover:bg-mist/30">
                <td className="px-4 py-2.5 font-mono text-xs text-slate-500 tabular-nums">
                  {String(r.ts)}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs font-semibold text-reflow-teal-deep">
                  {String(r.action)}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                  {String(r.role ?? "—")}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs font-semibold">
                  {r.allowed === false ? (
                    <span className="text-health-red">No</span>
                  ) : (
                    <span className="text-ok-green">Yes</span>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No audit rows yet — run a rescue or autopilot action.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
