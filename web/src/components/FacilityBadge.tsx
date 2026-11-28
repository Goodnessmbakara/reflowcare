"use client";

import Link from "next/link";
import { Building2, LogOut } from "lucide-react";
import { useFacility } from "@/lib/facility-context";
import { ROLE_SHORT_LABELS } from "@/lib/types";
import { useRole } from "@/lib/role-context";

export function FacilityBadge() {
  const { facility, signOut } = useFacility();
  const { role } = useRole();

  if (!facility) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 sm:text-xs"
      >
        <Building2 className="h-3.5 w-3.5 text-reflow-teal" />
        Facility Sign In
      </Link>
    );
  }

  return (
    <div className="inline-flex max-w-[220px] items-center gap-1.5 rounded-full border border-reflow-teal/20 bg-mist px-2.5 py-1 sm:max-w-none">
      <Building2 className="h-3.5 w-3.5 shrink-0 text-reflow-teal" />
      <div className="min-w-0">
        <p className="truncate text-[11px] font-bold text-reflow-teal-deep sm:text-xs">
          {facility.facilityName}
        </p>
        <p className="truncate text-[10px] text-slate-500">
          {facility.iso3} · {facility.bedCount.toLocaleString("en-GB")} beds ·{" "}
          {ROLE_SHORT_LABELS[role]}
        </p>
      </div>
      <button
        type="button"
        onClick={signOut}
        aria-label="Sign out of facility sandbox"
        className="ml-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-white hover:text-slate-600"
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
