export function DataFooter() {
  return (
    <footer className="mt-auto bg-white px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-[1440px] space-y-2 text-xs leading-relaxed text-slate-500">
        <p>
          <span className="font-semibold text-[#004058]">Hospital data.</span> Regional performance
          and workforce figures come from the 10Alytics 2026 health dataset covering 2018–2024.
        </p>
        <p>
          <span className="font-semibold text-[#0F8A7A]">Cost rates.</span> Money, power, water, and
          carbon use published public rates (NHS England, The King’s Fund, NPA, OECD, WHO). They are
          shown separately from the hospital performance figures.
        </p>
      </div>
    </footer>
  );
}
