export function DataFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white px-6 py-8">
      <div className="mx-auto max-w-[1280px] space-y-2 text-xs leading-relaxed text-slate-500">
        <p>
          <span className="font-semibold text-[#004058]">L1.</span> Core regional performance and
          workforce figures are the official 10Alytics 2026 synthetic Track 1 dataset (2018–2024).
        </p>
        <p>
          <span className="font-semibold text-[#0F8A7A]">L2.</span> Unit costs, 2025–2026 backlog
          context, and eco factors come from cited public sources (NHS England RTT, The King’s Fund,
          NPA, OECD, WHO GHO). They are never added into an unlabeled L1 total.
        </p>
      </div>
    </footer>
  );
}
