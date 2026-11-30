import { METRIC_TITLES } from "@/components/brand/MetricExplainer";
import { cn } from "@/lib/utils";
import { STRAIN_LABEL, type Strain } from "@/lib/models";

const TONE: Record<Strain, string> = {
  critical: "border border-red-100 bg-red-50 text-[#D02125]",
  watch: "border border-amber-100 bg-amber-50 text-[#B45309]",
  clear: "border border-emerald-100 bg-emerald-50 text-[#157A4B]",
};

const DOT: Record<Strain, string> = {
  critical: "bg-[#D02125]",
  watch: "bg-[#B45309]",
  clear: "bg-[#0F8A7A]",
};

export function StatusChip({
  tone,
  label,
  title = METRIC_TITLES.status,
  className,
}: {
  tone: Strain;
  label?: string;
  title?: string;
  className?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide",
        TONE[tone],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT[tone])} aria-hidden />
      {label ?? STRAIN_LABEL[tone]}
    </span>
  );
}
