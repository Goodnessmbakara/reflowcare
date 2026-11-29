"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { DataFooter } from "@/components/DataFooter";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ROLE_LABELS, type Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const SANDBOX: { role: Role; blurb: string }[] = [
  { role: "ward_ops", blurb: "Approve patient moves and burnout alerts." },
  { role: "pharmacist", blurb: "Approve medicine rescues and block purchase orders." },
  { role: "cfo", blurb: "Issue the savings receipt and read the ledger." },
];

function safeNext(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/login")) return "/app";
  return raw;
}

export default function LoginPage() {
  const router = useRouter();
  const { status, signIn, signUp, enterDemo } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("ward_ops");
  const [facilityName, setFacilityName] = useState("Demo University Hospital Trust");
  const [iso3, setIso3] = useState("GBR");
  const [bedCount, setBedCount] = useState(850);
  const [countries, setCountries] = useState<{ iso3: string; name: string }[]>([
    { iso3: "GBR", name: "United Kingdom" },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState<Role | null>(null);
  const [nextHref, setNextHref] = useState("/app");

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

  const countryName = useMemo(
    () => countries.find((country) => country.iso3 === iso3)?.name || iso3,
    [countries, iso3],
  );

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        await signUp({ email, password, name, role, facilityName, iso3, bedCount });
      }
      router.push(nextHref);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onDemo(nextRole: Role) {
    setError(null);
    setDemoBusy(nextRole);
    try {
      await enterDemo({ role: nextRole, facilityName, iso3, bedCount });
      router.push(nextHref);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo sign-in failed. Try again.");
    } finally {
      setDemoBusy(null);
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
          Sign in to the command center
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted">
          Hospital leads use an email and password. Judges can still enter with one click. The country savings estimate does not need an account.
        </p>

        <form className="mt-8 max-w-xl space-y-6" onSubmit={(event) => void onSubmit(event)}>
          {mode === "signup" ? (
            <Field label="Name" id="account-name">
              <input
                id="account-name"
                className="field"
                value={name}
                required
                autoComplete="name"
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
          ) : null}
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
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          {mode === "signup" ? (
            <>
              <Field label="Facility name" id="facility-name">
                <input
                  id="facility-name"
                  className="field"
                  value={facilityName}
                  required
                  onChange={(event) => setFacilityName(event.target.value)}
                />
              </Field>
              <Field label="Country" id="facility-iso">
                <select id="facility-iso" className="field" value={iso3} onChange={(event) => setIso3(event.target.value)}>
                  {countries.map((country) => (
                    <option key={country.iso3} value={country.iso3}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Bed count" id="facility-beds">
                <input
                  id="facility-beds"
                  className="field"
                  type="number"
                  min={1}
                  value={bedCount}
                  onChange={(event) => setBedCount(Number(event.target.value))}
                />
              </Field>
              <Field label="Role" id="facility-role">
                <select
                  id="facility-role"
                  className="field"
                  value={role}
                  onChange={(event) => setRole(event.target.value as Role)}
                >
                  {(Object.keys(ROLE_LABELS) as Role[]).map((item) => (
                    <option key={item} value={item}>
                      {ROLE_LABELS[item]}
                    </option>
                  ))}
                </select>
              </Field>
              <p className="text-xs text-muted">Account is stored for {countryName}. Password needs 8 characters.</p>
            </>
          ) : null}
          {error ? (
            <div role="alert" className="rounded-lg border border-health-red bg-paper p-4">
              <p className="text-sm text-health-red">{error}</p>
            </div>
          ) : null}
          <Button type="submit" size="landing" disabled={busy || demoBusy !== null}>
            {busy ? (mode === "signup" ? "Creating account…" : "Signing in…") : mode === "signup" ? "Create account" : "Sign in"}
          </Button>
        </form>
        <p className="mt-6 text-sm text-muted">
          {mode === "signin" ? (
            <button type="button" className="font-semibold text-action" onClick={() => { setMode("signup"); setError(null); }}>
              Create an account
            </button>
          ) : (
            <button type="button" className="font-semibold text-action" onClick={() => { setMode("signin"); setError(null); }}>
              Already have an account? Sign in
            </button>
          )}
        </p>

        <section className="mt-12 max-w-xl border-t border-hairline pt-8">
          <h2 className="text-sm font-semibold text-ink">Judge sandbox</h2>
          <p className="mt-2 text-sm text-muted">
            One click signs in as a seeded demo lead. No password. The public landing stays open either way.
          </p>
          <ul className="mt-6 overflow-hidden rounded-lg border border-hairline bg-paper">
            {SANDBOX.map((item) => (
              <li key={item.role} className="border-b border-hairline last:border-b-0">
                <button
                  type="button"
                  disabled={busy || demoBusy !== null}
                  onClick={() => void onDemo(item.role)}
                  className={cn(
                    "flex w-full flex-col items-start px-4 py-4 text-left disabled:opacity-40",
                  )}
                >
                  <span className="text-sm font-semibold text-ink">
                    {demoBusy === item.role ? "Signing in…" : ROLE_LABELS[item.role]}
                  </span>
                  <span className="mt-2 text-sm text-muted">{item.blurb}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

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
