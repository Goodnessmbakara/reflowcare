"use client";

import { AssumptionsProvider } from "@/lib/assumptions-context";
import { FacilityProvider } from "@/lib/facility-context";
import { RoleProvider } from "@/lib/role-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <FacilityProvider>
      <RoleProvider>
        <AssumptionsProvider>{children}</AssumptionsProvider>
      </RoleProvider>
    </FacilityProvider>
  );
}
