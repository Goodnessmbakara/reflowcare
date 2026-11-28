import Image from "next/image";
import Link from "next/link";

/**
 * Minimal dark landing footer pairing RxAll-inspired column layout with mandatory L1/L2 disclosure.
 * Top edge uses a layered white/teal wave so the page bleeds into the footer organically.
 */
export function LandingFooter() {
  return (
    <footer className="relative text-slate-300">
      {/*
        Wave seam: from the left, white rises then dips into teal, then the blues
        interleave so the footer feels mixed rather than a hard flat cut.
      */}
      <div className="relative isolate -mb-px bg-white" aria-hidden="true">
        <svg
          className="block h-[4.75rem] w-full sm:h-28 md:h-32"
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Soft mid-teal — offset slightly so white and blue interleave */}
          <path
            fill="#0a4a5c"
            fillOpacity="0.5"
            d="M0 118C90 158 170 162 255 112C340 62 390 18 485 48C580 78 625 148 730 138C835 128 875 48 980 52C1085 56 1135 128 1240 122C1345 116 1390 78 1440 88V180H0Z"
          />
          {/* Deep teal — white starts high then dips from the left before teal crests */}
          <path
            fill="#063242"
            d="M0 128C100 168 175 168 265 118C355 68 400 22 500 50C600 78 645 152 755 142C865 132 905 52 1015 56C1125 60 1175 132 1280 126C1385 120 1415 90 1440 96V180H0Z"
          />
        </svg>
      </div>

      <div className="bg-reflow-teal-deep">
        <div className="mx-auto max-w-6xl px-4 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-14">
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
                Hospital capacity planning, medical supply redistribution, and verified SDG 12
                reporting for health systems.
              </p>
              <p className="mt-4 text-[11px] font-medium text-slate-400">
                ReflowCare © 2026 · Track 1 Health (UN SDG 12)
              </p>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-bold uppercase tracking-wider text-white">Landing</p>
              <ul className="mt-3 space-y-2 text-xs text-slate-300">
                <li>
                  <a href="#hero" className="inline-block py-0.5 hover:text-white">
                    15-Second Rescue
                  </a>
                </li>
                <li>
                  <a href="#story" className="inline-block py-0.5 hover:text-white">
                    Story
                  </a>
                </li>
                <li>
                  <a href="#pillars" className="inline-block py-0.5 hover:text-white">
                    Three Pillars
                  </a>
                </li>
                <li>
                  <a href="#impact" className="inline-block py-0.5 hover:text-white">
                    Impact Curve
                  </a>
                </li>
                <li>
                  <a href="#roles" className="inline-block py-0.5 hover:text-white">
                    Role Lenses
                  </a>
                </li>
                <li>
                  <a href="#autopilot" className="inline-block py-0.5 hover:text-white">
                    4 n8n Workflows
                  </a>
                </li>
                <li>
                  <a href="#evidence" className="inline-block py-0.5 hover:text-white">
                    Evidence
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
                  <Link href="/login" className="inline-block py-0.5 hover:text-white">
                    Facility Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/app/tracker" className="inline-block py-0.5 hover:text-white">
                    Facility Tracker
                  </Link>
                </li>
                <li>
                  <Link href="/app/overview" className="inline-block py-0.5 hover:text-white">
                    Global Overview
                  </Link>
                </li>
                <li>
                  <Link href="/app/simulate" className="inline-block py-0.5 hover:text-white">
                    Capacity Simulator
                  </Link>
                </li>
                <li>
                  <Link href="/app/supply" className="inline-block py-0.5 hover:text-white">
                    Supply Exchange
                  </Link>
                </li>
                <li>
                  <Link href="/app/eco" className="inline-block py-0.5 hover:text-white">
                    Eco Ledger
                  </Link>
                </li>
                <li>
                  <Link href="/app/autopilot" className="inline-block py-0.5 hover:text-white">
                    Autopilot
                  </Link>
                </li>
                <li>
                  <Link href="/app/audit" className="inline-block py-0.5 hover:text-white">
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
              <code className="break-words text-[11px] text-slate-200">
                datasets/enrichment/DATA_SOURCES.md
              </code>
              .
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
