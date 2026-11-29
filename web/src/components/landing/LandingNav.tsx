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

const LINKS = [
  { id: "how", href: "#how", label: "How it works" },
  { id: "simulator", href: "#simulator", label: "Simulator" },
  { id: "app", href: "/app", label: "Command center" },
] as const;

function jump(id: "how" | "simulator") {
  window.dispatchEvent(new CustomEvent("reflow:jump", { detail: id }));
}

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [story, setStory] = useState(0);
  const [simulatorOn, setSimulatorOn] = useState(false);

  useEffect(() => {
    const sync = (y: number) => setScrolled(y > 8);
    const onScroll = () => sync(window.scrollY);
    const onLenis = (event: Event) => sync((event as CustomEvent<number>).detail ?? window.scrollY);
    const onStory = (event: Event) => setStory((event as CustomEvent<number>).detail ?? 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("reflow:scroll", onLenis);
    window.addEventListener("reflow:story", onStory);
    const node = document.getElementById("simulator");
    const observer = node
      ? new IntersectionObserver(
          ([entry]) => setSimulatorOn(entry.isIntersecting && entry.intersectionRatio > 0.35),
          { threshold: [0.35, 0.6] },
        )
      : null;
    if (node && observer) observer.observe(node);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("reflow:scroll", onLenis);
      window.removeEventListener("reflow:story", onStory);
      observer?.disconnect();
    };
  }, []);

  const active = simulatorOn ? "simulator" : story > 0.16 ? "how" : "";

  function go(event: React.MouseEvent, id: "how" | "simulator") {
    event.preventDefault();
    setOpen(false);
    jump(id);
  }

  const { account, status, signOut } = useAuth();

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,box-shadow] duration-300 ease-out",
        scrolled
          ? "border-b border-hairline bg-paper/90 backdrop-blur-md"
          : "border-b border-transparent bg-canvas/55 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="ReflowCare home">
          <Logo priority className="h-10 w-auto" />
        </Link>
        <nav aria-label="Primary" className="ml-auto hidden items-center gap-8 lg:flex">
          {LINKS.map((item) =>
            item.id === "app" ? (
              <Link
                key={item.id}
                href={item.href}
                className="text-sm text-ink transition-colors duration-300 ease-out hover:text-reflow-teal"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.id}
                href={item.href}
                onClick={(event) => go(event, item.id)}
                aria-current={active === item.id ? "true" : undefined}
                className={cn(
                  "text-sm transition-colors duration-300 ease-out hover:text-reflow-teal",
                  active === item.id ? "font-semibold text-reflow-teal" : "text-ink",
                )}
              >
                {item.label}
              </a>
            ),
          )}
          <AccountSlot
            account={account}
            ready={status === "authenticated"}
            onSignOut={() => void signOut()}
          />
          <Button asChild size="landing" className="h-10 px-4 text-sm">
            <a href="#simulator" onClick={(event) => go(event, "simulator")}>
              {"See your country's savings"}
            </a>
          </Button>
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
            {LINKS.map((item) =>
              item.id === "app" ? (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex h-12 items-center text-sm text-ink"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(event) => go(event, item.id)}
                  className={cn(
                    "flex h-12 items-center text-sm",
                    active === item.id ? "font-semibold text-reflow-teal" : "text-ink",
                  )}
                >
                  {item.label}
                </a>
              ),
            )}
            <AccountSlot
              account={account}
              ready={status === "authenticated"}
              stacked
              onSignOut={() => {
                setOpen(false);
                void signOut();
              }}
            />
            <Button asChild size="landing" className="mt-4 h-10 w-full px-4 text-sm">
              <a href="#simulator" onClick={(event) => go(event, "simulator")}>
                {"See your country's savings"}
              </a>
            </Button>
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
      <Link
        href="/login"
        className={cn(
          "text-sm text-muted transition-colors duration-300 ease-out hover:text-ink",
          stacked && "flex h-12 items-center",
        )}
      >
        Sign in
      </Link>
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
