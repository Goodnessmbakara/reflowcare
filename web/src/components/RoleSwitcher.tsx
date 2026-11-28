"use client";

import { useRole } from "@/lib/role-context";
import { ROLE_SHORT_LABELS, type Role } from "@/lib/types";

const ROLES: Role[] = ["ward_ops", "pharmacist", "cfo"];

export function RoleSwitcher() {
  const { role, setRole } = useRole();
  return (
    <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-slate-200 bg-white p-0.5 sm:gap-1 sm:p-1">
      {ROLES.map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => setRole(r)}
          title={r}
          className={`whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold transition sm:px-2.5 sm:text-xs ${
            role === r
              ? "bg-reflow-teal text-white"
              : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          {ROLE_SHORT_LABELS[r]}
        </button>
      ))}
    </div>
  );
}
