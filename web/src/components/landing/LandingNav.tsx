"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "/app", label: "Command center" },
  { href: "/login", label: "Sign in" },
];

export function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-6 px-6">
        <Link href="/" className="shrink-0" aria-label="ReflowCare home">
          <Logo priority />
        </Link>
        <nav aria-label="Primary" className="ml-auto hidden items-center gap-6 md:flex">
          {LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm text-ink">
              {item.label}
            </Link>
          ))}
          <Button asChild size="landing">
            <a href="#simulator">{"See your country's savings"}</a>
          </Button>
        </nav>
        <button
          type="button"
          className="ml-auto inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink md:hidden"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
        </button>
      </div>
      {open ? (
        <nav aria-label="Mobile" className="border-t border-hairline bg-paper px-6 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex h-12 items-center text-sm text-ink"
              >
                {item.label}
              </Link>
            ))}
            <Button asChild size="landing" className="mt-2">
              <a href="#simulator" onClick={() => setOpen(false)}>
                {"See your country's savings"}
              </a>
            </Button>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
