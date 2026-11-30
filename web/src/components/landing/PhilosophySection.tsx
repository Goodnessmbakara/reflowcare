export function PhilosophySection() {
  return (
    <section className="px-8 py-24 md:px-16 lg:px-24" id="philosophy">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="space-y-6 lg:col-span-5">
          <h2 className="text-3xl font-extrabold leading-tight text-slate-900 md:text-4xl">
            One <span className="text-[#0F8A7A]">connected loop</span>
            <br /> for beds, supplies, and energy
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 md:text-base">
            Hospitals usually manage patient waiting lists, pharmacy orders, and utility bills in
            separate silos. When tired nurses slow down surgeries at one hospital, pre-ordered
            surgical kits sit on shelves until they expire and get burned as waste.
          </p>
          <div className="text-xs italic text-slate-500 md:text-sm">
            ReflowCare links sister hospitals together so patients get treated faster, unused
            supplies get rescued in time, and wards stop burning wasted power and water.
          </div>
          <div className="flex flex-wrap items-center gap-3.5 pt-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-5 py-2.5 shadow-xs transition-colors hover:border-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#004058]" />
              <span className="text-sm font-bold text-[#004058]">32</span>
              <span className="text-sm font-medium text-slate-700">Countries Tracked</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-5 py-2.5 shadow-xs transition-colors hover:border-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#004058]" />
              <span className="text-sm font-bold text-[#004058]">212</span>
              <span className="text-sm font-medium text-slate-700">Regional Networks</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50 px-5 py-2.5 text-sm font-semibold text-[#D02125] shadow-xs">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#D02125]" />
              <span>6-Month Nurse Burnout Alert</span>
            </div>
          </div>
        </div>

        <div className="flex justify-center lg:col-span-7">
          <div className="relative flex h-[460px] w-full max-w-[480px] items-center justify-center overflow-hidden rounded-3xl border border-slate-200/60 bg-gradient-to-br from-indigo-100/60 via-purple-100/40 to-cyan-100/50 p-6 shadow-xl">
            <div className="pointer-events-none absolute -bottom-10 -right-10 h-64 w-64 rounded-full bg-purple-300/30 blur-3xl" />
            <div className="pointer-events-none absolute left-0 top-0 h-64 w-64 rounded-full bg-cyan-300/25 blur-3xl" />

            <div className="absolute left-8 top-6 flex items-center gap-2 rounded-full border border-slate-100 bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-800 shadow-md">
              <span className="flex h-3 w-3 items-center justify-center rounded-full bg-emerald-500 text-[8px] text-white">
                ✓
              </span>
              <span>Zero-Waste Safe Zone</span>
            </div>

            <div className="absolute right-6 top-16 z-10 w-64 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl transition-transform hover:-translate-y-1">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    SURGERY WAIT TIME
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                    15.5 wks
                    <span className="text-xs font-bold text-[#0F8A7A]">→ 14.0 wks</span>
                  </div>
                </div>
                <div className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                  GBR-R02 → R06
                </div>
              </div>
              <div className="flex h-24 items-end justify-between border-b border-slate-100 px-2 pt-2">
                <div className="h-[65%] w-3 rounded-t bg-slate-200" />
                <div className="h-[80%] w-3 rounded-t bg-slate-300" />
                <div className="h-[50%] w-3 rounded-t bg-slate-400" />
                <div className="h-[95%] w-3 rounded-t bg-[#004058]" />
                <div className="h-[35%] w-3 rounded-t bg-[#0F8A7A]" />
              </div>
              <div className="flex justify-between pt-1 font-mono text-[9px] text-slate-400">
                <span>3 Apr</span>
                <span>8 Apr</span>
                <span>13 Apr</span>
                <span>18 Apr</span>
                <span>23 Apr</span>
              </div>
            </div>

            <div className="absolute bottom-20 left-6 z-20 w-52 rounded-2xl border border-slate-100 bg-white/95 p-3.5 shadow-lg">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-700">Sister-Hospital Stock Swap</span>
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600">
                  +30%
                </span>
              </div>
              <div className="h-10 w-full">
                <svg className="h-full w-full overflow-visible" viewBox="0 0 140 35">
                  <path
                    d="M 0 25 Q 20 28, 35 20 T 70 24 T 105 10 T 140 6"
                    fill="none"
                    stroke="#004058"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                  <circle cx="105" cy="10" fill="#0066FF" r="2.5" />
                  <circle cx="140" cy="6" fill="#10B981" r="3" />
                </svg>
              </div>
              <div className="text-[9px] text-slate-400">+£623,560 saved</div>
            </div>

            <div className="absolute bottom-6 right-8 z-30 flex items-center gap-3 rounded-full border border-slate-100 bg-white/90 px-3.5 py-2 shadow-md backdrop-blur">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                9.8
              </span>
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full w-[85%] rounded-full bg-[#0F8A7A]" />
              </div>
              <span className="text-[11px] font-bold text-emerald-600">+ 72%</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
