"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import { ROLE_SHORT_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "#hero", label: "Home", active: true },
  { href: "#philosophy", label: "How it works" },
  { href: "#philosophy", label: "Bed capacity" },
  { href: "#impact", label: "Supply Rescue" },
  { href: "#interceptor", label: "Live Alerts" },
];

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { account, status, signOut } = useAuth();

  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 8);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b border-slate-100 bg-white/95 px-4 py-4 backdrop-blur-md transition-shadow sm:px-8 sm:py-5",
        scrolled && "shadow-sm",
      )}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
        <Link href="/" className="shrink-0" aria-label="ReflowCare Home">
          <Logo priority className="h-10 w-auto" />
        </Link>

        <nav
          aria-label="Main Navigation"
          className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-[#F1F5F9]/80 px-2 py-1.5 text-xs font-medium text-slate-600 shadow-sm md:flex"
        >
          {NAV.map((item) =>
            item.active ? (
              <a
                key={item.label}
                href={item.href}
                className="flex items-center gap-1.5 rounded-full bg-blue-50 px-4 py-1.5 font-semibold text-[#0F8A7A] shadow-xs transition-all"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#0F8A7A]" />
                {item.label}
              </a>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="flex items-center gap-1 rounded-full px-3.5 py-1.5 font-medium text-[#0F8A7A] transition-colors hover:text-slate-900"
              >
                <span className="text-[#0F8A7A]">•</span> {item.label}
              </a>
            ),
          )}
        </nav>

        <div className="hidden shrink-0 items-center gap-4 md:flex">
          <AccountActions
            account={account}
            ready={status === "authenticated"}
            onSignOut={() => void signOut()}
          />
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-800 md:hidden"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu size={20} strokeWidth={1.75} />
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent sheet aria-describedby={undefined}>
          <div className="flex items-center justify-between">
            <Logo className="h-8 w-auto" />
            <DialogTitle className="sr-only">Menu</DialogTitle>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-800"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <nav aria-label="Mobile" className="mt-8 flex flex-1 flex-col gap-2">
            {NAV.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex h-12 items-center text-sm text-slate-800"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <AccountActions
                account={account}
                ready={status === "authenticated"}
                stacked
                onSignOut={() => {
                  setOpen(false);
                  void signOut();
                }}
                onNavigate={() => setOpen(false)}
              />
            </div>
          </nav>
        </DialogContent>
      </Dialog>
    </header>
  );
}

function AccountActions({
  account,
  ready,
  stacked = false,
  onSignOut,
  onNavigate,
}: {
  account: { name: string; email: string; role: keyof typeof ROLE_SHORT_LABELS } | null;
  ready: boolean;
  stacked?: boolean;
  onSignOut: () => void;
  onNavigate?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  if (!ready || !account) {
    return (
      <div className={cn("flex items-center gap-4", stacked && "flex-col items-stretch gap-3")}>
        <Link
          href="/login"
          onClick={onNavigate}
          className={cn(
            "text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900",
            stacked && "text-sm",
          )}
        >
          Hospital Sign In
        </Link>
        <Link
          href="/app"
          onClick={onNavigate}
          className={cn(
            "rounded-full bg-slate-950 px-5 py-2.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-[#004058] active:scale-95",
            stacked && "text-center",
          )}
        >
          Open Command Center
        </Link>
      </div>
    );
  }

  if (stacked) {
    return (
      <div>
        <p className="text-sm font-semibold text-slate-900">{account.name}</p>
        <p className="mt-2 text-xs text-slate-500">
          {account.email} · {ROLE_SHORT_LABELS[account.role]}
        </p>
        <Link
          href="/app"
          onClick={onNavigate}
          className="mt-4 block rounded-full bg-slate-950 px-5 py-2.5 text-center text-xs font-medium text-white"
        >
          Open Command Center
        </Link>
        <button type="button" onClick={onSignOut} className="mt-4 text-sm text-slate-500">
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((value) => !value)}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          {account.name}
        </button>
        {menuOpen ? (
          <div
            role="menu"
            className="absolute right-0 top-8 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg"
          >
            <p className="text-sm font-semibold text-slate-900">{account.name}</p>
            <p className="mt-2 break-all text-xs text-slate-500">{account.email}</p>
            <p className="mt-1 text-xs text-slate-500">{ROLE_SHORT_LABELS[account.role]}</p>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onSignOut();
              }}
              className="mt-4 text-sm text-slate-500"
            >
              Sign out
            </button>
          </div>
        ) : null}
      </div>
      <Link
        href="/app"
        className="rounded-full bg-slate-950 px-5 py-2.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-[#004058] active:scale-95"
      >
        Open Command Center
      </Link>
    </div>
  );
}
