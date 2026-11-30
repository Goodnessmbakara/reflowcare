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
import {
  snapshotCountryName,
  snapshotSystemByCode,
  snapshotSystemsForCountry,
} from "./snapshot-data";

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
  const { facility, hydrated, updateLocation } = useFacility();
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

  const setIso3 = useCallback(
    (iso3: string) => {
      const next = iso3.toUpperCase();
      const primary = snapshotSystemsForCountry(next)[0];
      const facilityName = primary?.label || snapshotCountryName(next);
      const systemCode = primary?.system_code || null;
      setSite({
        iso3: next,
        systemCode,
        name: systemCode ? facilityName : null,
      });
      updateLocation({
        iso3: next,
        facilityName,
        bedCount: primary?.bed_count,
        systemCode,
      });
    },
    [updateLocation],
  );

  const setHospital = useCallback(
    (hospital: { iso3: string; systemCode: string; name: string } | null) => {
      if (!hospital) {
        setSite((prev) => {
          if (!prev.systemCode) return prev;
          return { iso3: prev.iso3, systemCode: null, name: null };
        });
        return;
      }
      const snap = snapshotSystemByCode(hospital.systemCode);
      const iso3 = hospital.iso3.toUpperCase();
      const systemCode = hospital.systemCode;
      const facilityName = hospital.name || snap?.label || snapshotCountryName(iso3);
      setSite({
        iso3,
        systemCode,
        name: facilityName,
      });
      updateLocation({
        iso3,
        facilityName,
        bedCount: snap?.bed_count,
        systemCode,
      });
    },
    [updateLocation],
  );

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
