"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useFacility } from "@/lib/facility-context";
import { useRole } from "@/lib/role-context";
import { ROLE_LABELS, type Role } from "@/lib/types";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { ListRow, PrimaryButton, SegmentedControl } from "@/components/ui";

const SANDBOX_ROLES: { role: Role; blurb: string }[] = [
  {
    role: "ward_ops",
    blurb: "Rebalance elective load and acknowledge burnout / ED crash alerts.",
  },
  {
    role: "pharmacist",
    blurb: "Approve inter-hospital supply swaps and intercept duplicate POs.",
  },
  {
    role: "cfo",
    blurb: "Issue CFO & SDG 12 receipts and inspect the audit ledger.",
  },
];

type CountryOpt = { iso3: string; name: string };

export default function FacilityLoginPage() {
  const router = useRouter();
  const { signIn, facility } = useFacility();
  const { setRole } = useRole();
  const [tab, setTab] = useState<"sandbox" | "register">("sandbox");
  const [countries, setCountries] = useState<CountryOpt[]>([]);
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
            .map((r) => ({ iso3: r.iso3, name: r.name }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        ),
      )
      .catch(() =>
        setCountries([
          { iso3: "GBR", name: "United Kingdom" },
          { iso3: "CAN", name: "Canada" },
          { iso3: "NZL", name: "New Zealand" },
          { iso3: "USA", name: "United States" },
          { iso3: "IND", name: "India" },
          { iso3: "FIN", name: "Finland" },
        ]),
      );
  }, []);

  const countryName = useMemo(
    () => countries.find((c) => c.iso3 === iso3)?.name || iso3,
    [countries, iso3],
  );

  function enterWorkspace(next: {
    facilityName: string;
    iso3: string;
    bedCount: number;
    role: Role;
  }) {
    signIn(next);
    setRole(next.role);
    router.push("/app/tracker");
  }

  function oneClick(roleId: Role) {
    enterWorkspace({
      facilityName: facility?.facilityName || "ReflowCare Demo Trust",
      iso3: facility?.iso3 || "GBR",
      bedCount: facility?.bedCount || 850,
      role: roleId,
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-[var(--hairline)] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-between px-4 sm:h-14 sm:px-6">
          <Link href="/">
            <Image
              src="/brand/reflowcare-logo-full.svg"
              alt="ReflowCare"
              width={150}
              height={38}
              unoptimized
              priority
              className="h-7 w-auto"
            />
          </Link>
          <p className="text-[13px] text-slate-500">Facility Sandbox · Demo</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
        <p className="section-label">No passwords · Local demo session</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-5xl">
          Facility Sign-In
        </h1>
        <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-slate-500">
          Enter as any judge persona in one click, or register a temporary hospital trust stored
          only in this browser. The public rescue stays login-free.
        </p>

        <div className="mt-8">
          <SegmentedControl
            ariaLabel="Sign-in mode"
            value={tab}
            onChange={setTab}
            options={[
              { value: "sandbox", label: "Role sandbox" },
              { value: "register", label: "Register facility" },
            ]}
          />
        </div>

        {tab === "sandbox" ? (
          <div className="mt-8 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {SANDBOX_ROLES.map((item) => (
              <ListRow
                key={item.role}
                title={ROLE_LABELS[item.role]}
                description={item.blurb}
                onClick={() => oneClick(item.role)}
              />
            ))}
          </div>
        ) : (
          <form
            className="mt-8 max-w-xl space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              enterWorkspace({ facilityName, iso3, bedCount, role });
            }}
          >
            <div>
              <label htmlFor="facility-name" className="section-label">
                Facility name
              </label>
              <input
                id="facility-name"
                value={facilityName}
                onChange={(e) => setFacilityName(e.target.value)}
                required
                className="mt-2 w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3 text-[15px] font-medium text-reflow-teal-deep focus:outline-none focus:ring-2 focus:ring-reflow-teal/20"
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="facility-iso3" className="section-label">
                  Country
                </label>
                <select
                  id="facility-iso3"
                  value={iso3}
                  onChange={(e) => setIso3(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3 text-[15px] font-medium text-reflow-teal-deep focus:outline-none focus:ring-2 focus:ring-reflow-teal/20"
                >
                  {countries.map((c) => (
                    <option key={c.iso3} value={c.iso3}>
                      {c.name} ({c.iso3})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="facility-beds" className="section-label">
                  Bed count
                </label>
                <input
                  id="facility-beds"
                  type="number"
                  min={1}
                  value={bedCount}
                  onChange={(e) => setBedCount(Number(e.target.value))}
                  className="mt-2 w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3 text-[15px] font-medium text-reflow-teal-deep focus:outline-none focus:ring-2 focus:ring-reflow-teal/20"
                />
              </div>
            </div>
            <div>
              <label htmlFor="facility-role" className="section-label">
                Starting role
              </label>
              <select
                id="facility-role"
                value={role}
                onChange={(e) => setFormRole(e.target.value as Role)}
                className="mt-2 w-full rounded-xl border border-[var(--hairline)] bg-white px-4 py-3 text-[15px] font-medium text-reflow-teal-deep focus:outline-none focus:ring-2 focus:ring-reflow-teal/20"
              >
                {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-[13px] text-slate-500">
              Session for {countryName} is stored in localStorage only.
            </p>
            <PrimaryButton type="submit">Enter My Facility Tracker</PrimaryButton>
          </form>
        )}

        <p className="mt-10 text-[15px] text-slate-500">
          Prefer the public demo?{" "}
          <Link href="/" className="font-semibold text-reflow-teal hover:opacity-80">
            Stay on the rescue
          </Link>
          .
        </p>
      </main>

      <LandingFooter />
    </div>
  );
}
