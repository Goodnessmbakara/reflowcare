"use client";

import { useRole } from "@/lib/role-context";
import { ROLE_SHORT_LABELS, type Role } from "@/lib/types";
import { SegmentedControl } from "@/components/ui";

const ROLES: Role[] = ["ward_ops", "pharmacist", "cfo"];

/** Prefer SessionMenu; kept for pages that embed role switching inline. */
export function RoleSwitcher() {
  const { role, setRole } = useRole();
  return (
    <SegmentedControl
      ariaLabel="Demo role"
      value={role}
      onChange={setRole}
      options={ROLES.map((r) => ({ value: r, label: ROLE_SHORT_LABELS[r] }))}
    />
  );
}
