export function SourceBadge({ layer }: { layer: "L1" | "L2" }) {
  const cls =
    layer === "L1"
      ? "bg-slate-100 text-slate-700"
      : "bg-eco-teal/10 text-eco-teal";
  return (
    <span
      className={`inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] tabular-nums ${cls}`}
    >
      {layer}
    </span>
  );
}
