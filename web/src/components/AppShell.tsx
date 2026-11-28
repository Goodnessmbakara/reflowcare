"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { RoleSwitcher } from "./RoleSwitcher";
import { DataFooter } from "./DataFooter";
import { AssumptionsDrawer } from "./AssumptionsDrawer";
import { RoleDeniedModal } from "./RoleDeniedModal";
import { useAssumptions } from "@/lib/assumptions-context";

const NAV = [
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
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href="/" className="shrink-0">
            <Image
              src="/brand/reflowcare-logo-full.svg"
              alt="ReflowCare"
              width={140}
              height={36}
              className="h-8 w-auto"
              unoptimized
            />
          </Link>
          <nav className="flex flex-1 flex-wrap gap-1">
            {NAV.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold ${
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
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Assumptions
          </button>
          <RoleSwitcher />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <DataFooter />
      <AssumptionsDrawer />
      <RoleDeniedModal />
    </div>
  );
}
