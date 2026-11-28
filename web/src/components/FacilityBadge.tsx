"use client";

import Link from "next/link";
import { ArrowRight, Building2, LogOut } from "lucide-react";
import { useFacility } from "@/lib/facility-context";
import { ROLE_SHORT_LABELS } from "@/lib/types";
import { useRole } from "@/lib/role-context";

export function FacilityBadge({
  variant = "pill",
  onNavigate,
}: {
  variant?: "pill" | "panel";
  onNavigate?: () => void;
}) {
  const { facility, signOut } = useFacility();
  const { role } = useRole();

  if (!facility) {
    if (variant === "panel") {
      return (
        <Link
          href="/login"
          onClick={onNavigate}
          className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/15 bg-white/10 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/15"
        >
          <span className="inline-flex items-center gap-2.5">
            <Building2 className="h-4 w-4 text-eco-teal" />
            Facility Sign In
          </span>
          <ArrowRight className="h-4 w-4 text-eco-teal" />
        </Link>
      );
    }

    return (
      <Link
        href="/login"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3 text-xs font-bold text-white transition-colors hover:bg-white/15"
      >
        <Building2 className="h-3.5 w-3.5 shrink-0 text-eco-teal" />
        Facility Sign In
      </Link>
    );
  }

  if (variant === "panel") {
    return (
      <div className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-white">
        <div className="flex min-w-0 items-center gap-2.5">
          <Building2 className="h-4 w-4 shrink-0 text-eco-teal" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {facility.facilityName}
            </p>
            <p className="truncate text-[11px] text-slate-300">
              {facility.iso3} · {facility.bedCount.toLocaleString("en-GB")} beds ·{" "}
              {ROLE_SHORT_LABELS[role]}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={signOut}
          aria-label="Sign out of facility sandbox"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-slate-100 hover:bg-white/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="inline-flex h-8 max-w-[165px] shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 pl-2.5 pr-1 text-white xl:max-w-[200px]">
      <Building2 className="h-3.5 w-3.5 shrink-0 text-eco-teal" />
      <span
        className="truncate text-xs font-semibold text-white"
        title={`${facility.facilityName} (${facility.iso3} · ${facility.bedCount.toLocaleString("en-GB")} beds · ${ROLE_SHORT_LABELS[role]})`}
      >
        {facility.facilityName}
      </span>
      <button
        type="button"
        onClick={signOut}
        aria-label="Sign out of facility sandbox"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/15 hover:text-white"
      >
        <LogOut className="h-3 w-3" />
      </button>
    </div>
  );
}
