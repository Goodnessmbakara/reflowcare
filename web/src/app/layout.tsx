import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/Providers";
import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "@fontsource/roboto/900.css";
import "@fontsource/roboto-mono/400.css";
import "@fontsource/roboto-mono/500.css";
import "@fontsource/roboto-mono/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReflowCare - Sovereign Healthcare Autopilot & Medicine Rescue",
  description:
    "When one hospital is overcrowded, a sister hospital down the road often sits on open beds and surgical supplies about to expire. ReflowCare spots bottlenecks six months early, shifts routine patients to open wards, and moves extra supplies where they are needed.",
  icons: { icon: "/brand/reflowcare-mark.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#004058",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
