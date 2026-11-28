"use client";

import { useRole } from "@/lib/role-context";
import { ROLE_SHORT_LABELS, type Role } from "@/lib/types";

const ROLES: Role[] = ["ward_ops", "pharmacist", "cfo"];

export function RoleSwitcher({ fullWidth = false }: { fullWidth?: boolean }) {
  const { role, setRole } = useRole();

  return (
    <div
      role="group"
      aria-label="Active workspace role"
      className={`${
        fullWidth ? "grid w-full grid-cols-3" : "inline-flex shrink-0"
      } items-center gap-0.5 rounded-full border border-white/15 bg-white/10 p-0.5`}
    >
      {ROLES.map((r) => {
        const active = role === r;
        return (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            aria-pressed={active}
            title={r}
            className={`whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold transition-colors sm:px-2.5 sm:text-xs ${
              fullWidth ? "min-h-[36px] text-center" : ""
            } ${
              active
                ? "bg-white text-reflow-teal-deep shadow-xs"
                : "text-slate-200 hover:bg-white/10 hover:text-white"
            }`}
          >
            {ROLE_SHORT_LABELS[r]}
          </button>
        );
      })}
    </div>
  );
}
