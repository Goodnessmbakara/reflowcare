/** Quiet inline source mark — prefer DataLegend / Footnote for page-level disclosure. */
export function SourceBadge({ layer }: { layer: "L1" | "L2" }) {
  const label = layer === "L1" ? "Hospital data" : "Published rates";
  return (
    <span
      className="text-[12px] font-medium text-slate-500"
      title={
        layer === "L1"
          ? "From the 10Alytics hospital performance dataset"
          : "From cited public cost and eco sources"
      }
    >
      {label}
    </span>
  );
}
