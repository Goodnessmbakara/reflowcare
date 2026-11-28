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
        <h1 className="text-2xl font-extrabold text-reflow-teal-deep">Audit ledger</h1>
        <p className="text-sm text-slate-500">
          Append-only who / role scope / action / timestamp — IAM hook for Victor &amp; Keyao.
        </p>
      </div>
      {error && <p className="text-sm text-health-red">{error}</p>}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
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
