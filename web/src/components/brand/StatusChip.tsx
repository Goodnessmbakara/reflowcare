import { cn } from "@/lib/utils";
import { STRAIN_LABEL, type Strain } from "@/lib/models";

const TONE: Record<Strain, string> = {
  critical: "bg-red-wash text-health-red",
  watch: "bg-amber-wash text-watch",
  clear: "bg-green-wash text-clear",
};

export function StatusChip({
  tone,
  label,
  className,
}: {
  tone: Strain;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg px-2 py-1 text-xs font-semibold",
        TONE[tone],
        className,
      )}
    >
      {label ?? STRAIN_LABEL[tone]}
    </span>
  );
}
