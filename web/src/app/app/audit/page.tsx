"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ListRow, PageHero } from "@/components/ui";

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
    <div className="space-y-10">
      <PageHero
        title="Audit ledger"
        description="Append-only who, role scope, action, and timestamp — IAM hook for Victor and Keyao."
      />

      {error && <p className="text-sm text-health-red">{error}</p>}

      <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
        {rows.map((r) => (
          <ListRow
            key={String(r.id)}
            title={String(r.action)}
            description={`${String(r.role ?? "—")} · ${String(r.ts)}`}
            showChevron={false}
            meta={
              <span
                className={`text-sm font-medium ${
                  r.allowed === false ? "text-health-red" : "text-eco-teal"
                }`}
              >
                {r.allowed === false ? "Refused" : "Allowed"}
              </span>
            }
          />
        ))}
        {!rows.length && !error && (
          <p className="py-10 text-center text-[17px] text-slate-500">
            No audit rows yet. Run a rescue or autopilot action.
          </p>
        )}
      </div>
    </div>
  );
}