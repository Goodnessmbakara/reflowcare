import type { ReactNode } from "react";

type Props = {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "default" | "eco" | "risk";
  size?: "sm" | "md" | "lg";
  className?: string;
};

const valueSize = {
  sm: "text-xl",
  md: "text-3xl sm:text-4xl",
  lg: "text-5xl sm:text-6xl",
};

const toneCls = {
  default: "text-reflow-teal-deep",
  eco: "text-eco-teal",
  risk: "text-health-red",
};

export function Metric({
  label,
  value,
  hint,
  tone = "default",
  size = "md",
  className = "",
}: Props) {
  return (
    <div className={className}>
      <p className="section-label">{label}</p>
      <p className={`metric-num mt-1 ${valueSize[size]} ${toneCls[tone]}`}>{value}</p>
      {hint && <p className="mt-1.5 text-sm text-slate-500">{hint}</p>}
    </div>
  );
}
