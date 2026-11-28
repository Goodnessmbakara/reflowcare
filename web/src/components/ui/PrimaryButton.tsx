import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const base =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-reflow-teal px-5 py-2.5 text-[15px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: string;
  children: ReactNode;
  className?: string;
};

export function PrimaryButton({ href, children, className = "", ...rest }: Props) {
  if (href) {
    return (
      <Link href={href} className={`${base} ${className}`}>
        {children}
      </Link>
    );
  }
  const { type = "button", ...btnRest } = rest;
  return (
    <button type={type} className={`${base} ${className}`} {...btnRest}>
      {children}
    </button>
  );
}
