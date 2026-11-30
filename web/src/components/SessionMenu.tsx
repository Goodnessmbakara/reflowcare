"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, RefreshCw, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { useAuth } from "@/lib/auth-context";
import { useFacility } from "@/lib/facility-context";
import { useRole } from "@/lib/role-context";
import { useSite } from "@/lib/site-context";
import {
  snapshotCountryName,
  snapshotSystemByCode,
} from "@/lib/snapshot-data";
import { ROLE_LABELS, ROLE_SHORT_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

type Connector = { id: string; label: string; status: string; last_fetched?: string | null };

function connectorStatusLabel(status: string) {
  if (status === "offline") return "offline";
  if (status === "processed") return "snapshot";
  return status || "snapshot";
}

export function SessionMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { facility } = useFacility();
  const { site } = useSite();
  const { account, signOut } = useAuth();
  const { role } = useRole();
  const { setOpen: setAssumptionsOpen } = useAssumptions();
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const activeSystem = site.systemCode ? snapshotSystemByCode(site.systemCode) : undefined;
  const locationName =
    site.name ||
    activeSystem?.label ||
    (site.iso3 ? snapshotCountryName(site.iso3) : null) ||
    facility?.facilityName ||
    null;
  const locationCode = site.systemCode || activeSystem?.system_code || site.iso3 || facility?.systemCode || null;
  const locationIso3 = site.iso3 || facility?.iso3 || null;
  const locationBeds = activeSystem?.bed_count || (facility?.iso3 === locationIso3 ? facility.bedCount : null);

  useEffect(() => {
    api
      .enrichmentStatus()
      .then((res) => {
        const payload = res as { connectors?: Connector[] };
        setConnectors(payload.connectors ?? []);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  }, []);

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function refresh() {
    setRefreshing(true);
    try {
      const res = (await api.enrichmentRefresh()) as {
        message?: string;
        status?: { connectors?: Connector[] };
      };
      if (res.status?.connectors) setConnectors(res.status.connectors);
      setNote(res.message || "Kept cited snapshot");
      setOffline(false);
    } catch {
      setOffline(true);
      setNote("Offline — using cited snapshot");
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex max-w-[180px] items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-left text-sm text-slate-800 shadow-sm sm:max-w-xs"
      >
        <span className="min-w-0">
          <span className="block truncate font-semibold">
            {locationName || "Session"}
          </span>
          <span className="block truncate text-xs text-muted">
            {locationCode
              ? locationCode
              : account
                ? account.email
                : ROLE_SHORT_LABELS[role]}
          </span>
        </span>
        <ChevronDown size={16} strokeWidth={1.75} className="shrink-0 text-muted" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-14 z-50 w-[min(calc(100vw-32px),22rem)] rounded-2xl border border-slate-200/80 bg-white p-4 shadow-lg"
        >
          {locationName ? (
            <div className="border-b border-hairline pb-4">
              <p className="text-sm font-semibold text-ink">{locationName}</p>
              <p className="mt-2 text-xs text-muted">
                {locationIso3 || "—"}
                {locationBeds != null ? ` · ${locationBeds.toLocaleString("en-GB")} beds` : ""}
              </p>
            </div>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="text-sm font-semibold text-action">
              Facility sign in
            </Link>
          )}

          {locationCode ? (
            <p className="mt-4 text-xs text-muted">
              Network {locationCode} · full dashboard access (not role-gated)
            </p>
          ) : (
            <p className="mt-4 text-xs text-muted">{ROLE_LABELS[role]}</p>
          )}

          <div className="mt-4 border-t border-hairline pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-ink">
                <span
                  className={cn(
                    "mr-2 inline-block h-2 w-2 rounded-full",
                    offline ? "bg-watch" : "bg-clear",
                  )}
                  aria-hidden
                />
                {offline ? "Offline snapshot" : "Cited L2 snapshot"}
              </p>
              <button
                type="button"
                onClick={() => void refresh()}
                disabled={refreshing}
                className="inline-flex items-center gap-2 text-xs font-semibold text-action disabled:opacity-40"
              >
                <RefreshCw size={16} strokeWidth={1.75} className={refreshing ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>
            {connectors.length ? (
              <ul className="mt-2 space-y-2">
                {connectors.slice(0, 5).map((item) => {
                  const status = connectorStatusLabel(item.status);
                  const offlineConnector = status === "offline";
                  return (
                    <li key={item.id} className="flex justify-between gap-3 text-xs">
                      <span className="text-muted">{item.label}</span>
                      <span
                        className={cn(
                          "shrink-0 tabular-nums",
                          offlineConnector ? "text-slate-400" : "text-ink",
                        )}
                      >
                        {status}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            {note ? <p className="mt-2 text-xs text-muted">{note}</p> : null}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-hairline pt-4">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setAssumptionsOpen(true);
              }}
              className="inline-flex items-center gap-2 text-left text-sm text-ink"
            >
              <SlidersHorizontal size={16} strokeWidth={1.75} />
              Unit costs
            </button>
            <button
              type="button"
              onClick={() => {
                void signOut().then(() => router.push("/"));
                setOpen(false);
              }}
              className="inline-flex items-center gap-2 text-left text-sm text-muted"
            >
              <LogOut size={16} strokeWidth={1.75} />
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
