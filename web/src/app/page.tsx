"use client";

import { ImpactMetrics } from "@/components/landing/ImpactMetrics";
import { InterceptorDemo } from "@/components/landing/InterceptorDemo";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingNav } from "@/components/landing/LandingNav";
import { PartnerBar } from "@/components/landing/PartnerBar";
import { PhilosophySection } from "@/components/landing/PhilosophySection";
import { PilotCTA } from "@/components/landing/PilotCTA";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 antialiased selection:bg-[#004058] selection:text-white">
      <div className="relative mx-auto flex min-h-screen max-w-[1440px] flex-col overflow-hidden border-x border-slate-200/70 bg-white shadow-2xl">
        <LandingNav />
        <main className="flex-1">
          <LandingHero />
          <PartnerBar />
          <PhilosophySection />
          <ImpactMetrics />
          <InterceptorDemo />
          <PilotCTA />
        </main>
        <LandingFooter />
      </div>
    </div>
  );
}
