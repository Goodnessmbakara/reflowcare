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
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-reflow-teal-deep">Audit ledger</h1>
        <p className="text-sm text-slate-500">
          Append-only who / role scope / action / timestamp — IAM hook for Victor &amp; Keyao.
        </p>
      </div>
      {error && <p className="text-sm text-health-red">{error}</p>}
      <div className="space-y-2.5 sm:hidden">
        {rows.map((r) => (
          <div key={String(r.id)} className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-reflow-teal-deep">{String(r.action)}</p>
              {r.allowed === false ? (
                <span className="shrink-0 rounded bg-health-red/10 px-2 py-0.5 text-[10px] font-bold text-health-red">
                  No
                </span>
              ) : (
                <span className="shrink-0 rounded bg-ok-green/10 px-2 py-0.5 text-[10px] font-bold text-ok-green">
                  Yes
                </span>
              )}
            </div>
            <p className="mt-1 text-slate-600">Role: {String(r.role ?? "—")}</p>
            <p className="mt-1 break-all text-[11px] text-slate-500">{String(r.ts)}</p>
          </div>
        ))}
        {!rows.length && (
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-6 text-center text-sm text-slate-500">
            No audit rows yet — run a rescue or autopilot action.
          </div>
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white sm:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-mist text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Time</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Allowed</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={String(r.id)} className="border-t border-slate-100">
                <td className="px-3 py-2 text-xs text-slate-500">{String(r.ts)}</td>
                <td className="px-3 py-2 font-medium">{String(r.action)}</td>
                <td className="px-3 py-2">{String(r.role ?? "—")}</td>
                <td className="px-3 py-2">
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
                <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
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
