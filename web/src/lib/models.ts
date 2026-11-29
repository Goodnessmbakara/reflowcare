export type Region = {
  system_code: string;
  name: string;
  system_name?: string;
  area_type?: string;
  zone_name?: string | null;
  zone_code?: string | null;
  label_layer?: "L1" | "L2" | string;
  geography_framework?: string | null;
  geography_source?: string | null;
  geography_url?: string | null;
  geography_note?: string | null;
  elective_wait_weeks: number;
  burnout_index: number | null;
  vacancy_rate_pct: number | null;
  los_days: number;
  hospitals_count: number;
  population_thousands?: number;
};

export type CountryDetail = {
  country: {
    iso3: string;
    name: string;
    wait_weeks?: number;
    wait_min?: number;
    wait_max?: number;
    burnout?: number;
    vacancy?: number;
    international_recruit_pct?: number;
    spend?: number;
    ed_4hr?: number;
  };
  regions: Region[];
  quarters: {
    year_quarter: string;
    elective_wait_weeks: number;
    ed_4hr_pct: number;
    burnout_index: number | null;
  }[];
  international_recruit_pct?: number;
  uk_rtt_2026?: {
    label: string;
    pathways_m: number;
    median_weeks: number;
    pct_within_18w: number;
  };
};

export type Trap = { id: number; title: string; detail: string };

export type AuditEvent = {
  id?: string;
  ts?: string;
  action?: string;
  role?: string | null;
  allowed?: boolean;
  detail?: Record<string, unknown>;
  hash?: string;
};

export type Strain = "critical" | "watch" | "clear";

export function projectBurnout(burnout: number, vacancy: number) {
  return Math.round((burnout + Math.max(0, vacancy - 7) * 0.45) * 10) / 10;
}

export function strainOf(
  region: Pick<Region, "burnout_index" | "vacancy_rate_pct" | "elective_wait_weeks">,
  cliffWeeks = 17.5,
): Strain {
  const burnout = region.burnout_index ?? 0;
  const vacancy = region.vacancy_rate_pct ?? 0;
  const projected = projectBurnout(burnout, vacancy);
  if (burnout >= 74 || projected >= 75 || region.elective_wait_weeks >= cliffWeeks) return "critical";
  if (burnout >= 67 || projected >= 69 || region.elective_wait_weeks >= 14.5) return "watch";
  return "clear";
}

export function cliffWeeks(regions: { elective_wait_weeks: number }[]) {
  if (!regions.length) return 17.5;
  const waits = regions.map((region) => region.elective_wait_weeks).sort((a, b) => a - b);
  return waits[Math.max(0, Math.floor(waits.length * 0.75))] ?? 17.5;
}

export const STRAIN_LABEL: Record<Strain, string> = {
  critical: "Critical",
  watch: "Watch",
  clear: "Clear",
};
