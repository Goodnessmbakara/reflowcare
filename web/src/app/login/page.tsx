"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { DataFooter } from "@/components/DataFooter";
import { Button } from "@/components/ui/button";
import { api, type HospitalSystem } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { SNAPSHOT_COUNTRIES, snapshotSystemsForCountry } from "@/lib/snapshot-data";

function safeNext(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/login")) return "/app";
  return raw;
}

export default function LoginPage() {
  const router = useRouter();
  const { status, enterHospital, signIn } = useAuth();
  const [iso3, setIso3] = useState("GBR");
  const [systemCode, setSystemCode] = useState(() => snapshotSystemsForCountry("GBR")[0]?.system_code || "");
  const [countries, setCountries] = useState<{ iso3: string; name: string }[]>(SNAPSHOT_COUNTRIES);
  const [systems, setSystems] = useState<HospitalSystem[]>(() => snapshotSystemsForCountry("GBR") as HospitalSystem[]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [nextHref, setNextHref] = useState("/app");
  const [emailMode, setEmailMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    setNextHref(safeNext(new URLSearchParams(window.location.search).get("next")));
  }, []);

  useEffect(() => {
    if (status === "authenticated") router.replace(nextHref);
  }, [status, nextHref, router]);

  useEffect(() => {
    api
      .countries()
      .then((rows) =>
        setCountries(
          rows
            .map((row) => ({ iso3: row.iso3, name: row.name }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        ),
      )
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    const snapshot = snapshotSystemsForCountry(iso3) as HospitalSystem[];
    setSystems(snapshot);
    setSystemCode(snapshot[0]?.system_code || "");
    api
      .systems(iso3)
      .then((rows) => {
        if (!active || !rows.length) return;
        setSystems(rows);
        setSystemCode((current) =>
          rows.some((row) => row.system_code === current) ? current : rows[0].system_code,
        );
      })
      .catch(() => {
        /* keep processed snapshot defaults */
      });
    return () => {
      active = false;
    };
  }, [iso3]);

  const selected = useMemo(
    () => systems.find((row) => row.system_code === systemCode) || null,
    [systemCode, systems],
  );

  async function onEnterHospital(event: React.FormEvent) {
    event.preventDefault();
    if (!systemCode) {
      setError("Pick a hospital network from the dataset.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await enterHospital(systemCode);
      router.push(nextHref);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open that hospital dashboard.");
    } finally {
      setBusy(false);
    }
  }

  async function onEmailSignIn(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email, password);
      router.push(nextHref);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-hairline bg-paper">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-6">
          <Link href="/" aria-label="ReflowCare home">
            <Logo priority />
          </Link>
          <p className="text-xs text-muted">Public estimate stays open</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[720px] flex-1 px-6 py-16">
        <h1 className="text-2xl font-semibold tracking-[-0.015em] text-ink sm:text-[32px] sm:leading-[1.15]">
          Open a hospital dashboard
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted">
          Choose any regional hospital network from the Track 1 dataset. No role gate — you land
          straight in that site&apos;s command center.
        </p>

        <form className="mt-8 max-w-xl space-y-6" onSubmit={(event) => void onEnterHospital(event)}>
          <Field label="Country" id="hospital-country">
            <select
              id="hospital-country"
              className="field"
              value={iso3}
              onChange={(event) => setIso3(event.target.value)}
            >
              {countries.map((country) => (
                <option key={country.iso3} value={country.iso3}>
                  {country.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Hospital network" id="hospital-system">
            <select
              id="hospital-system"
              className="field"
              value={systemCode}
              onChange={(event) => setSystemCode(event.target.value)}
              required
            >
              {systems.length === 0 ? <option value="">Loading networks…</option> : null}
              {systems.map((row) => (
                <option key={row.system_code} value={row.system_code}>
                  {row.label ||
                    `${row.country_name} ${row.area_type || "Network"} · ${row.system_code.split("-").pop()}`}
                </option>
              ))}
            </select>
          </Field>
          {selected ? (
            <p className="text-xs text-muted">
              {selected.zone_name ? (
                <>
                  <span className="font-semibold text-ink">{selected.zone_name}</span>
                  {" · L2 zone · "}
                </>
              ) : selected.area_type ? (
                <>
                  <span className="font-semibold text-ink">{selected.area_type}</span>
                  {" · "}
                </>
              ) : null}
              {selected.hospitals_count.toLocaleString("en-GB")} hospitals in network · est.{" "}
              {selected.bed_count.toLocaleString("en-GB")} beds ·{" "}
              {Math.round(selected.population_thousands).toLocaleString("en-GB")}k population
            </p>
          ) : null}
          {error ? (
            <div role="alert" className="rounded-lg border border-health-red bg-paper p-4">
              <p className="text-sm text-health-red">{error}</p>
            </div>
          ) : null}
          <Button type="submit" size="landing" disabled={busy || !systemCode}>
            {busy ? "Opening dashboard…" : "Enter command center"}
          </Button>
        </form>

        <div className="mt-12 max-w-xl border-t border-hairline pt-8">
          <button
            type="button"
            className="text-sm font-semibold text-action"
            onClick={() => {
              setEmailMode((value) => !value);
              setError(null);
            }}
          >
            {emailMode ? "Hide email sign-in" : "Have an email account? Sign in"}
          </button>
          {emailMode ? (
            <form className="mt-6 space-y-6" onSubmit={(event) => void onEmailSignIn(event)}>
              <Field label="Email" id="account-email">
                <input
                  id="account-email"
                  className="field"
                  type="email"
                  value={email}
                  required
                  autoComplete="email"
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
              <Field label="Password" id="account-password">
                <input
                  id="account-password"
                  className="field"
                  type="password"
                  value={password}
                  required
                  autoComplete="current-password"
                  onChange={(event) => setPassword(event.target.value)}
                />
              </Field>
              <Button type="submit" size="landing" disabled={busy}>
                {busy ? "Signing in…" : "Sign in with email"}
              </Button>
            </form>
          ) : null}
        </div>

        <p className="mt-8 text-sm text-muted">
          <Link href="/" className="font-semibold text-action">
            Back to the public estimate
          </Link>
        </p>
      </main>
      <DataFooter />
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <label className="block" htmlFor={id}>
      <span className="text-xs font-semibold text-muted">{label}</span>
      <div className="mt-2">{children}</div>
    </label>
  );
}
