"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Database, RefreshCw, X } from "lucide-react";
import { api } from "@/lib/api";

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
    inner_join_dropped?: number;
    perf_rows?: number;
  };
};

/**
 * Top-bar L2 enrichment status chip with soft-fail connector popover and refresh action.
 */
export function EnrichmentStatus({ variant = "pill" }: { variant?: "pill" | "panel" }) {
  const [data, setData] = useState<EnrichmentPayload | null>(null);
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    api
      .enrichmentStatus()
      .then((res) => {
        setData(res as unknown as EnrichmentPayload);
        setOffline(false);
      })
      .catch(() => {
        setOffline(true);
      });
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
      setToast("Offline — using cited L2 snapshot");
    } finally {
      setRefreshing(false);
    }
  }

  if (variant === "panel") {
    return (
      <div className="rounded-xl border border-white/15 bg-white/5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 text-sm font-semibold text-slate-100 hover:bg-white/10"
        >
          <span className="inline-flex items-center gap-2.5">
            <Database className="h-4 w-4 text-eco-teal" />
            <span>{offline ? "L2 Offline" : "L2 Snapshot"}</span>
            <span
              className={`h-2 w-2 rounded-full ${offline ? "bg-signal-amber" : "bg-eco-teal"}`}
            />
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-300 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div className="border-t border-white/10 px-3.5 py-3 text-xs text-slate-200">
            <p className="text-[11px] text-slate-300">
              {data?.message || "Offline — using cited snapshot"}
            </p>
            <ul className="mt-2.5 space-y-2">
              {(data?.connectors || []).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-white">{c.label}</p>
                    <p className="text-[10px] text-slate-400">
                      {c.last_fetched ? `Snapshot ${c.last_fetched}` : "Frozen fallback"}
                    </p>
                  </div>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      c.status === "snapshot"
                        ? "bg-eco-teal/20 text-eco-teal"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {c.status}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
                {refreshing ? "Checking…" : "Refresh connectors"}
              </button>
              {toast && <span className="text-[10px] text-slate-300">{toast}</span>}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Toggle L2 enrichment connector status"
        title={offline ? "L2 Offline" : "L2 Snapshot"}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-2.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/15"
      >
        <span
          className={`h-2 w-2 rounded-full ${offline ? "bg-signal-amber" : "bg-eco-teal"}`}
        />
        <Database className="h-3.5 w-3.5 text-eco-teal" />
        <span className="hidden 2xl:inline">{offline ? "L2 Offline" : "L2 Snapshot"}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-4 text-slate-700 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-reflow-teal-deep">
                L2 Enrichment Connectors
              </p>
              <p className="text-[11px] text-slate-500">
                {data?.message || "offline — using cited snapshot"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close enrichment status"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3">
            {(data?.connectors || []).map((c) => (
              <li key={c.id} className="flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-slate-700">{c.label}</p>
                  <p className="text-[10px] text-slate-500">
                    {c.last_fetched ? `Snapshot ${c.last_fetched}` : "Frozen fallback"}
                  </p>
                </div>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    c.status === "snapshot"
                      ? "bg-eco-teal/10 text-eco-teal"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {c.status}
                </span>
              </li>
            ))}
          </ul>

          {data?.trap1 && (
            <div className="mt-3 rounded-md bg-mist px-2.5 py-2 text-[11px] text-slate-600">
              <span className="font-semibold text-reflow-teal">Trap 1 guard:</span> Causal Q4 fill
              covers {data.trap1.causal_fill_coverage_pct}% (avoids {data.trap1.drop_pct}% inner-join
              row loss).
            </div>
          )}

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-reflow-teal hover:bg-mist disabled:opacity-60"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "Checking…" : "Refresh connectors"}
            </button>
            {toast && <span className="text-[10px] text-slate-500">{toast}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
