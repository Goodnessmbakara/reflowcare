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
import { useFacility } from "./facility-context";

export type SiteFilter = {
  iso3: string;
  systemCode: string | null;
  name: string | null;
};

type SiteContextValue = {
  site: SiteFilter;
  setIso3: (iso3: string) => void;
  setHospital: (hospital: { iso3: string; systemCode: string; name: string } | null) => void;
};

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const { facility, hydrated } = useFacility();
  const [site, setSite] = useState<SiteFilter>({
    iso3: "GBR",
    systemCode: null,
    name: null,
  });

  useEffect(() => {
    if (!hydrated || !facility?.iso3) return;
    setSite({
      iso3: facility.iso3,
      systemCode: facility.systemCode,
      name: facility.systemCode ? facility.facilityName : null,
    });
  }, [facility?.facilityName, facility?.iso3, facility?.systemCode, hydrated]);

  const setIso3 = useCallback((iso3: string) => {
    const next = iso3.toUpperCase();
    setSite((prev) => {
      if (prev.iso3 === next && prev.systemCode === null) return prev;
      return { iso3: next, systemCode: null, name: null };
    });
  }, []);

  const setHospital = useCallback((hospital: { iso3: string; systemCode: string; name: string } | null) => {
    setSite((prev) => {
      if (!hospital) {
        if (!prev.systemCode) return prev;
        return { iso3: prev.iso3, systemCode: null, name: null };
      }
      return {
        iso3: hospital.iso3.toUpperCase(),
        systemCode: hospital.systemCode,
        name: hospital.name,
      };
    });
  }, []);

  const value = useMemo<SiteContextValue>(
    () => ({ site, setIso3, setHospital }),
    [setHospital, setIso3, site],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite outside SiteProvider");
  return ctx;
}
