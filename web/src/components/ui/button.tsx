"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-[#0F8A7A] text-white shadow-sm hover:bg-[#0a6e62]",
        secondary: "border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100",
        destructive: "bg-[#D02125] text-white hover:bg-[#004058]",
        quiet: "bg-red-50 text-[#D02125]",
        ghost: "bg-transparent text-slate-800",
        link: "h-auto rounded-none bg-transparent px-0 text-[#0C6B80] underline-offset-4 hover:underline",
      },
      size: {
        landing: "h-12 rounded-full px-8 text-base",
        dashboard: "h-10 rounded-full px-5 text-xs font-semibold",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "dashboard",
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      {...(asChild ? {} : { type: type ?? "button" })}
      {...props}
    />
  );
}

export { buttonVariants };
