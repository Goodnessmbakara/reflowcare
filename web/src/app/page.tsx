"use client";

import { CountrySimulator } from "@/components/landing/CountrySimulator";
import { HeroFlow } from "@/components/landing/HeroFlow";
import { LandingNav } from "@/components/landing/LandingNav";
import { DataFooter } from "@/components/DataFooter";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <LandingNav />
      <main>
        <HeroFlow />
        <CountrySimulator />
      </main>
      <DataFooter />
    </div>
  );
}
