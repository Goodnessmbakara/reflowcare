export function DataFooter() {
  return (
    <footer className="mt-auto w-full border-t border-slate-200 bg-white px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-xs leading-relaxed text-slate-500 lg:px-10">
      <p>
        <span className="font-mono font-semibold text-reflow-teal">L1:</span> Core regional
        performance and workforce figures come from the official 10Alytics 2026{" "}
        <em>synthetic</em> Track 1 dataset (2018–2024).
      </p>
      <p className="mt-1">
        <span className="font-mono font-semibold text-reflow-teal">L2:</span> Unit costs,
        2025–2026 backlog context, and eco factors come from cited public sources
        (NHS England RTT, The King’s Fund, NPA, OECD, WHO GHO). See{" "}
        <code className="break-words font-mono text-[11px]">datasets/enrichment/DATA_SOURCES.md</code>.
      </p>
    </footer>
  );
}
