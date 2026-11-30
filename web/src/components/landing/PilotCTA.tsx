import Link from "next/link";

export function PilotCTA() {
  return (
    <section className="bg-white px-8 py-16 text-center" id="pilot">
      <div className="mx-auto max-w-2xl space-y-4">
        <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
          Ready to test a hospital network live?
        </h3>
        <p className="text-xs text-slate-600 md:text-sm">
          Explore all 32 countries with zero login, or open any regional hospital network from the
          dataset and see its command center — no role gate.
        </p>
        <div className="flex flex-col items-center justify-center gap-3 pt-4 sm:flex-row">
          <Link
            href="/login"
            className="w-full rounded-full bg-[#0F8A7A] px-6 py-3 text-xs font-semibold text-white shadow-md transition-all hover:bg-[#0a6e62] sm:w-auto"
          >
            Choose a hospital network
          </Link>
          <Link
            href="/login?next=%2Fapp"
            className="w-full rounded-full border border-slate-200 bg-slate-100 px-6 py-3 text-xs font-semibold text-slate-800 transition-all hover:bg-slate-200 sm:w-auto"
          >
            Open Live Command Center
          </Link>
        </div>
      </div>
    </section>
  );
}
