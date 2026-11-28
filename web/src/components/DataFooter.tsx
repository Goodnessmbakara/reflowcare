export function DataFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--hairline)] bg-white px-4 py-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto max-w-7xl text-[13px] leading-relaxed text-slate-500">
        <p>
          <span className="font-medium text-slate-600">L1</span> — synthetic Track 1 regional
          performance (2018–2024).{" "}
          <span className="font-medium text-slate-600">L2</span> — cited unit costs and 2025–2026
          context (NHS England RTT, King’s Fund, NPA, OECD, WHO GHO).
        </p>
      </div>
    </footer>
  );
}
