"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Role } from "./types";

type RoleContextValue = {
  role: Role;
  setRole: (r: Role) => void;
  denied: string | null;
  clearDenied: () => void;
  requireRole: (needed: Role, actionLabel: string) => boolean;
};

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("ward_ops");
  const [denied, setDenied] = useState<string | null>(null);

  const requireRole = useCallback(
    (needed: Role, actionLabel: string) => {
      if (role !== needed) {
        setDenied(
          `${actionLabel} requires ${needed.replace("_", " ")} role. Current: ${role.replace("_", " ")}.`,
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
    [role, denied, requireRole],
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole outside RoleProvider");
  return ctx;
}
