"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { DataFooter } from "@/components/DataFooter";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useFacility } from "@/lib/facility-context";
import { useRole } from "@/lib/role-context";
import { ROLE_LABELS, type Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const SANDBOX: { role: Role; blurb: string }[] = [
  { role: "ward_ops", blurb: "Approve patient moves and burnout alerts." },
  { role: "pharmacist", blurb: "Approve medicine rescues and block purchase orders." },
  { role: "cfo", blurb: "Issue the savings receipt and read the ledger." },
];

export default function LoginPage() {
  const router = useRouter();
  const { signIn, facility } = useFacility();
  const { setRole } = useRole();
  const [tab, setTab] = useState<"sandbox" | "register">("sandbox");
  const [countries, setCountries] = useState<{ iso3: string; name: string }[]>([
    { iso3: "GBR", name: "United Kingdom" },
  ]);
  const [facilityName, setFacilityName] = useState("Demo University Hospital Trust");
  const [iso3, setIso3] = useState("GBR");
  const [bedCount, setBedCount] = useState(850);
  const [role, setFormRole] = useState<Role>("ward_ops");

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

  function enter(next: { facilityName: string; iso3: string; bedCount: number; role: Role }) {
    signIn(next);
    setRole(next.role);
    router.push("/app");
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-hairline bg-paper">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-6">
          <Link href="/" aria-label="ReflowCare home">
            <Logo priority />
          </Link>
          <p className="text-xs text-muted">Facility sandbox · no password</p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[720px] flex-1 px-6 py-16">
        <h1 className="text-2xl font-semibold tracking-[-0.015em] text-ink sm:text-[32px] sm:leading-[1.15]">
          Sign in to the command center
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted">
          One click enters as a hospital lead. The public savings estimate stays open without an account.
        </p>
        <div className="mt-8 flex gap-2" role="tablist" aria-label="Sign-in mode">
          {(
            [
              ["sandbox", "Role sandbox"],
              ["register", "Register facility"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "h-10 rounded-lg px-4 text-sm",
                tab === id ? "bg-teal-wash font-semibold text-reflow-teal" : "border border-hairline bg-paper text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "sandbox" ? (
          <ul className="mt-8 overflow-hidden rounded-lg border border-hairline bg-paper">
            {SANDBOX.map((item) => (
              <li key={item.role} className="border-b border-hairline last:border-b-0">
                <button
                  type="button"
                  onClick={() =>
                    enter({
                      facilityName: facility?.facilityName || "ReflowCare Demo Trust",
                      iso3: facility?.iso3 || "GBR",
                      bedCount: facility?.bedCount || 850,
                      role: item.role,
                    })
                  }
                  className="flex w-full flex-col items-start px-4 py-4 text-left"
                >
                  <span className="text-sm font-semibold text-ink">{ROLE_LABELS[item.role]}</span>
                  <span className="mt-2 text-sm text-muted">{item.blurb}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <form
            className="mt-8 max-w-xl space-y-6"
            onSubmit={(event) => {
              event.preventDefault();
              enter({ facilityName, iso3, bedCount, role });
            }}
          >
            <Field label="Facility name">
              <input id="facility-name" className="field" value={facilityName} required onChange={(event) => setFacilityName(event.target.value)} />
            </Field>
            <Field label="Country">
              <select id="facility-iso" className="field" value={iso3} onChange={(event) => setIso3(event.target.value)}>
                {countries.map((country) => (
                  <option key={country.iso3} value={country.iso3}>
                    {country.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Bed count">
              <input id="facility-beds" className="field" type="number" min={1} value={bedCount} onChange={(event) => setBedCount(Number(event.target.value))} />
            </Field>
            <Field label="Starting role">
              <select id="facility-role" className="field" value={role} onChange={(event) => setFormRole(event.target.value as Role)}>
                {(Object.keys(ROLE_LABELS) as Role[]).map((item) => (
                  <option key={item} value={item}>
                    {ROLE_LABELS[item]}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-xs text-muted">Stored in this browser only, for {countryName}.</p>
            <Button type="submit" size="landing">
              Enter command center
            </Button>
          </form>
        )}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-muted">{label}</span>
      <div className="mt-2">{children}</div>
    </label>
  );
}
