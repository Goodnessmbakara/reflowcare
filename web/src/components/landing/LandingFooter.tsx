import Image from "next/image";
import Link from "next/link";

/**
 * Minimal dark landing footer pairing RxAll-inspired column layout with mandatory L1/L2 disclosure.
 */
export function LandingFooter() {
  return (
    <footer className="bg-reflow-teal-deep text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-block">
              <Image
                src="/brand/reflowcare-logo-full-dark.svg"
                alt="ReflowCare"
                width={160}
                height={42}
                unoptimized
                className="h-9 w-auto"
              />
            </Link>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-300/90">
              ReflowCare rebalances hospital capacity, medical supplies, and waste — calmly,
              clearly, with receipts.
            </p>
            <p className="mt-4 text-[11px] font-medium text-slate-400">
              ReflowCare © 2026 · Track 1 Health (UN SDG 12)
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white">Landing</p>
            <ul className="mt-3 space-y-2 text-xs text-slate-300">
              <li>
                <a href="#hero" className="hover:text-white">
                  15-Second Rescue
                </a>
              </li>
              <li>
                <a href="#pillars" className="hover:text-white">
                  Three Pillars
                </a>
              </li>
              <li>
                <a href="#impact" className="hover:text-white">
                  Impact Curve
                </a>
              </li>
              <li>
                <a href="#roles" className="hover:text-white">
                  Role Lenses
                </a>
              </li>
              <li>
                <a href="#autopilot" className="hover:text-white">
                  4 n8n Workflows
                </a>
              </li>
              <li>
                <a href="#story" className="hover:text-white">
                  Data Integrity
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-bold uppercase tracking-wider text-white">
              Command Center
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-300">
              <li>
                <Link href="/app/overview" className="hover:text-white">
                  Global Overview
                </Link>
              </li>
              <li>
                <Link href="/app/simulate" className="hover:text-white">
                  Capacity Simulator
                </Link>
              </li>
              <li>
                <Link href="/app/supply" className="hover:text-white">
                  Supply Exchange
                </Link>
              </li>
              <li>
                <Link href="/app/eco" className="hover:text-white">
                  Eco Ledger
                </Link>
              </li>
              <li>
                <Link href="/app/autopilot" className="hover:text-white">
                  Autopilot
                </Link>
              </li>
              <li>
                <Link href="/app/audit" className="hover:text-white">
                  IAM Audit Log
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 text-xs leading-relaxed text-slate-300/85">
          <p>
            <span className="font-semibold text-white">L1:</span> Core regional performance and
            workforce figures come from the official 10Alytics 2026 <em>synthetic</em> Track 1
            dataset (2018–2024).
          </p>
          <p className="mt-1">
            <span className="font-semibold text-white">L2:</span> Unit costs, 2025–2026 backlog
            context, and eco factors come from cited public sources (NHS England RTT, The King’s
            Fund, NPA, OECD, WHO GHO). See{" "}
            <code className="text-[11px] text-slate-200">
              datasets/enrichment/DATA_SOURCES.md
            </code>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
