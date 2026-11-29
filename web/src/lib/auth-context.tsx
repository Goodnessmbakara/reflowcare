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
import { api, type Account } from "@/lib/api";
import { useFacility } from "./facility-context";
import type { Role } from "./types";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

type AuthContextValue = {
  account: Account | null;
  status: AuthStatus;
  signIn: (email: string, password: string) => Promise<Account>;
  signUp: (input: {
    email: string;
    password: string;
    name: string;
    role: Role;
    facilityName: string;
    iso3: string;
    bedCount: number;
  }) => Promise<Account>;
  enterHospital: (systemCode: string) => Promise<Account>;
  enterDemo: (input: {
    role?: Role;
    facilityName?: string;
    iso3?: string;
    bedCount?: number;
    systemCode?: string;
  }) => Promise<Account>;
  switchRole: (role: Role) => Promise<Account>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { signIn: saveFacility, signOut: clearFacility } = useFacility();
  const [account, setAccount] = useState<Account | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const apply = useCallback(
    (next: Account) => {
      setAccount(next);
      setStatus("authenticated");
      saveFacility({
        facilityName: next.facilityName,
        iso3: next.iso3,
        bedCount: next.bedCount,
        role: next.role,
        systemCode: next.systemCode,
      });
      return next;
    },
    [saveFacility],
  );

  useEffect(() => {
    let cancelled = false;
    api
      .authMe()
      .then((next) => {
        if (!cancelled) apply(next);
      })
      .catch(() => {
        if (cancelled) return;
        setAccount(null);
        setStatus("anonymous");
        clearFacility();
      });
    return () => {
      cancelled = true;
    };
  }, [apply, clearFacility]);

  const signIn = useCallback(
    (email: string, password: string) => api.authLogin(email, password).then(apply),
    [apply],
  );

  const signUp = useCallback(
    (input: {
      email: string;
      password: string;
      name: string;
      role: Role;
      facilityName: string;
      iso3: string;
      bedCount: number;
    }) => api.authSignup(input).then(apply),
    [apply],
  );

  const enterDemo = useCallback(
    (input: {
      role?: Role;
      facilityName?: string;
      iso3?: string;
      bedCount?: number;
      systemCode?: string;
    }) => api.authDemo(input).then(apply),
    [apply],
  );

  const enterHospital = useCallback(
    (systemCode: string) => api.authDemo({ systemCode }).then(apply),
    [apply],
  );

  const switchRole = useCallback((role: Role) => api.authRole(role).then(apply), [apply]);

  const signOut = useCallback(async () => {
    try {
      await api.authLogout();
    } finally {
      setAccount(null);
      setStatus("anonymous");
      clearFacility();
    }
  }, [clearFacility]);

  const value = useMemo(
    () => ({ account, status, signIn, signUp, enterHospital, enterDemo, switchRole, signOut }),
    [account, status, signIn, signUp, enterHospital, enterDemo, switchRole, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}
