"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;

export function DialogContent({
  className,
  children,
  sheet = false,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & { sheet?: boolean }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/40" />
      <DialogPrimitive.Content
        className={cn(
          sheet
            ? "sheet-in fixed inset-y-0 right-0 z-50 flex h-full w-[min(100%,20rem)] flex-col border-l border-hairline bg-paper p-6"
            : "fixed left-1/2 top-1/2 z-50 w-[min(calc(100%-32px),28rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-hairline bg-paper p-6",
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
