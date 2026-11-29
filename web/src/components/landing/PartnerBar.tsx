const PARTNERS = [
  {
    name: "NHS England RTT",
    src: "/partners/nhs-england.svg",
    href: "https://www.england.nhs.uk/statistics/statistical-work-areas/rtt-waiting-times/",
    className: "h-8 w-auto",
  },
  {
    name: "The King's Fund",
    src: "/partners/kings-fund.svg",
    href: "https://www.kingsfund.org.uk/",
    className: "h-9 w-auto",
  },
  {
    name: "National Pharmacy Association",
    src: "/partners/npa.svg",
    href: "https://www.npa.co.uk/",
    className: "h-7 w-auto max-w-[140px]",
  },
  {
    name: "OECD Health",
    src: "/partners/oecd.svg",
    href: "https://www.oecd.org/en/topics/health.html",
    className: "h-7 w-auto max-w-[120px]",
  },
  {
    name: "WHO GHO",
    src: "/partners/who-logo.svg",
    href: "https://www.who.int/data/gho",
    className: "h-8 w-auto max-w-[140px]",
  },
  {
    name: "10Alytics Global Panel",
    src: "/partners/10alytics.svg",
    href: "https://www.10alytics.io/",
    className: "h-7 w-auto max-w-[120px]",
  },
] as const;

export function PartnerBar() {
  return (
    <section className="border-y border-slate-100 bg-slate-50/50 px-8 py-6 md:px-14">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-6 md:flex-row">
        <div className="whitespace-nowrap text-center text-xs font-semibold uppercase tracking-wider text-slate-500 md:text-left">
          Benchmarked Against
          <div>Public Data From</div>
        </div>
        <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5 opacity-80 grayscale transition-[filter,opacity] duration-300 hover:opacity-100 hover:grayscale-0 md:justify-end lg:gap-x-10">
          {PARTNERS.map((partner) => (
            <li key={partner.name}>
              <a
                href={partner.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0C6B80]"
                title={partner.name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={partner.src}
                  alt={partner.name}
                  className={`${partner.className} object-contain object-center`}
                />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
