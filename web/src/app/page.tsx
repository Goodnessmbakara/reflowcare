"use client";

import { CountrySimulator } from "@/components/landing/CountrySimulator";
import { HeroFlow } from "@/components/landing/HeroFlow";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LandingNav } from "@/components/landing/LandingNav";
import { SmoothScroll } from "@/components/landing/SmoothScroll";
import { DataFooter } from "@/components/DataFooter";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <SmoothScroll />
      <LandingNav />
      <main>
        <HeroFlow />
        <HowItWorks />
        <CountrySimulator />
      </main>
      <DataFooter />
    </div>
  );
}
