const gbpFmt = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

const numFmt = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });
const oneFmt = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

export function gbp(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  return gbpFmt.format(n);
}

export function kwh(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  return `${numFmt.format(n)} kWh`;
}

export function liters(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  return `${numFmt.format(n)} L`;
}

export function co2(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  const fmt = Math.abs(n) >= 100 ? numFmt : oneFmt;
  return `${fmt.format(n)} t CO₂`;
}

export function weeks(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  return `${oneFmt.format(n)} weeks`;
}

export function when(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** L2 default: 42 kg CO₂e per bed-day + 2.8 kg per kg diverted from incineration. */
export function co2FromEco(kwhValue: number, wasteKg: number, kwhPerBedDay = 40) {
  const bedDays = kwhPerBedDay > 0 ? kwhValue / kwhPerBedDay : 0;
  return Math.round(((bedDays * 42 + wasteKg * 2.8) / 1000) * 100) / 100;
}
