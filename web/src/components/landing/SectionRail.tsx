"use client";

import { useEffect, useState } from "react";
import { Activity, Home, Layers, Quote, Users, Workflow } from "lucide-react";

const SECTIONS = [
  { id: "hero", label: "Rescue", Icon: Home },
  { id: "pillars", label: "Pillars", Icon: Layers },
  { id: "impact", label: "Impact", Icon: Activity },
  { id: "roles", label: "Roles", Icon: Users },
  { id: "autopilot", label: "Autopilot", Icon: Workflow },
  { id: "story", label: "Evidence", Icon: Quote },
] as const;

/**
 * Floating right-edge vertical section navigation rail for desktop landing viewports.
 */
export function SectionRail() {
  const [activeId, setActiveId] = useState<string>("hero");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px" },
    );

    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label="Page sections"
      className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {SECTIONS.map(({ id, label, Icon }) => {
        const active = activeId === id;
        return (
          <a
            key={id}
            href={`#${id}`}
            aria-label={label}
            className={`group flex items-center gap-2 rounded-md px-2 py-1 transition-colors ${
              active
                ? "bg-white/90 text-reflow-teal shadow-xs"
                : "text-slate-400 hover:text-reflow-teal"
            }`}
          >
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold transition-opacity ${
                active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
            >
              {active && <span className="h-1.5 w-1.5 rounded-full bg-health-red" />}
              {label}
            </span>
            <Icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.2 : 1.75} />
          </a>
        );
      })}
    </nav>
  );
}
