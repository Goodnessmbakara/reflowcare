import Image from "next/image";
import { SourceBadge } from "@/components/SourceBadge";

type WaveTone = "teal" | "red" | "eco";

type WaveNode = {
  id: string;
  pill: string;
  caption: string;
  layer: "L1" | "L2";
  tone: WaveTone;
  photo: string;
  alt: string;
  objectPosition?: "top" | "center";
  position: "above" | "below";
  x: number;
};

const TONE_STYLE: Record<
  WaveTone,
  { hex: string; pill: string; dot: string }
> = {
  teal: {
    hex: "#004058",
    pill: "bg-reflow-teal-deep text-white",
    dot: "bg-reflow-teal",
  },
  red: {
    hex: "#9E2F36",
    pill: "bg-health-red text-white",
    dot: "bg-health-red",
  },
  eco: {
    hex: "#0F8A7A",
    pill: "bg-eco-teal text-white",
    dot: "bg-eco-teal",
  },
};

const CONTAINER_H = 560;
const SVG_TOP = 110;
const SVG_H = 300;
const STEM_LEN = 48;

const waveY = (x: number) =>
  Math.round(150 - 52 * Math.sin(((x - 36) / 860) * 2 * Math.PI));

const WAVE_POINTS = Array.from({ length: Math.floor((964 - 36) / 8) + 1 }, (_, i) => {
  const x = 36 + i * 8;
  return `${i === 0 ? "M" : "L"} ${x} ${waveY(x)}`;
});
const WAVE_PATH = WAVE_POINTS.join(" ");

const WAVE_NODES: WaveNode[] = [
  {
    id: "scale",
    pill: "32 Countries",
    caption: "212 regional health systems tracked (2018–2024)",
    layer: "L1",
    tone: "teal",
    photo: "/wf2/photos/sine-global.jpg",
    alt: "Modern glass medical center campus in crisp daylight",
    objectPosition: "center",
    position: "above",
    x: 130,
  },
  {
    id: "bed-day",
    pill: "£562 / bed-day",
    caption: "Average blocked-bed cost (£2.7bn/yr in UK delayed discharges)",
    layer: "L2",
    tone: "teal",
    photo: "/wf2/photos/sine-beds.jpg",
    alt: "Modern acute hospital bed in a bright inpatient ward",
    objectPosition: "center",
    position: "below",
    x: 300,
  },
  {
    id: "meds-waste",
    pill: ">£480M / yr",
    caption: "~3,400 tonnes of unused medicines disposed in England (NPA 2025)",
    layer: "L2",
    tone: "red",
    photo: "/wf2/photos/sine-medicines.jpg",
    alt: "Hospital pharmacy medicine vials and sterile blister packs",
    objectPosition: "center",
    position: "above",
    x: 485,
  },
  {
    id: "eco-burn",
    pill: "40 kWh · 400 L",
    caption: "Electricity and water used per excess bed-day (plus 4.5 kg waste)",
    layer: "L2",
    tone: "eco",
    photo: "/wf2/photos/sine-eco.jpg",
    alt: "Sustainable hospital exterior with rooftop solar panels",
    objectPosition: "top",
    position: "below",
    x: 670,
  },
  {
    id: "crash-clock",
    pill: "2 Quarters",
    caption: "Lead time before rising nurse burnout hits ED 4-hour waits",
    layer: "L1",
    tone: "red",
    photo: "/wf2/photos/hero-ward.jpg",
    alt: "Clinicians in teal scrubs reviewing charts beside an acute ward telemetry monitor",
    objectPosition: "center",
    position: "above",
    x: 855,
  },
];

/**
 * Curved dotted sine-wave benchmark showcase pairing verified L1 and L2 health metrics.
 */
