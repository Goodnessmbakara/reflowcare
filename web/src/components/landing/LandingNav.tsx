"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";
import { ROLE_SHORT_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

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
        "fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,box-shadow] duration-300 ease-out",
        "max-lg:border-b max-lg:border-hairline max-lg:bg-paper",
        scrolled
          ? "lg:border-b lg:border-hairline lg:bg-paper/90 lg:backdrop-blur-md"
          : "lg:border-b lg:border-transparent lg:bg-canvas/80 lg:backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="ReflowCare home">
          <Logo priority className="h-10 w-auto" />
        </Link>
        <nav aria-label="Primary" className="ml-auto hidden items-center gap-8 lg:flex">
          <Link
            href="/app"
            className="text-sm text-ink transition-colors duration-300 ease-out hover:text-reflow-teal"
          >
            Command center
          </Link>
          <AccountSlot
            account={account}
            ready={status === "authenticated"}
            onSignOut={() => void signOut()}
          />
        </nav>
        <button
          type="button"
          className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink lg:hidden"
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <nav aria-label="Mobile" className="mt-8 flex flex-1 flex-col gap-2">
            <Link
              href="/app"
              onClick={() => setOpen(false)}
              className="flex h-12 items-center text-sm text-ink"
            >
              Command center
            </Link>
            <AccountSlot
              account={account}
              ready={status === "authenticated"}
              stacked
              onSignOut={() => {
                setOpen(false);
                void signOut();
              }}
            />
            <p className="mt-auto pt-8 text-xs text-muted">
              10Alytics Global Hackathon 2026 · UN SDG 12
            </p>
          </nav>
        </DialogContent>
      </Dialog>
    </header>
  );
}

function AccountSlot({
  account,
  ready,
  stacked = false,
  onSignOut,
}: {
  account: { name: string; email: string; role: keyof typeof ROLE_SHORT_LABELS } | null;
  ready: boolean;
  stacked?: boolean;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (!ready || !account) {
    return (
      <Button asChild size="landing" className={cn("h-10 px-4 text-sm", stacked && "mt-4 w-full")}>
        <Link href="/login">Sign in</Link>
      </Button>
    );
  }
  if (stacked) {
    return (
      <div className="border-t border-hairline pt-4">
        <p className="text-sm font-semibold text-ink">{account.name}</p>
        <p className="mt-2 text-xs text-muted">
          {account.email} · {ROLE_SHORT_LABELS[account.role]}
        </p>
        <button type="button" onClick={onSignOut} className="mt-4 text-sm text-muted">
          Sign out
        </button>
      </div>
    );
  }
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className="text-sm font-semibold text-ink"
      >
        {account.name}
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-10 z-50 w-72 rounded-lg border border-hairline bg-paper p-4">
          <p className="text-sm font-semibold text-ink">{account.name}</p>
          <p className="mt-2 break-all text-xs text-muted">{account.email}</p>
          <p className="mt-1 text-xs text-muted">{ROLE_SHORT_LABELS[account.role]}</p>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
            className="mt-4 text-sm text-muted"
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
