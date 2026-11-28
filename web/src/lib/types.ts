export type Role = "ward_ops" | "pharmacist" | "cfo";

export const ROLE_LABELS: Record<Role, string> = {
  ward_ops: "Ward Operations Lead",
  pharmacist: "Regional Chief Pharmacist",
  cfo: "Health Authority CFO",
};

export const ROLE_SHORT_LABELS: Record<Role, string> = {
  ward_ops: "Ward Ops",
  pharmacist: "Pharmacist",
  cfo: "CFO",
};

export type TicketUiStage =
  | "triggered"
  | "awaiting_approval"
  | "approved_in_transit"
  | "completed"
  | "rejected"
  | "refused_rbac";

export type FacilityTicket = {
  ticket_id: string;
  workflow_id: string;
  iso3: string;
  required_role: Role;
  status: string;
  fulfillment?: string;
  summary: string;
  kind?: string;
  ui_stage?: TicketUiStage | string;
  ui_stage_label?: string;
  created_at?: string;
  decided_at?: string;
  decided_role?: string;
  channel?: string;
  rbac_refused?: boolean;
  approval_links?: {
    approve_url?: string;
    reject_url?: string;
    webhook_url?: string;
  };
  payload?: Record<string, unknown>;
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
