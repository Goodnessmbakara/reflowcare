export type Role = "ward_ops" | "pharmacist" | "cfo";

export const ROLE_LABELS: Record<Role, string> = {
  ward_ops: "Ward Ops",
  pharmacist: "Pharmacist",
  cfo: "CFO",
};

export type Assumptions = {
  bed_day_gbp: number;
  kit_value: number;
  kwh_per_bed_day: number;
  liters_per_bed_day: number;
  waste_kg_per_bed_day: number;
  incineration_fee: number;
};

export type RescueResult = {
  run_id: string;
  iso3: string;
  country_name: string;
  weeks_cut: number;
  beds_unlocked: number;
  gbp_rescued: number;
  capacity_gbp: number;
  supply_gbp: number;
  kits_rescued: number;
  kwh: number;
  liters: number;
  waste_kg: number;
  co2e_tonnes: number;
  grades: {
    capacity: string;
    supply_waste_risk: string;
    green_care: number;
  };
  swap_hint?: { donor: string; receiver: string };
  incineration_gbp_avoided?: number;
  sources: { l1: string; l2: string };
  created_at?: string;
};

export type Country = {
  iso3: string;
  name: string;
  wait_weeks: number;
  spend: number;
  burnout: number;
  ed_4hr: number;
  green: number;
};
