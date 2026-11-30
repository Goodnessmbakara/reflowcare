"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { gbp } from "@/lib/format";
import { SNAPSHOT_COUNTRIES } from "@/lib/snapshot-data";
import { cn } from "@/lib/utils";

type CountryOpt = { iso3: string; name: string };

type PoResult = {
  blocked?: boolean;
  gbp_protected?: number;
  qty?: number;
  sku_label?: string;
  donor?: string | null;
  receiver?: string | null;
  donor_name?: string | null;
  receiver_name?: string | null;
  ticket_id?: string;
  reason?: string;
  delivery?: { ok?: boolean; mode?: string };
};

type BoardMatch = {
  donor?: string | null;
  receiver?: string | null;
  donor_name?: string | null;
  receiver_name?: string | null;
};

const QTY = 500;

export function InterceptorDemo() {
  const router = useRouter();
  const { enterDemo } = useAuth();
  const [countries, setCountries] = useState<CountryOpt[]>(SNAPSHOT_COUNTRIES);
  const [iso3, setIso3] = useState("GBR");
  const [status, setStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [activeStep, setActiveStep] = useState(-1);
  const [result, setResult] = useState<PoResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .countries()
      .then((rows) => {
        if (!active || !rows.length) return;
        setCountries(
          rows
            .map((row) => ({ iso3: row.iso3, name: row.name }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const countryName = useMemo(
    () => countries.find((row) => row.iso3 === iso3)?.name || iso3,
    [countries, iso3],
  );

  const saved = result?.gbp_protected ?? 0;
  const donorLabel = result?.donor_name || result?.donor || "a sister hospital";
  const receiverLabel = result?.receiver_name || result?.receiver || "the busy hospital";
  const skuLabel = result?.sku_label || "surgical kits";

  const steps = [
    {
      id: "step-1",
      title: "Spot pressure",
      body: `Looks across ${countryName} for the busy ward that is about to place a big order.`,
    },
    {
      id: "step-2",
      title: "Find spare kits",
      body: result
        ? `Finds spare stock at ${donorLabel} that can cover the order.`
        : "Finds spare surgical kits at a sister hospital before they expire.",
    },
    {
      id: "step-3",
      title: "Pause the purchase",
      body: result
        ? result.blocked
          ? `Stops the ${QTY.toLocaleString("en-GB")} ${skuLabel} order for ${receiverLabel} and keeps ${gbp(saved)}.`
          : `Checked the order for ${receiverLabel}. No sister surplus was ready this time.`
        : `Pauses the new ${QTY.toLocaleString("en-GB")} kit order and claims the free stock first.`,
    },
    {
      id: "step-4",
      title: "Ask for a yes",
      body: result?.ticket_id
        ? `Creates ticket ${result.ticket_id} for the pharmacist to approve in the Command Center.`
        : "Creates a pharmacist approval so a human can confirm the move.",
    },
  ];

  async function run() {
    if (status === "running") return;
    setStatus("running");
    setError(null);
    setResult(null);
    setActiveStep(0);

    const timers = [1, 2, 3].map((step, index) =>
      window.setTimeout(() => setActiveStep(step), 350 * (index + 1)),
    );

    try {
      const supply = (await api.supply(iso3)) as { match?: BoardMatch };
      const match = supply.match || {};
      const orderingRegion =
        (match.receiver && match.receiver !== match.donor ? match.receiver : null) ||
        match.donor ||
        `${iso3}-R02`;

      const decision = (await api.poTest({
        region: orderingRegion,
        sku: "surgical_kit",
        qty: QTY,
        role: "pharmacist",
        iso3,
        dispatch_n8n: true,
      })) as PoResult;

      timers.forEach((id) => window.clearTimeout(id));
      setActiveStep(3);
      setResult(decision);
      setStatus("done");
    } catch (err) {
      timers.forEach((id) => window.clearTimeout(id));
      setActiveStep(-1);
      setStatus("error");
      setError(err instanceof Error ? err.message : "The live check did not finish. Try again.");
    }
  }

  function reset() {
    setStatus("idle");
    setActiveStep(-1);
    setResult(null);
    setError(null);
    setOpening(false);
  }

  async function openCommandCenter() {
    if (!result) return;
    setOpening(true);
    setError(null);
    try {
      const systemCode =
        (result.blocked && result.receiver) ||
        result.receiver ||
        result.donor ||
        `${iso3}-R02`;
      await enterDemo({
        systemCode,
        role: "pharmacist",
        iso3,
      });
      router.push("/app");
    } catch (err) {
      setOpening(false);
      setError(
        err instanceof Error
          ? err.message
          : "Could not open the Command Center. Try Choose a hospital network below.",
      );
    }
  }

  return (
    <section className="px-8 py-20 md:px-16 lg:px-24" id="interceptor">
      <div
        className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-slate-700/60 p-8 text-white shadow-2xl md:p-12"
        style={{ backgroundColor: "#0F8A7A" }}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />

        <div className="mx-auto mb-8 max-w-xl text-center">
          <h3 className="mt-3 text-2xl font-extrabold text-white md:text-3xl">
            Try to waste a purchase order
          </h3>
          <p className="mt-3 text-base leading-relaxed text-slate-100">
            Place a live test order for {QTY.toLocaleString("en-GB")} new surgical kits. ReflowCare
            checks the real hospital network, pauses the buy if a sister site already has spare stock,
            and opens an approval in the Command Center.
          </p>
        </div>

        <label className="mx-auto mb-8 flex max-w-sm flex-col gap-2 text-left">
          <span className="text-sm font-semibold text-white/90">Country for the test</span>
          <select
            className="rounded-full border-0 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-white/60"
            value={iso3}
            disabled={status === "running"}
            onChange={(event) => {
              setIso3(event.target.value);
              reset();
            }}
          >
            {countries.map((country) => (
              <option key={country.iso3} value={country.iso3}>
                {country.name}
              </option>
            ))}
          </select>
        </label>

        <div className="mb-10 flex justify-center">
          <button
            type="button"
            onClick={() => void (status === "done" || status === "error" ? reset() : run())}
            disabled={status === "running"}
            className={cn(
              "group relative flex items-center gap-2 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-wider shadow-lg transition-all active:scale-95 disabled:cursor-wait",
              status === "done"
                ? "bg-emerald-600 text-white"
                : status === "error"
                  ? "bg-[#D02125] text-white"
                  : status === "running"
                    ? "bg-slate-600 text-white"
                    : "bg-[#F3F7F8] text-[#D02125] hover:bg-slate-200",
            )}
          >
            {status === "idle" ? (
              <>
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#D02125]" />
                Test order: buy {QTY.toLocaleString("en-GB")} new surgical kits
              </>
            ) : null}
            {status === "running" ? `Checking ${countryName} hospital shelves…` : null}
            {status === "done"
              ? result?.blocked
                ? `Purchase order intercepted (${gbp(saved)} rescued)`
                : "Order checked — no sister surplus this time"
              : null}
            {status === "error" ? "Try the live check again" : null}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 text-left sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const lit = status === "done" || activeStep >= index;
            const current = status === "running" && activeStep === index;
            const highlight = status === "done" && index === 2 && Boolean(result?.blocked);
            return (
              <div
                key={step.id}
                id={step.id}
                className={cn(
                  "rounded-2xl border border-white/20 bg-white/10 p-3.5 transition-all",
                  lit && "bg-white/15",
                  current && "ring-2 ring-white/70",
                  highlight && "bg-slate-700/60 ring-2 ring-amber-400",
                )}
              >
                <div className="font-mono text-[10px] font-bold text-white">
                  NODE {String(index + 1).padStart(2, "0")}
                </div>
                <div className="mt-1 text-xs font-bold text-white">{step.title}</div>
                <div className="mt-1 text-[11px] leading-relaxed text-white">{step.body}</div>
              </div>
            );
          })}
        </div>

        {status === "done" && result ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-center font-mono text-xs leading-relaxed text-emerald-200">
              {result.blocked
                ? `✓ Live interception: ${gbp(saved)} kept. ${QTY.toLocaleString("en-GB")} ${skuLabel} would move from ${donorLabel} to ${receiverLabel}${result.ticket_id ? ` · ticket ${result.ticket_id}` : ""}.`
                : `✓ Live check finished for ${countryName}. ${result.reason || "No sister surplus covered this order."}`}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={opening}
                onClick={() => void openCommandCenter()}
                className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0F8A7A] shadow-sm transition hover:bg-slate-100 disabled:opacity-60"
              >
                {opening
                  ? "Opening Command Center…"
                  : result.ticket_id
                    ? "Approve it in Command Center"
                    : "Open Command Center"}
              </button>
              <button
                type="button"
                onClick={reset}
                className="rounded-full border border-white/40 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Run another test
              </button>
            </div>
          </div>
        ) : null}

        {status === "error" && error ? (
          <div className="mt-6 rounded-xl border border-red-300/50 bg-red-950/40 px-4 py-3 text-center text-sm text-red-100">
            {error}
          </div>
        ) : null}
      </div>
    </section>
  );
}
