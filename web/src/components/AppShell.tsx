"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { DataFooter } from "@/components/DataFooter";
import { AssumptionsDrawer } from "@/components/AssumptionsDrawer";
import { SessionMenu } from "@/components/SessionMenu";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app", label: "Today" },
  { href: "/app/radar", label: "Radar" },
  { href: "/app/moves", label: "Moves" },
  { href: "/app/rescue", label: "Rescue" },
  { href: "/app/receipts", label: "Receipts" },
  { href: "/app/activity", label: "Automations" },
];

function isActive(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app";
  if (href === "/app/receipts") return pathname.startsWith("/app/receipt");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 8);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-800">
      <header
        className={cn(
          "sticky top-0 z-40 w-full bg-white/95 px-4 py-4 backdrop-blur-md transition-shadow sm:px-6 sm:py-5 xl:px-8",
          scrolled && "shadow-sm",
        )}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
          <Link href="/" className="shrink-0" aria-label="ReflowCare home">
            <Logo className="h-10 w-auto" />
          </Link>
          <nav
            aria-label="Command center"
            className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-[#F1F5F9]/80 px-2 py-1.5 text-xs font-medium text-slate-600 shadow-sm lg:flex"
          >
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 transition-colors",
                    active
                      ? "bg-white font-semibold text-[#0F8A7A] shadow-xs"
                      : "text-slate-600 hover:text-slate-900",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {active ? (
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#0F8A7A]" />
                  ) : null}
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <SessionMenu />
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-800 lg:hidden"
              aria-label="Menu"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
            </button>
          </div>
        </div>
        {open ? (
          <nav
            aria-label="Mobile command center"
            className="mt-3 border-t border-slate-100 pt-3 lg:hidden"
          >
            <div className="flex flex-wrap gap-2">
              {NAV.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-medium",
                      active
                        ? "bg-[#E7F4F2] font-semibold text-[#0F8A7A]"
                        : "bg-slate-50 text-slate-700",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
      </header>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 sm:py-9 xl:px-8 xl:py-10">
        {children}
      </main>
      <DataFooter />
      <AssumptionsDrawer />
    </div>
  );
}