export function ImpactSineWave() {
  return (
    <section
      id="impact"
      className="relative scroll-mt-24 w-full overflow-hidden border-b border-slate-200 bg-white py-14 sm:py-24"
    >
      {/* Framing corner capsules */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-24 hidden h-44 w-72 rotate-45 rounded-full bg-health-red opacity-95 sm:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-20 hidden h-44 w-72 rotate-45 rounded-full border border-eco-teal/35 sm:block"
      />

      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-eco-teal">Clinical &amp; Cost Benchmarks</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] leading-[1.08] text-reflow-teal-deep sm:text-4xl">
            Why beds, supplies, and energy move together
          </h2>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
            <SourceBadge layer="L1" />
            <span>2018–2024 Hospital Performance Data</span>
            <span className="text-slate-300">·</span>
            <SourceBadge layer="L2" />
            <span>King’s Fund, NPA, NHS RTT &amp; SDG 12 factors</span>
          </div>
        </div>

        {/* Desktop sine wave */}
        <div
          style={{ height: `${CONTAINER_H}px` }}
          className="relative mx-auto mt-12 hidden w-full max-w-[1280px] lg:block"
        >
          <svg
            viewBox={`0 0 1000 ${SVG_H}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{ top: `${SVG_TOP}px`, height: `${SVG_H}px` }}
            className="pointer-events-none absolute inset-x-0 w-full"
          >
            <circle
              cx={36}
              cy={waveY(36)}
              r={10}
              fill="#FFFFFF"
              stroke="#0F8A7A"
              strokeWidth="2"
              strokeDasharray="2 5"
            />
            <path
              d={WAVE_PATH}
              fill="none"
              stroke="#0F8A7A"
              strokeWidth="2.5"
              strokeDasharray="2 9"
              strokeLinecap="round"
            />
            {WAVE_NODES.map((node) => {
              const cx = node.x;
              const cy = waveY(cx);
              const stemEnd = node.position === "above" ? cy - STEM_LEN : cy + STEM_LEN;
              const hex = TONE_STYLE[node.tone].hex;
              return (
                <g key={node.id}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={cx}
                    y2={stemEnd}
                    stroke={hex}
                    strokeOpacity="0.5"
                    strokeWidth="1.75"
                    strokeDasharray="2 6"
                  />
                  <circle cx={cx} cy={cy} r="5.5" fill={hex} />
                </g>
              );
            })}
          </svg>

          {WAVE_NODES.map((node) => {
            const cy = waveY(node.x);
            const posStyle =
              node.position === "above"
                ? {
                    left: `${node.x / 10}%`,
                    bottom: `${CONTAINER_H - (SVG_TOP + cy - STEM_LEN) + 10}px`,
                  }
                : {
                    left: `${node.x / 10}%`,
                    top: `${SVG_TOP + cy + STEM_LEN + 10}px`,
                  };

            const objPosClass =
              node.objectPosition === "top" ? "object-top" : "object-center";
            const toneStyle = TONE_STYLE[node.tone];

            return (
              <div
                key={node.id}
                style={posStyle}
                className="absolute flex w-48 -translate-x-1/2 flex-col items-center text-center"
              >
                {node.position === "above" && (
                  <div className="relative mb-2.5 h-16 w-16 overflow-hidden rounded-full bg-mist shadow-sm ring-2 ring-reflow-teal/15">
                    <Image
                      src={node.photo}
                      alt={node.alt}
                      fill
                      loading="eager"
                      sizes="64px"
                      className={`object-cover ${objPosClass}`}
                    />
                  </div>
                )}

                <span
                  className={`inline-flex items-center rounded-full px-3.5 py-1 font-mono text-xs font-semibold tracking-tight tabular-nums shadow-xs ${toneStyle.pill}`}
                >
                  {node.pill}
                </span>

                <p className="mt-1.5 text-xs leading-snug text-slate-600">
                  {node.caption}
                </p>

                <div className="mt-1.5">
                  <SourceBadge layer={node.layer} />
                </div>

                {node.position === "below" && (
                  <div className="relative mt-2.5 h-16 w-16 overflow-hidden rounded-full bg-mist shadow-sm ring-2 ring-reflow-teal/15">
                    <Image
                      src={node.photo}
                      alt={node.alt}
                      fill
                      loading="eager"
                      sizes="64px"
                      className={`object-cover ${objPosClass}`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Mobile / tablet vertical dotted timeline */}
        <div className="relative ml-2 mt-12 max-w-md space-y-6 border-l-2 border-dashed border-eco-teal/40 pl-6 sm:mx-auto lg:hidden">
          {WAVE_NODES.map((node) => {
            const objPosClass =
              node.objectPosition === "top" ? "object-top" : "object-center";
            const toneStyle = TONE_STYLE[node.tone];
            return (
              <div key={node.id} className="relative flex items-start gap-4">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[31px] top-5 h-3 w-3 rounded-full ring-4 ring-white ${toneStyle.dot}`}
                />
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-mist shadow-sm ring-2 ring-reflow-teal/15">
                  <Image
                    src={node.photo}
                    alt={node.alt}
                    fill
                    loading="eager"
                    sizes="64px"
                    className={`object-cover ${objPosClass}`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-0.5 font-mono text-xs font-semibold tabular-nums ${toneStyle.pill}`}
                    >
                      {node.pill}
                    </span>
                    <SourceBadge layer={node.layer} />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {node.caption}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
