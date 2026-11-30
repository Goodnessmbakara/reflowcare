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
import type { Role } from "./types";

const STORAGE_KEY = "reflowcare.facility.session.v2";

export type FacilitySession = {
  facilityName: string;
  iso3: string;
  bedCount: number;
  role: Role;
  systemCode: string | null;
  signedInAt: string;
};

type FacilityContextValue = {
  facility: FacilitySession | null;
  hydrated: boolean;
  signIn: (session: Omit<FacilitySession, "signedInAt"> & { signedInAt?: string }) => void;
  signOut: () => void;
  updateRole: (role: Role) => void;
  updateLocation: (location: {
    iso3: string;
    facilityName: string;
    bedCount?: number;
    systemCode?: string | null;
  }) => void;
};

const FacilityContext = createContext<FacilityContextValue | null>(null);

function readStored(): FacilitySession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem("reflowcare.facility.session.v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FacilitySession & { systemCode?: string | null };
    if (!parsed?.facilityName || !parsed?.iso3 || !parsed?.role) return null;
    return {
      facilityName: parsed.facilityName,
      iso3: parsed.iso3,
      bedCount: parsed.bedCount,
      role: parsed.role,
      systemCode: parsed.systemCode ?? null,
      signedInAt: parsed.signedInAt,
    };
  } catch {
    return null;
  }
}

export function FacilityProvider({ children }: { children: ReactNode }) {
  const [facility, setFacility] = useState<FacilitySession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setFacility(readStored());
    setHydrated(true);
  }, []);

  const signIn = useCallback(
    (session: Omit<FacilitySession, "signedInAt"> & { signedInAt?: string }) => {
      const next: FacilitySession = {
        facilityName: session.facilityName.trim(),
        iso3: session.iso3.trim().toUpperCase(),
        bedCount: Math.max(1, Number(session.bedCount) || 1),
        role: session.role,
        systemCode: session.systemCode ? session.systemCode.trim().toUpperCase() : null,
        signedInAt: session.signedInAt || new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.localStorage.removeItem("reflowcare.facility.session.v1");
      setFacility(next);
    },
    [],
  );

  const signOut = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem("reflowcare.facility.session.v1");
    setFacility(null);
  }, []);

  const updateRole = useCallback((role: Role) => {
    setFacility((prev) => {
      if (!prev) return prev;
      const next = { ...prev, role };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const updateLocation = useCallback(
    (location: {
      iso3: string;
      facilityName: string;
      bedCount?: number;
      systemCode?: string | null;
    }) => {
      setFacility((prev) => {
        if (!prev) return prev;
        const next: FacilitySession = {
          ...prev,
          iso3: location.iso3.trim().toUpperCase(),
          facilityName: location.facilityName.trim(),
          bedCount: Math.max(1, Number(location.bedCount) || prev.bedCount),
          systemCode:
            location.systemCode === undefined
              ? prev.systemCode
              : location.systemCode
                ? location.systemCode.trim().toUpperCase()
                : null,
        };
        if (
          next.iso3 === prev.iso3 &&
          next.facilityName === prev.facilityName &&
          next.bedCount === prev.bedCount &&
          next.systemCode === prev.systemCode
        ) {
          return prev;
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        return next;
      });
    },
    [],
  );

  const value = useMemo(
    () => ({ facility, hydrated, signIn, signOut, updateRole, updateLocation }),
    [facility, hydrated, signIn, signOut, updateLocation, updateRole],
  );

  return <FacilityContext.Provider value={value}>{children}</FacilityContext.Provider>;
}

export function useFacility() {
  const ctx = useContext(FacilityContext);
  if (!ctx) throw new Error("useFacility outside FacilityProvider");
  return ctx;
}
