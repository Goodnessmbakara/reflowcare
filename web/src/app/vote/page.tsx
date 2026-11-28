import Image from "next/image";
import Link from "next/link";
import { DataFooter } from "@/components/DataFooter";

export default function VotePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <Link href="/">
            <Image src="/brand/reflowcare-mark.svg" alt="ReflowCare" width={32} height={32} unoptimized />
          </Link>
          <Link href="/" className="text-xs font-semibold text-reflow-teal">
            Back to rescue
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-lg flex-1 px-4 py-10">
        <Image src="/wf2/icon-vote.svg" alt="" width={48} height={48} unoptimized />
        <h1 className="mt-4 text-2xl font-extrabold text-reflow-teal-deep">
          Vote with all 1,000 points
        </h1>
        <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm text-slate-700">
          <li>Open the 10Alytics LMS on your <strong>own mobile data</strong> (shared Wi‑Fi can be flagged).</li>
          <li>Verify with email OTP when prompted.</li>
          <li>Assign <strong>all 1,000 points</strong> to ReflowCare — partial allocations may not count.</li>
          <li>Share your Impact Card so teammates can do the same.</li>
        </ol>
        <p className="mt-6 text-xs text-slate-500">
          ReflowCare does not collect LMS credentials. Voting happens only on the official portal.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex rounded-lg bg-reflow-teal px-4 py-2.5 text-sm font-bold text-white"
        >
          Run another rescue
        </Link>
      </main>
      <DataFooter />
    </div>
  );
}
