"use client";

import { AssumptionsProvider } from "@/lib/assumptions-context";
import { RoleProvider } from "@/lib/role-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <RoleProvider>
      <AssumptionsProvider>{children}</AssumptionsProvider>
    </RoleProvider>
  );
}
