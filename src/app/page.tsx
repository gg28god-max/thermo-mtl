"use client";

import dynamic from "next/dynamic";
import { ThermoProvider } from "@/context/ThermoContext";
import { SpatialHud } from "@/components/hud/SpatialHud";
import { UxProcessDrawer } from "@/components/hud/UxProcessDrawer";
import { AccessibilityPopover } from "@/components/hud/AccessibilityPopover";

const GriffintownScene = dynamic(
  () => import("@/components/scene/GriffintownScene").then((m) => m.GriffintownScene),
  { ssr: false }
);

export default function HomePage() {
  return (
    <ThermoProvider>
      <main className="relative w-screen h-dvh overflow-hidden">
        <GriffintownScene />
        <SpatialHud />
        <AccessibilityPopover />
        <UxProcessDrawer />
      </main>
    </ThermoProvider>
  );
}
