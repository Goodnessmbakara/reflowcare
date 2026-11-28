import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

/** Quiet data-layer / provenance note — replaces badge wallpaper. */
export function Footnote({ children, className = "" }: Props) {
  return (
    <p className={`text-[13px] leading-relaxed text-slate-500 ${className}`}>{children}</p>
  );
}

export function DataLegend({ className = "" }: { className?: string }) {
  return (
    <Footnote className={className}>
      <span className="font-medium text-slate-600">Data layers.</span> L1 figures are synthetic
      Track 1 (2018–2024). L2 unit costs and 2025–2026 context are cited public sources.
    </Footnote>
  );
}
