export function ImpactMetrics() {
  return (
    <section
      className="border-y border-slate-200/60 bg-slate-50/70 px-8 py-20 md:px-14"
      id="impact"
    >
      <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
        <span className="mb-3 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#D02125]">
          VERIFIED FINANCIAL &amp; GREEN IMPACT
        </span>
        <h2 className="mb-12 text-3xl font-extrabold tracking-tight text-slate-900 md:text-4xl">
          See What <span className="text-[#D02125]">Your Hospital Network Can Save</span>
        </h2>

        <div className="w-full space-y-4">
          <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
            <div className="flex items-center justify-between rounded-full border border-slate-200/80 bg-white/80 px-6 py-4 shadow-xs md:col-span-4">
              <span className="font-mono text-xs font-bold tracking-wider text-slate-300">✕ ✕ ✕</span>
              <span className="text-xs font-semibold text-slate-700">5,936 Rows Preserved</span>
              <span className="font-mono text-xs font-bold tracking-wider text-slate-300">✕ ✕ ✕</span>
            </div>
            <div className="flex items-center justify-center gap-3 rounded-full border border-slate-200/80 bg-white px-6 py-4 shadow-md md:col-span-4">
              <span className="text-2xl font-black tracking-tight text-[#D02125]">&gt;£480M</span>
              <div className="text-left text-[11px] font-medium leading-tight text-slate-600">
                · Annual UK medicine waste we help prevent
              </div>
            </div>
            <div className="flex items-center justify-between rounded-full border border-slate-200/80 bg-white/80 px-6 py-4 shadow-xs md:col-span-4">
              <span className="font-mono text-xs font-bold tracking-wider text-slate-300">✕ ✕ ✕</span>
              <span className="text-xs font-semibold text-slate-700">
                4 Essential Supply Pools Protected
              </span>
              <span className="font-mono text-xs font-bold tracking-wider text-slate-300">✕ ✕ ✕</span>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
            <div className="flex items-center justify-between rounded-full border border-slate-200/80 bg-white px-8 py-4 shadow-xs md:col-span-5">
              <span className="text-2xl font-extrabold tracking-tight text-[#D02125] md:text-3xl">
                £562+
              </span>
              <span className="max-w-[140px] text-right text-[11px] font-medium leading-tight text-slate-500">
                Unlocked every time
                <br />
                an acute hospital bed opens early
              </span>
            </div>
            <div className="flex items-center justify-center md:col-span-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-xl font-light text-slate-400 shadow-xs">
                +
              </div>
            </div>
            <div className="flex items-center justify-between rounded-full bg-[#D02125] px-8 py-4 text-white shadow-lg md:col-span-5">
              <span className="text-2xl font-extrabold tracking-tight md:text-3xl">40 kWh · 400L</span>
              <span className="max-w-[150px] text-right text-[11px] font-normal leading-tight text-white">
                Electricity and clean water saved per freed bed-days
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
