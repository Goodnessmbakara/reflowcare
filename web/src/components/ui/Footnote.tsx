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
      <span className="font-medium text-slate-600">Where the numbers come from.</span> Hospital
      performance figures cover 2018–2024. Money and environmental rates come from published public
      sources and are listed separately.
    </Footnote>
  );
}
