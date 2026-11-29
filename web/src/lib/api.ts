import type { Assumptions, FacilityTicket, RescueResult, Role } from "./types";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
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
};
