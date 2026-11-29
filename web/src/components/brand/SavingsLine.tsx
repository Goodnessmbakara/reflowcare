import { co2, gbp, kwh, liters } from "@/lib/format";

export type Savings = {
  money?: number | null;
  kwh?: number | null;
  liters?: number | null;
  co2?: number | null;
};

export function SavingsLine({ savings }: { savings: Savings }) {
  return (
    <p className="num text-sm text-saved">
      {gbp(savings.money)} · {kwh(savings.kwh)} · {liters(savings.liters)} · {co2(savings.co2)}
    </p>
  );
}
