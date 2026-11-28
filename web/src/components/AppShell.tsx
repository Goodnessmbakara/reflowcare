"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { RoleSwitcher } from "./RoleSwitcher";
import { DataFooter } from "./DataFooter";
import { AssumptionsDrawer } from "./AssumptionsDrawer";
import { EnrichmentStatus } from "./EnrichmentStatus";
import { RoleDeniedModal } from "./RoleDeniedModal";
import { FacilityBadge } from "./FacilityBadge";
import { useAssumptions } from "@/lib/assumptions-context";

const NAV = [
  { href: "/app/tracker", label: "Tracker" },
  { href: "/app/overview", label: "Overview" },
  { href: "/app/simulate", label: "Simulate" },
  { href: "/app/supply", label: "Supply" },
  { href: "/app/eco", label: "Eco" },
  { href: "/app/autopilot", label: "Autopilot" },
  { href: "/app/audit", label: "Audit" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { setOpen } = useAssumptions();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2.5 sm:px-4 sm:py-3 lg:flex-row lg:items-center lg:gap-3">
          <div className="flex items-center justify-between gap-2 lg:contents">
            <Link href="/" className="shrink-0 lg:order-1">
              <Image
                src="/brand/reflowcare-logo-full.svg"
                alt="ReflowCare"
                width={140}
                height={36}
                unoptimized
                priority
                className="h-7 w-auto sm:h-9"
              />
            </Link>
            <div className="flex items-center gap-1.5 sm:gap-2 lg:order-3">
              <FacilityBadge />
              <EnrichmentStatus />
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open CFO and eco assumptions"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-full border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Assumptions</span>
              </button>
              <RoleSwitcher />
            </div>
          </div>
          <nav className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto lg:order-2 lg:flex-1">
            {NAV.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                    active
                      ? "bg-mist text-reflow-teal"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 sm:px-4 sm:py-6">{children}</main>
      <DataFooter />
      <AssumptionsDrawer />
      <RoleDeniedModal />
    </div>
  );
}
