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
    <div className="flex min-h-screen flex-col bg-mist">
      <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-reflow-teal-deep/95 text-white backdrop-blur-md">
        <div className="flex w-full flex-col gap-2.5 px-6 py-3 lg:flex-row lg:items-center lg:gap-4 lg:px-10">
          <div className="flex items-center justify-between gap-2 lg:contents">
            <Link href="/" className="shrink-0 lg:order-1">
              <Image
                src="/brand/reflowcare-logo-full-dark.svg"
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
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-xs font-medium text-slate-100 transition-colors hover:bg-white/15"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-eco-teal" />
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
                  className={`inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-[15px] font-medium transition-colors ${
                    active
                      ? "bg-white/15 font-semibold text-white"
                      : "text-slate-200 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="w-full flex-1 px-6 py-6 lg:px-10 lg:py-8">{children}</main>
      <DataFooter />
      <AssumptionsDrawer />
      <RoleDeniedModal />
    </div>
  );
}
