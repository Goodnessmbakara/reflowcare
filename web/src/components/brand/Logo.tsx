import Image from "next/image";
import { cn } from "@/lib/utils";

const SRC = {
  full: "/brand/reflowcare-logo-full.svg",
  mark: "/brand/reflowcare-mark.svg",
  "full-dark": "/brand/reflowcare-logo-full-dark.svg",
} as const;

export function Logo({
  variant = "full",
  className,
  priority = false,
}: {
  variant?: keyof typeof SRC;
  className?: string;
  priority?: boolean;
}) {
  const mark = variant === "mark";
  return (
    <Image
      src={SRC[variant]}
      alt="ReflowCare"
      width={mark ? 32 : 168}
      height={mark ? 32 : 40}
      unoptimized
      priority={priority}
      className={cn(mark ? "h-8 w-8" : "h-8 w-auto", className)}
    />
  );
}
