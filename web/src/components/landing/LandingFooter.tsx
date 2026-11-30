import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export function LandingFooter() {
  return (
    <footer
      className="mt-auto px-8 pb-12 pt-16 text-xs font-semibold text-white md:px-16"
      style={{ backgroundColor: "rgb(15, 138, 122)" }}
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 gap-10 border-b border-white/20 pb-12 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link href="/" className="inline-block" aria-label="ReflowCare Home">
              <Logo variant="full-dark" className="h-8 w-auto" />
            </Link>
            <p className="max-w-sm text-xs font-bold leading-relaxed text-white">
              Smart capacity balancing, expiring medicine rescue, and verified UN SDG 12 utility
              reporting for multi-hospital networks.
            </p>
            <div className="text-[11px] font-bold text-white">
              Secure hospital handoffs · Role-based approvals · Shareable savings receipts
            </div>
          </div>

          <div className="space-y-2.5 md:col-span-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-white">
              Mesh System
            </div>
            <ul className="space-y-1.5 text-xs font-bold text-white">
              <li>
                <a className="text-white transition-colors hover:underline" href="#philosophy">
                  Capacity Router
                </a>
              </li>
              <li>
                <a className="text-white transition-colors hover:underline" href="#impact">
                  Medicine Radar
                </a>
              </li>
              <li>
                <a className="text-white transition-colors hover:underline" href="#interceptor">
                  Duplicate Interceptor
                </a>
              </li>
              <li>
                <a className="text-white transition-colors hover:underline" href="#impact">
                  SDG 12 Ledger
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 md:col-span-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-white">
              Clinical Governance
            </div>
            <ul className="space-y-1.5 text-xs font-bold text-white">
              <li>
                <Link className="text-white transition-colors hover:underline" href="/app">
                  FHIR / HL7 Ingestion
                </Link>
              </li>
              <li>
                <Link className="text-white transition-colors hover:underline" href="/app/audit">
                  Safety Case (DCB0129)
                </Link>
              </li>
              <li>
                <Link className="text-white transition-colors hover:underline" href="/app/audit">
                  Information Governance
                </Link>
              </li>
              <li>
                <Link className="text-white transition-colors hover:underline" href="/login">
                  Caldicott Compliance
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="space-y-3 pt-8 text-[11px] font-bold leading-relaxed text-white">
          <div>
            Hospital performance and workforce figures (2018–2024) cover 32 countries and 212
            regional networks from the 10Alytics 2026 health dataset.
          </div>
          <div>
            Waiting-list pressure, bed-day costs, medicine waste, and utility rates come from
            published public sources (NHS England, The King&apos;s Fund, NPA, OECD, WHO).
          </div>
          <div className="flex items-center justify-between pt-2 font-sans text-[10px] font-bold text-white">
            <span>© 2026 ReflowCare Systems Ltd. All rights reserved.</span>
            <span>UN SDG 12 Responsible Consumption Champion</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
