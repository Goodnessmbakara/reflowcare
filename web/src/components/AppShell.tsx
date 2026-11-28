"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { DataFooter } from "./DataFooter";
import { AssumptionsDrawer } from "./AssumptionsDrawer";
import { RoleDeniedModal } from "./RoleDeniedModal";
import { SessionMenu } from "./SessionMenu";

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
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-7xl items-center gap-4 px-4 sm:h-14 sm:px-6">
          <Link href="/" className="shrink-0">
            <Image
              src="/brand/reflowcare-logo-full.svg"
              alt="ReflowCare"
              width={140}
              height={36}
              unoptimized
              priority
              className="h-7 w-auto"
            />
          </Link>

          <nav
            aria-label="Command center"
            className="no-scrollbar hidden flex-1 items-center justify-center gap-6 lg:flex"
          >
            {NAV.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative py-1 text-[13px] transition-colors ${
                    active
                      ? "font-semibold text-reflow-teal-deep"
                      : "font-medium text-slate-500 hover:text-reflow-teal-deep"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[15px] h-px bg-reflow-teal" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <SessionMenu />
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-reflow-teal-deep hover:bg-mist lg:hidden"
              aria-label="Toggle navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile command center"
            className="border-t border-[var(--hairline)] bg-white px-4 py-3 lg:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col">
              {NAV.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`border-b border-[var(--hairline)] py-3 text-[15px] last:border-b-0 ${
                      active
                        ? "font-semibold text-reflow-teal-deep"
                        : "font-medium text-slate-600"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
      <DataFooter />
      <AssumptionsDrawer />
      <RoleDeniedModal />
    </div>
  );
}
