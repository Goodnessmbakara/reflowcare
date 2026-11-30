import { SavingsLine, type Savings } from "@/components/brand/SavingsLine";
import { Button } from "@/components/ui/button";
import type { Strain } from "@/lib/models";
import { cn } from "@/lib/utils";

export type DecisionModel = {
  id: string;
  type: string;
  /** Plain-English card title. Falls back to `type`. */
  headline?: string;
  /** One sentence: what happened and what to do. Falls back to `why`. */
  ask?: string;
  /** Optional human route, e.g. "Region 02 → Region 06". */
  route?: string;
  /** Optional operator detail (codes). */
  detail?: string;
  /** Friendly role need, e.g. "Needs Pharmacist". */
  needsRole?: string;
  tone?: Strain;
  toneLabel?: string;
  from: string;
  to: string;
  why: string;
  savings: Savings;
  fromCaption?: string;
  toCaption?: string;
};

function titleOf(decision: DecisionModel) {
  return decision.headline || decision.type;
}

function askOf(decision: DecisionModel) {
  return decision.ask || decision.why;
}

function routeOf(decision: DecisionModel) {
  if (decision.route) return decision.route;
  if (decision.from || decision.to) return `${decision.from} → ${decision.to}`;
  return "";
}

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
  const route = routeOf(decision);

  return (
    <article className={cn("rounded-lg border border-hairline bg-paper p-6", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-base font-semibold tracking-tight text-ink">{titleOf(decision)}</p>
          {decision.needsRole ? (
            <p className="mt-1 text-xs font-medium text-muted">{decision.needsRole}</p>
          ) : null}
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-ink">{askOf(decision)}</p>

      {route ? (
        <p className="mt-3 text-sm text-muted">
          <span className="font-semibold text-ink">{decision.from}</span>
          {decision.fromCaption ? (
            <span className="text-muted"> · {decision.fromCaption}</span>
          ) : null}
          <span className="mx-1.5 text-muted">→</span>
          <span className="font-semibold text-ink">{decision.to}</span>
          {decision.toCaption ? (
            <span className="text-muted"> · {decision.toCaption}</span>
          ) : null}
        </p>
      ) : null}

      {decision.detail ? (
        <p className="mt-1 text-[11px] text-slate-400">{decision.detail}</p>
      ) : null}

      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
          If you approve
        </p>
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
  const route = decision.route || (decision.from && decision.to ? `${decision.from} → ${decision.to}` : "");

  return (
    <article
      className={cn(
        "rounded-2xl border bg-paper p-5 sm:p-6",
        focused ? "border-action shadow-[0_0_0_3px_rgba(15,138,122,0.08)]" : "border-hairline",
      )}
      onMouseEnter={onFocus}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold tracking-tight text-ink sm:text-lg">
            {titleOf(decision)}
          </p>
          {decision.needsRole ? (
            <p className="mt-1 text-xs font-medium text-muted">{decision.needsRole}</p>
          ) : null}
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-ink">{askOf(decision)}</p>

      {route ? (
        <p className="mt-3 text-sm text-muted">
          <span className="font-semibold text-ink">{decision.from}</span>
          <span className="mx-1.5">→</span>
          <span className="font-semibold text-ink">{decision.to}</span>
        </p>
      ) : null}

      {decision.detail ? (
        <p className="mt-1 text-[11px] text-slate-400">{decision.detail}</p>
      ) : null}

      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
          If you approve
        </p>
        <SavingsLine savings={decision.savings} />
      </div>

      {onApprove ? (
        <div className="mt-5 flex flex-wrap items-center gap-2">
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
              Later
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
