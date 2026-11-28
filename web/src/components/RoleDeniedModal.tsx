"use client";

import { useRole } from "@/lib/role-context";

export function RoleDeniedModal() {
  const { denied, clearDenied } = useRole();
  if (!denied) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-w-md rounded-lg border border-health-red/30 bg-white p-5 shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-wide text-health-red">
          Action refused
        </p>
        <p className="mt-2 text-sm text-slate-700">{denied}</p>
        <p className="mt-2 text-xs text-slate-500">
          Attempt logged to the audit ledger (IAM hook).
        </p>
        <button
          type="button"
          onClick={clearDenied}
          className="mt-4 rounded-lg bg-reflow-teal px-3 py-2 text-sm font-semibold text-white"
        >
          Switch role &amp; retry
        </button>
      </div>
    </div>
  );
}
