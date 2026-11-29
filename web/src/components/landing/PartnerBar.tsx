export function PartnerBar() {
  return (
    <section className="border-y border-slate-100 bg-slate-50/50 px-8 py-6 md:px-14">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-6 md:flex-row">
        <div className="whitespace-nowrap text-center text-xs font-semibold uppercase tracking-wider text-slate-500 md:text-left">
          Benchmarked Against
          <div>Public Data From</div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-8 opacity-75 grayscale transition-all hover:grayscale-0 md:justify-end lg:gap-12">
          <span className="flex items-center gap-1 text-sm font-extrabold tracking-tighter text-slate-800">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-700" /> NHS England RTT
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold tracking-tight text-slate-800">
            <span className="font-mono text-xs font-bold">[+]</span>The King&apos;s Fund
          </span>
          <span className="flex items-center gap-1 font-serif text-sm font-bold tracking-normal text-slate-800">
            National Pharmacy Assoc.
          </span>
          <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-800">
            OECD Health
          </span>
          <span className="flex items-center gap-1 text-sm font-bold tracking-tight text-slate-800">
            WHO GHO
          </span>
          <span className="flex items-center gap-1 text-xs font-medium tracking-tight text-slate-800">
            10Alytics Global Panel
          </span>
        </div>
      </div>
    </section>
  );
}
