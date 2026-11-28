"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { api } from "@/lib/api";

type EnrichmentPayload = {
  message: string;
};

/** Minimal connector line — prefer SessionMenu in AppShell. */
export function EnrichmentStatus() {
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    api
      .enrichmentStatus()
      .then(() => setOffline(false))
      .catch(() => setOffline(true));
  }, []);

  async function refresh() {
    setRefreshing(true);
    try {
      const res = (await api.enrichmentRefresh()) as { message?: string; status?: EnrichmentPayload };
      setMessage(res.message || "Kept cited snapshot");
      setOffline(false);
    } catch {
      setOffline(true);
      setMessage("Offline — using cited snapshot");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="inline-flex items-center gap-2 text-[13px] text-slate-500">
      <span
        className={`h-1.5 w-1.5 rounded-full ${offline ? "bg-signal-amber" : "bg-eco-teal"}`}
      />
      <span>{offline ? "Offline snapshot" : "Cited snapshot"}</span>
      <button
        type="button"
        onClick={refresh}
        disabled={refreshing}
        aria-label="Refresh connectors"
        className="rounded-full p-1 hover:bg-mist disabled:opacity-60"
      >
        <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
      </button>
      {message && <span className="text-[12px] text-slate-400">{message}</span>}
    </div>
  );
}
