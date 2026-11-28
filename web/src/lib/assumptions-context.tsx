"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api } from "./api";
import type { Assumptions } from "./types";

const DEFAULTS: Assumptions = {
  bed_day_gbp: 562,
  kit_value: 480,
  kwh_per_bed_day: 40,
  liters_per_bed_day: 400,
  waste_kg_per_bed_day: 4.5,
  incineration_fee: 350,
};

type Ctx = {
  assumptions: Assumptions;
  setAssumptions: (a: Assumptions) => void;
  open: boolean;
  setOpen: (v: boolean) => void;
};

const AssumptionsContext = createContext<Ctx | null>(null);

export function AssumptionsProvider({ children }: { children: ReactNode }) {
  const [assumptions, setAssumptions] = useState<Assumptions>(DEFAULTS);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api.assumptions().then(setAssumptions).catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({ assumptions, setAssumptions, open, setOpen }),
    [assumptions, open],
  );

  return (
    <AssumptionsContext.Provider value={value}>
      {children}
    </AssumptionsContext.Provider>
  );
}

export function useAssumptions() {
  const ctx = useContext(AssumptionsContext);
  if (!ctx) throw new Error("useAssumptions outside provider");
  return ctx;
}
