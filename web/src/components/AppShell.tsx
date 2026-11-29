"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { DataFooter } from "@/components/DataFooter";
import { AssumptionsDrawer } from "@/components/AssumptionsDrawer";
import { RoleDeniedModal } from "@/components/RoleDeniedModal";
import { SessionMenu } from "@/components/SessionMenu";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app", label: "Today" },
  { href: "/app/radar", label: "Radar" },
  { href: "/app/moves", label: "Moves" },
  { href: "/app/rescue", label: "Rescue" },
  { href: "/app/receipts", label: "Receipts" },
  { href: "/app/activity", label: "Activity" },
];

function isActive(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app";
  if (href === "/app/receipts") return pathname.startsWith("/app/receipt");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-hairline bg-paper">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-4 px-6">
          <Link href="/" className="shrink-0" aria-label="ReflowCare home">
            <Logo className="h-6 w-auto" />
          </Link>
          <nav aria-label="Command center" className="ml-4 hidden items-center gap-2 lg:flex">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg px-2 py-2 text-sm",
                    active ? "bg-teal-wash font-semibold text-reflow-teal" : "text-ink",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <SessionMenu />
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink lg:hidden"
              aria-label="Menu"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
            </button>
          </div>
        </div>
        {open ? (
          <nav aria-label="Mobile command center" className="border-t border-hairline bg-paper px-6 py-2 lg:hidden">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex h-12 items-center rounded-lg px-2 text-sm",
                    active ? "bg-teal-wash font-semibold text-reflow-teal" : "text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </header>
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6">{children}</main>
      <DataFooter />
      <AssumptionsDrawer />
      <RoleDeniedModal />
    </div>
  );
}
