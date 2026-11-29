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
      <h1 className="text-xl font-semibold tracking-[-0.01em] text-ink">{title}</h1>
      {lede ? <p className="mt-2 text-sm leading-normal text-muted">{lede}</p> : null}
    </header>
  );
}

export function LoadingBlock({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="text-sm text-muted">{label}</p>
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
    </div>
  );
}

export function EmptyBlock({ title, lede }: { title: string; lede?: string }) {
  return (
    <div className="rounded-lg border border-hairline bg-paper p-6">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {lede ? <p className="mt-2 text-sm text-muted">{lede}</p> : null}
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
    <div role="alert" className="rounded-lg border border-health-red bg-paper p-6">
      <p className="text-sm text-health-red">{message}</p>
      <Button className="mt-4" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
