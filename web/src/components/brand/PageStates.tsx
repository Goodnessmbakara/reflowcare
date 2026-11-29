import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function PageHeader({
  title,
  lede,
}: {
  title: string;
  lede?: string;
}) {
  return (
    <header className="mb-8 max-w-2xl">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      {lede ? <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{lede}</p> : null}
    </header>
  );
}

export function LoadingBlock({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="text-sm text-slate-500">{label}</p>
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-24 rounded-2xl" />
    </div>
  );
}

export function EmptyBlock({ title, lede }: { title: string; lede?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {lede ? <p className="mt-2 text-sm text-slate-500">{lede}</p> : null}
    </div>
  );
}

export function ErrorBlock({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="rounded-2xl border border-[#9E2F36]/30 bg-white p-6 shadow-xs">
      <p className="text-sm text-[#9E2F36]">{message}</p>
      <Button className="mt-4" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
