import type { Assumptions, FacilityTicket, RescueResult, Role } from "./types";

export type Account = {
  id: string;
  email: string;
  name: string;
  role: Role;
  facilityName: string;
  iso3: string;
  bedCount: number;
  demo: boolean;
  systemCode: string | null;
};

export type HospitalSystem = {
  system_id: string;
  system_code: string;
  system_name: string;
  label?: string;
  area_type?: string;
  zone_name?: string | null;
  zone_code?: string | null;
  label_layer?: "L1" | "L2" | string;
  geography_framework?: string | null;
  geography_source?: string | null;
  geography_url?: string | null;
  geography_note?: string | null;
  iso3: string;
  country_name: string;
  hospitals_count: number;
  population_thousands: number;
  bed_count: number;
};

type AccountResponse = {
  id: string;
  email: string;
  name: string;
  role: Role;
  facility_name: string;
  iso3: string;
  bed_count: number;
  demo: boolean;
  system_code?: string | null;
};

function asAccount(row: AccountResponse): Account {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    facilityName: row.facility_name,
    iso3: row.iso3,
    bedCount: row.bed_count,
    demo: row.demo,
    systemCode: row.system_code || null,
  };
}

function errorMessage(path: string, status: number, text: string): string {
  let detail = "";
  try {
    const body = JSON.parse(text) as { detail?: unknown };
    if (typeof body.detail === "string") detail = body.detail.trim();
  } catch {
    detail = "";
  }
  const missing = status === 404 && (detail === "" || detail === "Not Found");
  if (path.startsWith("/api/auth") && missing) {
    return "Sign-in isn't available on this server yet. The account service still needs a deploy.";
  }
  if (detail && detail !== "Not Found") return detail;
  if (missing) return "That action isn't on this server.";
  return detail || "Something went wrong. Try again.";
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(errorMessage(path, res.status, text));
  }
  return res.json() as Promise<T>;
}

export const api = {
  countries: () =>
    req<
      {
        iso3: string;
        name: string;
        wait_weeks?: number;
        wait_min?: number;
        wait_max?: number;
      }[]
    >("/api/countries"),
  rescue: (iso3: string, assumptions?: Assumptions) =>
    req<RescueResult>("/api/rescue", {
      method: "POST",
      body: JSON.stringify({ iso3, assumptions }),
    }),
  getRescue: (runId: string) => req<RescueResult>(`/api/rescue/${runId}`),
  overview: (params?: {
    year?: number;
    quarter?: number;
    income_group?: string;
    healthcare_model?: string;
    lite?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.year) qs.set("year", String(params.year));
    if (params?.quarter) qs.set("quarter", String(params.quarter));
    if (params?.income_group) qs.set("income_group", params.income_group);
    if (params?.healthcare_model) qs.set("healthcare_model", params.healthcare_model);
    if (params?.lite) qs.set("lite", "true");
    const query = qs.toString();
    return req<Record<string, unknown>>(query ? `/api/overview?${query}` : "/api/overview");
  },
  country: (iso3: string) => req<Record<string, unknown>>(`/api/country/${iso3}`),
  supply: (iso3: string) => req<Record<string, unknown>>(`/api/supply/${iso3}`),
  approveSwap: (body: Record<string, unknown>) =>
    req<Record<string, unknown>>("/api/supply/approve-swap", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  eco: (iso3: string, assumptions?: Assumptions) =>
    req<Record<string, unknown>>("/api/eco", {
      method: "POST",
      body: JSON.stringify({ iso3, assumptions }),
    }),
  simulate: (body: Record<string, unknown>) =>
    req<Record<string, unknown>>("/api/simulate", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  poTest: (body: Record<string, unknown>) =>
    req<Record<string, unknown>>("/api/purchase-orders/test", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  automations: (iso3: string, role: Role, assumptions?: Assumptions) =>
    req<Record<string, unknown>>("/api/automations/run", {
      method: "POST",
      body: JSON.stringify({ iso3, role, assumptions }),
    }),
  n8nStatus: () => req<Record<string, unknown>>("/api/n8n/status"),
  n8nWatchdog: (iso3?: string) =>
    req<Record<string, unknown>>(
      iso3 ? `/api/n8n/watchdog?iso3=${encodeURIComponent(iso3)}` : "/api/n8n/watchdog",
    ),
  n8nPairedSwap: (body: Record<string, unknown>) =>
    req<Record<string, unknown>>("/api/n8n/paired-swap", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  n8nCfoReceipt: (body: Record<string, unknown>) =>
    req<Record<string, unknown>>("/api/n8n/cfo-receipt", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  webhook: (body: Record<string, unknown>) =>
    req<Record<string, unknown>>("/api/webhooks/n8n", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  ledgerStatus: () => req<Record<string, unknown>>("/api/ledger/status"),
  audit: (limit = 50) => req<Record<string, unknown>[]>(`/api/audit?limit=${limit}`),
  tickets: (params?: { status?: string; ui_stage?: string; iso3?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.ui_stage) qs.set("ui_stage", params.ui_stage);
    if (params?.iso3) qs.set("iso3", params.iso3);
    const query = qs.toString();
    return req<FacilityTicket[]>(query ? `/api/tickets?${query}` : "/api/tickets");
  },
  completeTicket: (ticketId: string, role: Role) =>
    req<Record<string, unknown>>(`/api/tickets/${ticketId}/complete?role=${encodeURIComponent(role)}`, {
      method: "POST",
    }),
  receipt: (id: string) => req<Record<string, unknown>>(`/api/receipt/${id}`),
  enrichmentStatus: () => req<Record<string, unknown>>("/api/enrichment/status"),
  enrichmentRefresh: () =>
    req<Record<string, unknown>>("/api/enrichment/refresh", { method: "POST" }),
  assumptions: () => req<Assumptions>("/api/assumptions"),
  authMe: () => req<AccountResponse>("/api/auth/me").then(asAccount),
  authLogin: (email: string, password: string) =>
    req<AccountResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }).then(asAccount),
  authSignup: (input: {
    email: string;
    password: string;
    name: string;
    role: Role;
    facilityName: string;
    iso3: string;
    bedCount: number;
  }) =>
    req<AccountResponse>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        password: input.password,
        name: input.name,
        role: input.role,
        facility_name: input.facilityName,
        iso3: input.iso3,
        bed_count: input.bedCount,
      }),
    }).then(asAccount),
  systems: (iso3?: string) =>
    req<HospitalSystem[]>(iso3 ? `/api/systems?iso3=${encodeURIComponent(iso3)}` : "/api/systems"),
  authDemo: (input: {
    role?: Role;
    facilityName?: string;
    iso3?: string;
    bedCount?: number;
    systemCode?: string;
  }) =>
    req<AccountResponse>("/api/auth/demo", {
      method: "POST",
      body: JSON.stringify({
        role: input.role || "ward_ops",
        facility_name: input.facilityName,
        iso3: input.iso3,
        bed_count: input.bedCount,
        system_code: input.systemCode,
      }),
    }).then(asAccount),
  authRole: (role: Role) =>
    req<AccountResponse>("/api/auth/role", {
      method: "POST",
      body: JSON.stringify({ role }),
    }).then(asAccount),
  authLogout: () => req<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
};
