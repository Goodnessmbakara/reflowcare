"use client";

import Link from "next/link";
import { useFacility } from "@/lib/facility-context";
import { ROLE_SHORT_LABELS } from "@/lib/types";
import { useRole } from "@/lib/role-context";

/** Compact facility line — prefer SessionMenu in AppShell. */
export function FacilityBadge() {
  const { facility } = useFacility();
  const { role } = useRole();

  if (!facility) {
    return (
      <Link
        href="/login"
        className="text-sm font-medium text-reflow-teal hover:opacity-80"
      >
        Facility Sign In
      </Link>
    );
  }

  return (
    <p className="truncate text-sm text-slate-600">
      <span className="font-medium text-reflow-teal-deep">{facility.facilityName}</span>
      <span className="text-slate-400"> · {ROLE_SHORT_LABELS[role]}</span>
    </p>
  );
}
