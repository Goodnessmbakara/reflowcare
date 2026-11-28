"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFacility } from "@/lib/facility-context";

export default function AppIndex() {
  const router = useRouter();
  const { facility, hydrated } = useFacility();

  useEffect(() => {
    if (!hydrated) return;
    router.replace(facility ? "/app/tracker" : "/app/overview");
  }, [facility, hydrated, router]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">
      Opening command center…
    </div>
  );
}
