"use client";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useRole } from "@/lib/role-context";

export function RoleDeniedModal() {
  const { denied, clearDenied } = useRole();
  return (
    <Dialog open={Boolean(denied)} onOpenChange={(open) => !open && clearDenied()}>
      <DialogContent>
        <DialogTitle className="text-xl font-semibold tracking-[-0.01em] text-ink">
          This action needs a different role
        </DialogTitle>
        <DialogDescription className="mt-4 text-sm text-ink">{denied}</DialogDescription>
        <p className="mt-2 text-xs text-muted">The refusal is on the activity ledger.</p>
        <Button className="mt-6" onClick={clearDenied}>
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
}
