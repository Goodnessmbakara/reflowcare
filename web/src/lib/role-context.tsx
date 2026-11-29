"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./auth-context";
import { useFacility } from "./facility-context";
import { ROLE_LABELS, type Role } from "./types";

type RoleContextValue = {
  role: Role;
  setRole: (r: Role) => void;
  denied: string | null;
  clearDenied: () => void;
  requireRole: (needed: Role, actionLabel: string) => boolean;
};

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const { facility, updateRole } = useFacility();
  const { account } = useAuth();
  const [role, setRoleState] = useState<Role>("ward_ops");
  const [denied, setDenied] = useState<string | null>(null);

  useEffect(() => {
    if (facility?.role) setRoleState(facility.role);
  }, [facility?.role]);

  const setRole = useCallback(
    (r: Role) => {
      if (account && !account.demo) return;
      setRoleState(r);
      if (facility) updateRole(r);
    },
    [account, facility, updateRole],
  );

  const requireRole = useCallback(
    (needed: Role, actionLabel: string) => {
      if (role !== needed) {
        setDenied(
          `${actionLabel} requires ${ROLE_LABELS[needed]}. Current: ${ROLE_LABELS[role]}.`,
        );
        return false;
      }
      setDenied(null);
      return true;
    },
    [role],
  );

  const value = useMemo(
    () => ({
      role,
      setRole,
      denied,
      clearDenied: () => setDenied(null),
      requireRole,
    }),
    [role, setRole, denied, requireRole],
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole outside RoleProvider");
  return ctx;
}
