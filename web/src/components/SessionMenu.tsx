"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, MapPin, RefreshCw, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import { useAssumptions } from "@/lib/assumptions-context";
import { useAuth } from "@/lib/auth-context";
import { useFacility } from "@/lib/facility-context";
import { useRole } from "@/lib/role-context";
import { useSite } from "@/lib/site-context";
import {
  SNAPSHOT_COUNTRIES,
  snapshotCountryName,
  snapshotSystemByCode,
  snapshotSystemListLabel,
  snapshotSystemPlaceName,
} from "@/lib/snapshot-data";
import { ROLE_LABELS } from "@/lib/types";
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
  const { site, setIso3 } = useSite();
  const { account, signOut } = useAuth();
  const { role } = useRole();
  const { setOpen: setAssumptionsOpen } = useAssumptions();
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [countries, setCountries] = useState(SNAPSHOT_COUNTRIES);

  const activeSystem = site.systemCode ? snapshotSystemByCode(site.systemCode) : undefined;
  const countryName = site.iso3 ? snapshotCountryName(site.iso3) : null;
  const locationName =
    site.name ||
    (activeSystem ? snapshotSystemListLabel(activeSystem) : null) ||
    countryName ||
    facility?.facilityName ||
    null;
  const locationPlace =
    (activeSystem ? snapshotSystemListLabel(activeSystem) : null) ||
    (site.systemCode ? snapshotSystemPlaceName(site.systemCode) : null) ||
    null;
  const locationIso3 = site.iso3 || facility?.iso3 || "";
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
    api
      .countries()
      .then((rows) => {
        if (!rows.length) return;
        setCountries(
          rows
            .map((row) => ({ iso3: row.iso3, name: row.name }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
      })
      .catch(() => undefined);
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

  function changeCountry(next: string) {
    const iso3 = next.toUpperCase();
    if (!iso3 || iso3 === site.iso3) return;
    setIso3(iso3);
    setOpen(false);
    router.push(`/app/radar?iso3=${iso3}`);
  }

  return (
    <div className="relative flex items-center gap-1.5" ref={rootRef}>
      <label className="relative inline-flex max-w-[240px] cursor-pointer items-center gap-2 rounded-full border border-[#0F8A7A]/25 bg-[#E7F4F2] px-3 py-1.5 text-left text-sm text-slate-800 shadow-sm sm:max-w-xs">
        <MapPin size={16} strokeWidth={1.75} className="shrink-0 text-[#0F8A7A]" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-slate-900">
            {countryName || "Pick a country"}
          </span>
          <span className="block truncate text-xs font-semibold text-[#0F8A7A]">
            {locationPlace || "Change country"}
          </span>
        </span>
        <select
          aria-label="Change country"
          className="absolute inset-0 z-10 cursor-pointer opacity-0"
          value={locationIso3}
          onChange={(event) => changeCountry(event.target.value)}
        >
          {!locationIso3 ? <option value="">Pick a country</option> : null}
          {countries.map((country) => (
            <option key={country.iso3} value={country.iso3}>
              {country.name}
            </option>
          ))}
        </select>
        <ChevronDown size={16} strokeWidth={1.75} className="shrink-0 text-[#0F8A7A]" aria-hidden />
      </label>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-700 shadow-sm"
      >
        <ChevronDown size={16} strokeWidth={1.75} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-14 z-50 w-[min(calc(100vw-32px),22rem)] rounded-2xl border border-slate-200/80 bg-white p-4 shadow-lg"
        >
          <div className="border-b border-hairline pb-4">
            <p className="text-base font-semibold text-ink">
              {locationName || countryName || "Hospital session"}
            </p>
            <p className="mt-1 text-base leading-relaxed text-muted">
              {locationIso3 || "—"}
              {locationBeds != null ? ` · ${locationBeds.toLocaleString("en-GB")} beds` : ""}
            </p>
            <p className="mt-3 text-base text-muted">
              Use the teal pill to switch country. Open Radar if you want a specific hospital network.
            </p>
            <Link
              href="/app/radar"
              onClick={() => setOpen(false)}
              className="mt-3 inline-flex text-base font-semibold text-action"
            >
              Open Radar
            </Link>
          </div>

          {locationPlace ? (
            <p className="mt-4 text-base text-muted">
              {locationPlace} network · full dashboard access
            </p>
          ) : (
            <p className="mt-4 text-base text-muted">{ROLE_LABELS[role]}</p>
          )}

          <div className="mt-4 border-t border-hairline pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-base text-ink">
                <span
                  className={cn(
                    "mr-2 inline-block h-2 w-2 rounded-full",
                    offline ? "bg-watch" : "bg-clear",
                  )}
                  aria-hidden
                />
                {offline ? "Offline snapshot" : "Live cited snapshot"}
              </p>
              <button
                type="button"
                onClick={() => void refresh()}
                disabled={refreshing}
                className="inline-flex items-center gap-2 text-sm font-semibold text-action disabled:opacity-40"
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
                    <li key={item.id} className="flex justify-between gap-3 text-sm">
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
            {note ? <p className="mt-2 text-sm text-muted">{note}</p> : null}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-hairline pt-4">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setAssumptionsOpen(true);
              }}
              className="inline-flex items-center gap-2 text-left text-base text-ink"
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
              className="inline-flex items-center gap-2 text-left text-base text-muted"
            >
              <LogOut size={16} strokeWidth={1.75} />
              Sign out
            </button>
            {!facility && !account ? (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="text-base font-semibold text-action"
              >
                Facility sign in
              </Link>
            ) : null}
            {account ? <p className="text-sm text-muted">{account.email}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
