"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-reflow-teal text-white",
        secondary: "border border-hairline bg-paper text-ink",
        destructive: "bg-health-red text-white",
        quiet: "bg-red-wash text-health-red",
        ghost: "bg-transparent text-ink",
        link: "h-auto rounded-none bg-transparent px-0 text-action underline-offset-4 hover:underline",
      },
      size: {
        landing: "h-12 rounded-full px-8 text-base",
        dashboard: "h-10 rounded-lg px-4 text-sm",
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
