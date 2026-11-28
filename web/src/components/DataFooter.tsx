export function DataFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs leading-relaxed text-slate-500">
      <p>
        <span className="font-semibold text-reflow-teal">L1:</span> Core regional
        performance and workforce figures come from the official 10Alytics 2026{" "}
        <em>synthetic</em> Track 1 dataset (2018–2024).
      </p>
      <p className="mt-1">
        <span className="font-semibold text-reflow-teal">L2:</span> Unit costs,
        2025–2026 backlog context, and eco factors come from cited public sources
        (NHS England RTT, The King’s Fund, NPA, OECD, WHO GHO). See{" "}
        <code className="break-words text-[11px]">datasets/enrichment/DATA_SOURCES.md</code>.
      </p>
    </footer>
  );
}
