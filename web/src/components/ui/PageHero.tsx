import type { ReactNode } from "react";

type Props = {
  label?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
};

export function PageHero({ label, title, description, actions, className = "" }: Props) {
  return (
    <header className={`max-w-3xl ${className}`}>
      {label && <p className="section-label">{label}</p>}
      <h1
        className={`font-display text-[2rem] font-semibold tracking-[-0.03em] text-reflow-teal-deep sm:text-4xl ${
          label ? "mt-2" : ""
        }`}
      >
        {title}
      </h1>
      {description && (
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-slate-500">
          {description}
        </p>
      )}
      {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}
