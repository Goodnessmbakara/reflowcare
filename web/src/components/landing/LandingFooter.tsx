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
            <div className="font-mono text-[11px] font-bold text-white">
              Built with HMAC-Signed n8n Webhooks · Role-Based Access Control · FHIR R5 Transfer
              Preview · Reproducible ML Audit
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

        <div className="space-y-3 pt-8 font-mono text-[11px] font-bold leading-relaxed text-white">
          <div>
            Multi-country and regional hospital performance and workforce figures (2018-2024) come
            from the official 10Alytics 2026 synthetic Track 1 dataset (32 countries, 212 systems,
            5,936 rows).
          </div>
          <div>
            Current waiting-list pressure, acute bed-day unit costs (£562/bed-day), medicine wastage
            (&gt;£480M/yr), and utility factors come from cited public sources (NHS England RTT, The
            King&apos;s Fund, NPA, OECD, WHO GHO).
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
