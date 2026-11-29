import { StatusChip } from "@/components/brand/StatusChip";
import { SavingsLine, type Savings } from "@/components/brand/SavingsLine";
import { Button } from "@/components/ui/button";
import type { Strain } from "@/lib/models";
import { cn } from "@/lib/utils";

export type DecisionModel = {
  id: string;
  type: string;
  tone?: Strain;
  toneLabel?: string;
  from: string;
  to: string;
  why: string;
  savings: Savings;
  fromCaption?: string;
  toCaption?: string;
};

export function DecisionCard({
  decision,
  primary = false,
  busy = false,
  approveLabel = "Approve",
  onApprove,
  onDecline,
  onSnooze,
  className,
}: {
  decision: DecisionModel;
  primary?: boolean;
  busy?: boolean;
  approveLabel?: string;
  onApprove?: () => void;
  onDecline?: () => void;
  onSnooze?: () => void;
  className?: string;
}) {
  return (
    <article className={cn("rounded-lg border border-hairline bg-paper p-6", className)}>
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm font-semibold text-ink">{decision.type}</p>
        {decision.tone ? (
          <StatusChip tone={decision.tone} label={decision.toneLabel} />
        ) : null}
      </div>
      <ol className="mt-4 space-y-2 text-sm text-ink">
        <li>
          <span className="text-muted">From </span>
          <span className="font-semibold">{decision.from}</span>
          {decision.fromCaption ? (
            <span className="text-muted"> · {decision.fromCaption}</span>
          ) : null}
        </li>
        <li>
          <span className="text-muted">To </span>
          <span className="font-semibold">{decision.to}</span>
          {decision.toCaption ? (
            <span className="text-muted"> · {decision.toCaption}</span>
          ) : null}
        </li>
        <li>
          <span className="text-muted">Why </span>
          {decision.why}
        </li>
      </ol>
      <div className="mt-4">
        <p className="text-xs text-muted">Savings</p>
        <SavingsLine savings={decision.savings} />
      </div>
      {onApprove ? (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button
            variant={primary ? "primary" : "secondary"}
            disabled={busy}
            onClick={onApprove}
          >
            {busy ? "Saving…" : approveLabel}
          </Button>
          {onDecline ? (
            <Button variant="quiet" disabled={busy} onClick={onDecline}>
              Decline
            </Button>
          ) : null}
          {onSnooze ? (
            <Button variant="ghost" disabled={busy} onClick={onSnooze}>
              Snooze
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export function DecisionRow({
  decision,
  focused,
  primary,
  busy,
  approveLabel = "Approve",
  onFocus,
  onApprove,
  onDecline,
  onSnooze,
}: {
  decision: DecisionModel;
  focused?: boolean;
  primary?: boolean;
  busy?: boolean;
  approveLabel?: string;
  onFocus?: () => void;
  onApprove?: () => void;
  onDecline?: () => void;
  onSnooze?: () => void;
}) {
  return (
    <article
      className={cn(
        "rounded-lg border bg-paper p-4",
        focused ? "border-action" : "border-hairline",
      )}
      onMouseEnter={onFocus}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-semibold text-ink">{decision.type}</p>
        {decision.tone ? <StatusChip tone={decision.tone} label={decision.toneLabel} /> : null}
      </div>
      <p className="mt-2 text-sm text-ink">
        <span className="font-semibold">{decision.from}</span>
        <span className="text-muted"> → </span>
        <span className="font-semibold">{decision.to}</span>
      </p>
      <p className="mt-2 text-sm text-muted">{decision.why}</p>
      <div className="mt-4">
        <SavingsLine savings={decision.savings} />
      </div>
      {onApprove ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            variant={primary ? "primary" : "secondary"}
            disabled={busy}
            onClick={onApprove}
          >
            {busy ? "Saving…" : approveLabel}
          </Button>
          {onDecline ? (
            <Button variant="secondary" disabled={busy} onClick={onDecline}>
              Decline
            </Button>
          ) : null}
          {onSnooze ? (
            <Button variant="ghost" disabled={busy} onClick={onSnooze}>
              Snooze
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
