"use client";

import { useRole } from "@/lib/role-context";

export function RoleDeniedModal() {
  const { denied, clearDenied } = useRole();
  if (!denied) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div
        role="alertdialog"
        aria-labelledby="role-denied-title"
        className="w-full max-w-md rounded-2xl border border-[var(--hairline)] bg-white p-6"
      >
        <h2
          id="role-denied-title"
          className="text-[17px] font-semibold tracking-[-0.01em] text-reflow-teal-deep"
        >
          This action needs a different role
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{denied}</p>
        <p className="mt-2 text-[13px] text-slate-500">
          The attempt is recorded in the audit ledger.
        </p>
        <button
          type="button"
          onClick={clearDenied}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-reflow-teal px-5 text-[15px] font-semibold text-white hover:opacity-90"
        >
          Switch role and retry
        </button>
      </div>
    </div>
  );
}
