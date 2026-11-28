import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  title: string;
  description?: string;
  meta?: ReactNode;
  href?: string;
  onClick?: () => void;
  trailing?: ReactNode;
  showChevron?: boolean;
  className?: string;
};

export function ListRow({
  title,
  description,
  meta,
  href,
  onClick,
  trailing,
  showChevron = true,
  className = "",
}: Props) {
  const inner = (
    <>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <p className="text-[17px] font-semibold tracking-[-0.01em] text-reflow-teal-deep">
            {title}
          </p>
          {meta}
        </div>
        {description && (
          <p className="mt-1 text-sm leading-relaxed text-slate-500">{description}</p>
        )}
      </div>
      {trailing}
      {showChevron && (
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
      )}
    </>
  );

  const cls = `flex w-full items-center gap-3 border-b border-[var(--hairline)] py-4 text-left transition-colors last:border-b-0 hover:bg-mist/60 ${className}`;

  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  }

  return <div className={cls}>{inner}</div>;
}
