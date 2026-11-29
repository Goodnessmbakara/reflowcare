"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    id: "step-1",
    title: "Burnout Watchdog",
    body: "Spots 19.4-wk waitlists and tired staff in Region R02 six months early.",
  },
  {
    id: "step-2",
    title: "60-Day Expiry Radar:",
    body: "Finds 310 surgical kits expiring in 45 days at sister Region R06.",
  },
  {
    id: "step-3",
    title: "Order Guardrail:",
    body: "Pauses the £75,000 vendor order and claims the 310 free kits first.",
  },
  {
    id: "step-4",
    title: "1-Click Sign-Off:",
    body: "Sends WhatsApp or Email approval and logs a £46,500 savings receipt.",
  },
];

export function InterceptorDemo() {
  const [status, setStatus] = useState<"idle" | "running" | "done">("idle");

  function run() {
    if (status !== "idle") return;
    setStatus("running");
    window.setTimeout(() => setStatus("done"), 800);
  }

  return (
    <section className="px-8 py-20 md:px-16 lg:px-24" id="interceptor">
      <div
        className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-slate-700/60 p-8 text-white shadow-2xl md:p-12"
        style={{ backgroundColor: "#0F8A7A" }}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />

        <div className="mx-auto mb-10 max-w-xl text-center">
          <h3 className="mt-3 text-2xl font-extrabold text-white md:text-3xl">
            Try to Waste £75,000
          </h3>
          <p className="mt-2 text-xs text-slate-200 md:text-sm">
            Click below to pretend you are a hospital ordering 500 brand-new surgical kits from a
            supplier. Watch ReflowCare catch the order and fill it using expiring kits sitting unused
            at a nearby sister hospital instead.
          </p>
        </div>

        <div className="mb-10 flex justify-center">
          <button
            type="button"
            onClick={run}
            disabled={status !== "idle"}
            className={cn(
              "group relative flex items-center gap-2 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-wider shadow-lg transition-all active:scale-95",
              status === "done"
                ? "bg-emerald-600 text-white"
                : status === "running"
                  ? "bg-slate-600 text-white"
                  : "bg-[#F3F7F8] text-[#9E2F36] hover:bg-slate-200",
            )}
          >
            {status === "idle" ? (
              <>
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#9E2F36]" />
                TEST ORDER: BUY 500 NEW SURGICAL KITS (£75,000)
              </>
            ) : null}
            {status === "running" ? "Analyzing 4 Sister Trust Depots…" : null}
            {status === "done" ? "Purchase Order Intercepted (£75,000 Rescued)" : null}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 text-left sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <div
              key={step.id}
              id={step.id}
              className={cn(
                "rounded-2xl border border-white/20 bg-white/10 p-3.5 transition-all",
                status === "done" && index === 2 && "bg-slate-700/60 ring-2 ring-amber-400",
              )}
            >
              <div className="font-mono text-[10px] font-bold text-white">
                NODE {String(index + 1).padStart(2, "0")}
              </div>
              <div className="mt-1 text-xs font-bold text-white">{step.title}</div>
              <div className="mt-1 text-[11px] text-white">{step.body}</div>
            </div>
          ))}
        </div>

        {status === "done" ? (
          <div className="mt-6 rounded-xl border border-emerald-500/40 bg-emerald-950/40 py-2.5 px-4 text-center font-mono text-xs text-emerald-300">
            ✓ Interception complete: £75,000 saved for Trust. 500 medical kits rerouted before
            clinical incinerator expiration.
          </div>
        ) : null}
      </div>
    </section>
  );
}
