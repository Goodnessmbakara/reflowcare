/** Quiet inline layer mark — prefer DataLegend / Footnote for page-level disclosure. */
export function SourceBadge({ layer }: { layer: "L1" | "L2" }) {
  return (
    <span className="text-[12px] font-medium text-slate-500" title={layer === "L1" ? "Synthetic Track 1" : "Cited public source"}>
      {layer}
    </span>
  );
}
