"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, RefreshCw, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { useFacility } from "@/lib/facility-context";
import { useRole } from "@/lib/role-context";
import { ROLE_LABELS, ROLE_SHORT_LABELS, type Role } from "@/lib/types";
import { SegmentedControl } from "@/components/ui";

const ROLES: Role[] = ["ward_ops", "pharmacist", "cfo"];

type Connector = {
  id: string;
  label: string;
  status: string;
  last_fetched: string | null;
};

type EnrichmentPayload = {
  connectors: Connector[];
  message: string;
  trap1?: {
    drop_pct?: number;
    causal_fill_coverage_pct?: number;
  };
};

export function SessionMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { facility, signOut } = useFacility();
  const { role, setRole } = useRole();
  const { setOpen: setAssumptionsOpen } = useAssumptions();
  const [data, setData] = useState<EnrichmentPayload | null>(null);
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    api
      .enrichmentStatus()
      .then((res) => {
        setData(res as unknown as EnrichmentPayload);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  }, []);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function refresh() {
    setRefreshing(true);
    setToast(null);
    try {
      const res = (await api.enrichmentRefresh()) as {
        message?: string;
        status?: EnrichmentPayload;
      };
      if (res.status) setData(res.status);
      setToast(res.message || "Kept cited snapshot");
      setOffline(false);
    } catch {
      setOffline(true);
      setToast("Offline — using cited snapshot");
    } finally {
      setRefreshing(false);
    }
  }

  const label = facility
    ? facility.facilityName
    : "Session";
  const sub = facility
    ? `${facility.iso3} · ${ROLE_SHORT_LABELS[role]}`
    : "Demo roles";

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex max-w-[200px] items-center gap-1.5 rounded-full py-1.5 pl-3 pr-2 text-left text-sm font-medium text-reflow-teal-deep transition-colors hover:bg-mist sm:max-w-xs"
      >
        <span className="min-w-0">
          <span className="block truncate">{label}</span>
          <span className="block truncate text-[12px] font-normal text-slate-500">{sub}</span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-50 w-[min(100vw-2rem,22rem)] rounded-2xl border border-[var(--hairline)] bg-white p-4"
        >
          {!facility ? (
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="block rounded-xl bg-mist px-3 py-3 text-sm font-semibold text-reflow-teal hover:bg-mist/80"
            >
              Facility Sign In
            </Link>
          ) : (
            <div className="border-b border-[var(--hairline)] pb-3">
              <p className="text-[15px] font-semibold text-reflow-teal-deep">
                {facility.facilityName}
              </p>
              <p className="mt-0.5 text-[13px] text-slate-500">
                {facility.iso3} · {facility.bedCount.toLocaleString("en-GB")} beds
              </p>
            </div>
          )}

          <div className="mt-3">
            <p className="section-label mb-2">Role</p>
            <SegmentedControl
              ariaLabel="Demo role"
              value={role}
              onChange={setRole}
              options={ROLES.map((r) => ({ value: r, label: ROLE_SHORT_LABELS[r] }))}
              className="w-full [&>button]:flex-1"
            />
            <p className="mt-2 text-[12px] text-slate-500">{ROLE_LABELS[role]}</p>
          </div>

          <div className="mt-4 border-t border-[var(--hairline)] pt-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-reflow-teal-deep">Data connectors</p>
                <p className="text-[12px] text-slate-500">
                  <span
                    className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                      offline ? "bg-signal-amber" : "bg-eco-teal"
                    }`}
                  />
                  {offline ? "Offline snapshot" : "Cited L2 snapshot"}
                </p>
              </div>
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-reflow-teal hover:bg-mist disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
            {data?.connectors?.length ? (
              <ul className="mt-2 space-y-1.5">
                {data.connectors.slice(0, 4).map((c) => (
                  <li key={c.id} className="flex justify-between text-[12px] text-slate-500">
                    <span>{c.label}</span>
                    <span className="text-slate-400">{c.status}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {toast && <p className="mt-2 text-[12px] text-slate-500">{toast}</p>}
          </div>

          <div className="mt-3 flex flex-col gap-1 border-t border-[var(--hairline)] pt-3">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setAssumptionsOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl px-2 py-2.5 text-left text-sm font-medium text-reflow-teal-deep hover:bg-mist"
            >
              <SlidersHorizontal className="h-4 w-4 text-slate-400" />
              Assumptions
            </button>
            {facility && (
              <button
                type="button"
                onClick={() => {
                  signOut();
                  setOpen(false);
                }}
                className="inline-flex items-center gap-2 rounded-xl px-2 py-2.5 text-left text-sm font-medium text-slate-500 hover:bg-mist"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
