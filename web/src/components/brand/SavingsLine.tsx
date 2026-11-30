import { co2, gbp, kwh, liters } from "@/lib/format";
import { cn } from "@/lib/utils";

export type SavingsHighlight = {
  key: string;
  label: string;
  title?: string;
  emphasis?: boolean;
};

export type Savings = {
  money?: number | null;
  kwh?: number | null;
  liters?: number | null;
  co2?: number | null;
  /** Extra chips (burnout score, ER risk) — shown instead of empty zero rows. */
  highlights?: SavingsHighlight[];
};

function positive(n?: number | null) {
  return typeof n === "number" && Number.isFinite(n) && n > 0;
}

export function SavingsLine({
  savings,
  className,
}: {
  savings: Savings;
  className?: string;
}) {
  const chips: { key: string; label: string; title: string; emphasis?: boolean }[] = [];

  for (const highlight of savings.highlights || []) {
    chips.push({
      key: highlight.key,
      label: highlight.label,
      title: highlight.title || highlight.label,
      emphasis: highlight.emphasis,
    });
  }

  if (positive(savings.money)) {
    chips.push({
      key: "money",
      label: `${gbp(savings.money)} saved`,
      title: "Money kept by stopping waste or freeing capacity",
      emphasis: true,
    });
  }
  if (positive(savings.kwh)) {
    chips.push({
      key: "kwh",
      label: `${kwh(savings.kwh)} electricity`,
      title: "Power not wasted on unused bed-days and incineration",
    });
  }
  if (positive(savings.liters)) {
    chips.push({
      key: "water",
      label: `${liters(savings.liters)} water`,
      title: "Water not used for wasted hospital activity",
    });
  }
  if (positive(savings.co2)) {
    chips.push({
      key: "co2",
      label: `${co2(savings.co2)} carbon avoided`,
      title: "Greenhouse gas avoided from incineration and unused kits",
    });
  }

  if (chips.length === 0) {
    return (
      <p className={cn("text-sm text-muted", className)}>
        Savings appear after this action lands.
      </p>
    );
  }

  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Impact">
      {chips.map((chip) => (
        <li key={chip.key}>
          <span
            title={chip.title}
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
              chip.emphasis
                ? "bg-[#E7F4F2] text-[#0F8A7A]"
                : "bg-slate-100 text-slate-700",
            )}
          >
            {chip.label}
          </span>
        </li>
      ))}
    </ul>
  );
}
