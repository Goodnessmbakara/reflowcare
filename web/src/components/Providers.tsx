"use client";

import { Toaster } from "sonner";
import { SmoothScroll } from "@/components/landing/SmoothScroll";
import { AssumptionsProvider } from "@/lib/assumptions-context";
import { AuthProvider } from "@/lib/auth-context";
import { FacilityProvider } from "@/lib/facility-context";
import { RoleProvider } from "@/lib/role-context";
import { SiteProvider } from "@/lib/site-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <FacilityProvider>
      <AuthProvider>
        <RoleProvider>
          <AssumptionsProvider>
            <SiteProvider>
              <SmoothScroll />
              {children}
              <Toaster
                position="bottom-right"
                toastOptions={{
                  className: "border border-hairline bg-paper text-ink rounded-lg text-sm",
                }}
              />
            </SiteProvider>
          </AssumptionsProvider>
        </RoleProvider>
      </AuthProvider>
    </FacilityProvider>
  );
}
