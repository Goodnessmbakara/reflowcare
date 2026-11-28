"use client";

import { useRole } from "@/lib/role-context";
import { ROLE_LABELS, type Role } from "@/lib/types";

const ROLES: Role[] = ["ward_ops", "pharmacist", "cfo"];

export function RoleSwitcher() {
  const { role, setRole } = useRole();
  return (
    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
      {ROLES.map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => setRole(r)}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
            role === r
              ? "bg-reflow-teal text-white"
              : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          {ROLE_LABELS[r]}
        </button>
      ))}
    </div>
  );
}
