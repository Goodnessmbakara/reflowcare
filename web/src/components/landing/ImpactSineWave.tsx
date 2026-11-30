import { DataLegend } from "@/components/ui";

const BENCHMARKS = [
  {
    value: "32",
    unit: "countries",
    caption: "212 regional health systems tracked from 2018–2024",
  },
  {
    value: "£562",
    unit: "per bed-day",
    caption: "Average blocked-bed cost — £2.7bn/yr in UK delayed discharges",
  },
  {
    value: ">£480M",
    unit: "per year",
    caption: "~3,400 tonnes of unused medicines disposed in England (NPA 2025)",
  },
  {
    value: "40 kWh",
    unit: "· 400 L",
    caption: "Electricity and water used per excess bed-day, plus 4.5 kg waste",
  },
  {
    value: "2",
    unit: "quarters",
    caption: "How far ahead staff strain often rises before emergency waits get worse",
  },
];

export function ImpactSineWave() {
  return (
    <section
      id="impact"
      className="scroll-mt-24 border-t border-[var(--hairline)] bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="section-label text-center">Benchmarks</p>
        <h2 className="mx-auto mt-2 max-w-3xl text-center font-display text-3xl font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-4xl">
          Why beds, supplies, and energy move together
        </h2>

        <div className="mx-auto mt-14 grid max-w-5xl gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {BENCHMARKS.map((b) => (
            <div key={b.caption}>
              <p className="metric-num text-3xl text-reflow-teal-deep sm:text-4xl">
                {b.value}
                <span className="ml-1.5 text-lg font-medium text-slate-400">{b.unit}</span>
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-500">{b.caption}</p>
            </div>
          ))}
        </div>

        <DataLegend className="mx-auto mt-12 max-w-2xl text-center" />
      </div>
    </section>
  );
}
