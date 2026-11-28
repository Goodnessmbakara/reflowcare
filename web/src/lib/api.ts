import type { Assumptions, RescueResult, Role } from "./types";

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
  countries: () => req<{ iso3: string; name: string }[]>("/api/countries"),
  rescue: (iso3: string) =>
    req<RescueResult>("/api/rescue", {
      method: "POST",
      body: JSON.stringify({ iso3 }),
    }),
  getRescue: (runId: string) => req<RescueResult>(`/api/rescue/${runId}`),
  overview: () => req<Record<string, unknown>>("/api/overview"),
  country: (iso3: string) => req<Record<string, unknown>>(`/api/country/${iso3}`),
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
  webhook: (body: Record<string, unknown>) =>
    req<Record<string, unknown>>("/api/webhooks/n8n", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  audit: () => req<Record<string, unknown>[]>("/api/audit"),
  receipt: (id: string) => req<Record<string, unknown>>(`/api/receipt/${id}`),
  enrichmentStatus: () => req<Record<string, unknown>>("/api/enrichment/status"),
  enrichmentRefresh: () =>
    req<Record<string, unknown>>("/api/enrichment/refresh", { method: "POST" }),
  assumptions: () => req<Assumptions>("/api/assumptions"),
};
