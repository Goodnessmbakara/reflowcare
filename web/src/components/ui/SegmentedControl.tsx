"use client";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
}: Props<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex rounded-xl bg-mist p-1 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-[36px] rounded-[10px] px-3.5 py-1.5 text-sm font-medium transition-colors ${
              active
                ? "bg-white text-reflow-teal-deep"
                : "text-slate-500 hover:text-reflow-teal-deep"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
