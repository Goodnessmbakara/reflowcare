"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Building2, ShieldCheck, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { useFacility } from "@/lib/facility-context";
import { useRole } from "@/lib/role-context";
import { ROLE_LABELS, type Role } from "@/lib/types";
import { LandingFooter } from "@/components/landing/LandingFooter";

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
        setCountries(rows.map((r) => ({ iso3: r.iso3, name: r.name })).sort((a, b) => a.name.localeCompare(b.name))),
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
    <div className="flex min-h-screen flex-col bg-white font-sans text-[15px] leading-[1.55]">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4 lg:px-12">
          <Link href="/">
            <Image
              src="/brand/reflowcare-logo-full.svg"
              alt="ReflowCare"
              width={150}
              height={38}
              unoptimized
              priority
              className="h-8 w-auto"
            />
          </Link>
          <p className="eyebrow text-slate-400">Facility Sandbox · Demo only</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 sm:py-14 lg:px-12">
        <div className="max-w-2xl">
          <p className="eyebrow inline-flex items-center gap-1.5 border border-eco-teal/30 bg-eco-teal/10 px-3 py-1 text-eco-teal">
            <ShieldCheck className="h-3.5 w-3.5" />
            No passwords · Local demo session
          </p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-4xl">
            Facility Sign-In &amp; Onboarding
          </h1>
          <p className="mt-3 text-[15px] leading-[1.55] text-slate-600">
            Enter the command center as any judge persona in one click, or register a temporary
            hospital trust session stored only in this browser. The public 15-second rescue on the
            homepage stays login-free.
          </p>
        </div>

        <div className="mt-8 inline-flex border border-slate-200 bg-mist/60 p-1">
          <button
            type="button"
            onClick={() => setTab("sandbox")}
            className={`px-4 py-2 text-[13px] font-semibold transition-colors ${
              tab === "sandbox" ? "bg-reflow-teal text-white" : "text-slate-600 hover:text-reflow-teal-deep"
            }`}
          >
            1-Click Role Sandbox
          </button>
          <button
            type="button"
            onClick={() => setTab("register")}
            className={`px-4 py-2 text-[13px] font-semibold transition-colors ${
              tab === "register" ? "bg-reflow-teal text-white" : "text-slate-600 hover:text-reflow-teal-deep"
            }`}
          >
            Register New Facility
          </button>
        </div>

        {tab === "sandbox" ? (
          <div className="mt-8 grid divide-y divide-slate-200 border border-slate-200 bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
            {SANDBOX_ROLES.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => oneClick(item.role)}
                className="group p-6 text-left transition-colors hover:bg-mist/40 lg:p-8"
              >
                <span className="eyebrow inline-flex items-center gap-1.5 text-eco-teal">
                  <Sparkles className="h-3.5 w-3.5" />
                  Enter as
                </span>
                <h2 className="mt-2 font-display text-xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep">
                  {ROLE_LABELS[item.role]}
                </h2>
                <p className="mt-2.5 text-[15px] leading-[1.55] text-slate-600">{item.blurb}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-[13px] font-semibold text-reflow-teal group-hover:underline">
                  Open Command Center
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        ) : (
          <form
            className="mt-8 max-w-2xl space-y-4 border border-slate-200 bg-mist/40 p-6 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              enterWorkspace({ facilityName, iso3, bedCount, role });
            }}
          >
            <div>
              <label htmlFor="facility-name" className="eyebrow text-slate-500">
                Facility name
              </label>
              <input
                id="facility-name"
                value={facilityName}
                onChange={(e) => setFacilityName(e.target.value)}
                required
                className="mt-1.5 w-full border border-slate-200 bg-white px-3 py-2.5 text-[15px] font-medium text-reflow-teal-deep focus:border-reflow-teal focus:outline-none"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="facility-iso3" className="eyebrow text-slate-500">
                  Country ISO3
                </label>
                <select
                  id="facility-iso3"
                  value={iso3}
                  onChange={(e) => setIso3(e.target.value)}
                  className="mt-1.5 w-full border border-slate-200 bg-white px-3 py-2.5 text-[15px] font-medium text-reflow-teal-deep focus:border-reflow-teal focus:outline-none"
                >
                  {countries.map((c) => (
                    <option key={c.iso3} value={c.iso3}>
                      {c.name} ({c.iso3})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="facility-beds" className="eyebrow text-slate-500">
                  Bed count
                </label>
                <input
                  id="facility-beds"
                  type="number"
                  min={1}
                  value={bedCount}
                  onChange={(e) => setBedCount(Number(e.target.value))}
                  className="mt-1.5 w-full border border-slate-200 bg-white px-3 py-2.5 font-mono text-[15px] font-medium text-reflow-teal-deep tabular-nums focus:border-reflow-teal focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="facility-role" className="eyebrow text-slate-500">
                Starting role
              </label>
              <select
                id="facility-role"
                value={role}
                onChange={(e) => setFormRole(e.target.value as Role)}
                className="mt-1.5 w-full border border-slate-200 bg-white px-3 py-2.5 text-[15px] font-medium text-reflow-teal-deep focus:border-reflow-teal focus:outline-none"
              >
                {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-500">
              Session for <strong>{countryName}</strong> is stored in localStorage only. Backend
              remains country-scoped (no multi-tenant database).
            </p>
            <button
              type="submit"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-reflow-teal px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-reflow-teal-deep sm:w-auto"
            >
              <Building2 className="h-4 w-4" />
              Enter My Facility Tracker
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <p className="mt-8 text-[15px] text-slate-500">
          Prefer the public demo?{" "}
          <Link href="/" className="font-semibold text-reflow-teal hover:underline">
            Stay on the 15-second rescue
          </Link>
          .
        </p>
      </main>

      <LandingFooter />
    </div>
  );
}
