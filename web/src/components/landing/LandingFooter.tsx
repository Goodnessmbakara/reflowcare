import Image from "next/image";
import Link from "next/link";

export function LandingFooter() {
  return (
    <footer className="border-t border-[var(--hairline)] bg-reflow-teal-deep text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-14 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="inline-block">
              <Image
                src="/brand/reflowcare-logo-full-dark.svg"
                alt="ReflowCare"
                width={160}
                height={42}
                unoptimized
                className="h-8 w-auto"
              />
            </Link>
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-slate-400">
              Hospital capacity, medical supply redistribution, and verified SDG 12 reporting —
              calmly, clearly, with receipts.
            </p>
            <p className="mt-6 text-[12px] text-slate-500">
              ReflowCare © 2026 · Track 1 Health (UN SDG 12)
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-[13px] font-semibold text-white">Explore</p>
            <ul className="mt-4 space-y-2.5 text-[13px]">
              <li>
                <a href="#hero" className="hover:text-white">
                  Rescue
                </a>
              </li>
              <li>
                <a href="#story" className="hover:text-white">
                  Story
                </a>
              </li>
              <li>
                <a href="#pillars" className="hover:text-white">
                  Pillars
                </a>
              </li>
              <li>
                <a href="#impact" className="hover:text-white">
                  Impact
                </a>
              </li>
              <li>
                <a href="#evidence" className="hover:text-white">
                  Evidence
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-[13px] font-semibold text-white">Command Center</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
              <li>
                <Link href="/login" className="hover:text-white">
                  Facility Sign In
                </Link>
              </li>
              <li>
                <Link href="/app/overview" className="hover:text-white">
                  Overview
                </Link>
              </li>
              <li>
                <Link href="/app/simulate" className="hover:text-white">
                  Simulate
                </Link>
              </li>
              <li>
                <Link href="/app/supply" className="hover:text-white">
                  Supply
                </Link>
              </li>
              <li>
                <Link href="/app/eco" className="hover:text-white">
                  Eco
                </Link>
              </li>
              <li>
                <Link href="/app/autopilot" className="hover:text-white">
                  Autopilot
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-[12px] leading-relaxed text-slate-500">
          <p>
            <span className="text-slate-300">L1</span> — synthetic Track 1 (2018–2024).{" "}
            <span className="text-slate-300">L2</span> — cited public sources (NHS England RTT,
            King’s Fund, NPA, OECD, WHO GHO).
          </p>
        </div>
      </div>
    </footer>
  );
}
