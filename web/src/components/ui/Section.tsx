import type { ReactNode } from "react";

type Props = {
  id?: string;
  label?: string;
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  bleed?: boolean;
};

export function Section({
  id,
  label,
  title,
  description,
  children,
  className = "",
  bleed = false,
}: Props) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 border-t border-[var(--hairline)] py-14 sm:py-20 ${className}`}
    >
      <div className={bleed ? "w-full" : "mx-auto max-w-6xl px-4 sm:px-6"}>
        {(label || title || description) && (
          <div className="mb-8 max-w-2xl sm:mb-10">
            {label && <p className="section-label">{label}</p>}
            {title && (
              <h2
                className={`font-display text-2xl font-semibold tracking-[-0.02em] text-reflow-teal-deep sm:text-3xl ${
                  label ? "mt-2" : ""
                }`}
              >
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-3 text-[17px] leading-relaxed text-slate-500">{description}</p>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
