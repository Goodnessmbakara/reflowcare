"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { RescueResult } from "@/lib/types";
import { DataFooter } from "@/components/DataFooter";
import { SourceBadge } from "@/components/SourceBadge";

type CountryOpt = { iso3: string; name: string };

export default function RescueLandingPage() {
  const [countries, setCountries] = useState<CountryOpt[]>([]);
  const [iso3, setIso3] = useState("GBR");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RescueResult | null>(null);

  useEffect(() => {
    api
      .countries()
      .then((c) => setCountries(c.map((x) => ({ iso3: x.iso3, name: x.name }))))
      .catch(() =>
        setCountries([
          { iso3: "GBR", name: "United Kingdom" },
          { iso3: "NZL", name: "New Zealand" },
          { iso3: "USA", name: "United States" },
        ]),
      );
  }, []);

  async function runRescue() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.rescue(iso3);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rescue failed — is the API running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Image
            src="/brand/reflowcare-mark.svg"
            alt="ReflowCare"
            width={36}
            height={36}
            unoptimized
          />
          <div className="flex gap-3 text-xs font-semibold text-slate-500">
            <Link href="/app/overview" className="hover:text-reflow-teal">
              Command center
            </Link>
            <Link href="/vote" className="hover:text-reflow-teal">
              How to vote
            </Link>
          </div>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 opacity-40"
          style={{
            backgroundImage: "url(/wf2/hero-atmosphere.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />

        <div className="flex flex-col items-center text-center">
          <Image
            src="/brand/reflowcare-logo-preferred.png"
            alt="ReflowCare"
            width={280}
            height={80}
            className="h-16 w-auto object-contain"
            priority
          />
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-reflow-teal-deep sm:text-4xl">
            Test your country’s rescue in 15 seconds
          </h1>
          <p className="mt-3 max-w-md text-sm text-slate-500">
            No login. Pick a country, run the autopilot, share the Impact Card —
            then vote with all 1,000 LMS points on your own mobile data.
          </p>

          <div className="mt-8 flex w-full max-w-lg flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={iso3}
              onChange={(e) => setIso3(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-reflow-teal-deep"
            >
              {countries.map((c) => (
                <option key={c.iso3} value={c.iso3}>
                  {c.name} ({c.iso3})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={runRescue}
              disabled={loading}
              className="rounded-lg bg-reflow-teal px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {loading ? "Running…" : "Run Autonomous Rescue"}
            </button>
          </div>
          {error && <p className="mt-3 text-sm text-health-red">{error}</p>}
        </div>

        {result && (
          <section className="mt-10 space-y-6">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <Image
                src="/wf2/result-stage.jpg"
                alt="Rescue result stage"
                width={1280}
                height={720}
                className="h-auto w-full object-cover"
              />
              <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
                <Metric label="Weeks cut" value={result.weeks_cut} />
                <Metric label="Beds unlocked" value={result.beds_unlocked} />
                <Metric label="£ rescued" value={`£${result.gbp_rescued.toLocaleString()}`} />
                <Metric label="kWh saved" value={result.kwh.toLocaleString()} />
              </div>
              <div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
                <SourceBadge layer="L1" />
                <SourceBadge layer="L2" />
                <span>Water {result.liters.toLocaleString()} L · CO₂e {result.co2e_tonnes} t</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Grade title="Capacity grade" value={result.grades.capacity} icon="/wf2/icon-capacity.svg" />
              <Grade title="Supply waste risk" value={result.grades.supply_waste_risk} icon="/wf2/icon-supply.svg" />
              <Grade title="Green Care score" value={String(result.grades.green_care)} icon="/wf2/icon-eco.svg" />
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href={`/impact/${result.run_id}`}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-reflow-teal"
              >
                Share Impact Card
              </Link>
              <Link
                href="/vote"
                className="rounded-lg bg-reflow-teal px-4 py-2.5 text-sm font-bold text-white"
              >
                Vote with 1,000 points
              </Link>
            </div>
          </section>
        )}

        {!result && (
          <div className="mt-12 overflow-hidden rounded-lg border border-dashed border-slate-200 bg-white/70 p-6 text-center">
            <Image
              src="/wf2/globe-select.jpg"
              alt=""
              width={200}
              height={200}
              className="mx-auto h-28 w-28 object-contain opacity-80"
            />
            <p className="mt-3 text-sm text-slate-500">
              Result stage appears here after you run a rescue.
            </p>
          </div>
        )}
      </main>
      <DataFooter />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="metric-num text-xl text-reflow-teal">{value}</p>
    </div>
  );
}

function Grade({ title, value, icon }: { title: string; value: string; icon: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <Image src={icon} alt="" width={40} height={40} unoptimized />
      <div>
        <p className="text-[10px] uppercase tracking-wide text-slate-500">{title}</p>
        <p className="metric-num text-lg text-reflow-teal-deep">{value}</p>
      </div>
    </div>
  );
}
