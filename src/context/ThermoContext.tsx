"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import {
  BASELINE_CANOPY_PCT,
  BASELINE_TEMP_C,
  CameraId,
  Lang,
  ThermoMode,
  ZONES,
  ZoneId,
} from "@/data/thermoData";

interface ThermoContextValue {
  mode: ThermoMode;
  setMode: (m: ThermoMode) => void;
  toggleMode: () => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  activeZones: Record<ZoneId, boolean>;
  toggleZone: (id: ZoneId) => void;
  selectedZoneIndex: number;
  setSelectedZoneIndex: (idx: number) => void;
  stepZone: (dir: -1 | 1) => void;
  activeCamera: CameraId;
  setActiveCamera: (cam: CameraId) => void;
  zoomNonce: number;
  zoomDirection: -1 | 1 | 0;
  triggerZoom: (dir: -1 | 1) => void;
  reduceMotion: boolean;
  setReduceMotion: (v: boolean) => void;
  colorBlindScale: boolean;
  setColorBlindScale: (v: boolean) => void;
  uxDrawerOpen: boolean;
  setUxDrawerOpen: (v: boolean) => void;
  a11yOpen: boolean;
  setA11yOpen: (v: boolean) => void;
  hasInteracted: boolean;
  markInteracted: () => void;
  surfaceTempC: number;
  canopyPct: number;
  mitigationDeltaC: number;
}

const ThermoContext = createContext<ThermoContextValue | null>(null);

export function ThermoProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThermoMode>("thermal");
  const [lang, setLang] = useState<Lang>("en");
  // Start with Green Roof + Pocket Park active so telemetry matches the approved render (34°C, 28% Canopy, -4.2°C Cooled)
  const [activeZones, setActiveZones] = useState<Record<ZoneId, boolean>>({
    zone_green_roof: true,
    zone_pocket_park: true,
    zone_ruelle_verte: false,
    zone_street_canopy: false,
  });
  const [selectedZoneIndex, setSelectedZoneIndex] = useState<number>(1);
  const [activeCamera, setActiveCamera] = useState<CameraId>(1);
  const [zoomNonce, setZoomNonce] = useState<number>(0);
  const [zoomDirection, setZoomDirection] = useState<-1 | 1 | 0>(0);
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);
  const [colorBlindScale, setColorBlindScale] = useState<boolean>(false);
  const [uxDrawerOpen, setUxDrawerOpen] = useState<boolean>(false);
  const [a11yOpen, setA11yOpen] = useState<boolean>(false);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  // Sync OS prefers-reduced-motion on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) setReduceMotion(true);
  }, []);

  // Sync document data-mode + color-scheme meta for native controls/scrollbars
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.setAttribute("data-mode", mode);
    document.documentElement.lang = lang === "fr" ? "fr-CA" : "en";
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", mode === "thermal" ? "dark" : "light");
    }
  }, [mode, lang]);

  const markInteracted = useCallback(() => {
    setHasInteracted(true);
  }, []);

  const toggleMode = useCallback(() => {
    setMode((prev) => (prev === "daylight" ? "thermal" : "daylight"));
  }, []);

  const toggleZone = useCallback((id: ZoneId) => {
    setHasInteracted(true);
    const idx = ZONES.findIndex((z) => z.id === id);
    if (idx !== -1) setSelectedZoneIndex(idx);
    setActiveZones((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const stepZone = useCallback((dir: -1 | 1) => {
    setHasInteracted(true);
    setSelectedZoneIndex((prev) => (prev + dir + ZONES.length) % ZONES.length);
  }, []);

  const triggerZoom = useCallback((dir: -1 | 1) => {
    setHasInteracted(true);
    setZoomDirection(dir);
    setZoomNonce((n) => n + 1);
  }, []);

  // Global keyboard shortcuts (1-3 cameras, arrows for zones, Enter/Space toggle, T thermal, L lang, P UX process)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "1") setActiveCamera(1);
      else if (e.key === "2") setActiveCamera(2);
      else if (e.key === "3") setActiveCamera(3);
      else if (e.key === "ArrowRight") stepZone(1);
      else if (e.key === "ArrowLeft") stepZone(-1);
      else if (e.key === "t" || e.key === "T") toggleMode();
      else if (e.key === "l" || e.key === "L") setLang((p) => (p === "en" ? "fr" : "en"));
      else if (e.key === "p" || e.key === "P") setUxDrawerOpen((p) => !p);
      else if (e.key === "Escape") {
        setA11yOpen(false);
        setUxDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepZone, toggleMode]);

  const { surfaceTempC, canopyPct, mitigationDeltaC } = useMemo(() => {
    let cooled = 0;
    let canopy = BASELINE_CANOPY_PCT;
    for (const z of ZONES) {
      if (activeZones[z.id]) {
        cooled += z.coolingImpact;
        canopy += z.canopyGain;
      }
    }
    return {
      mitigationDeltaC: Number(cooled.toFixed(1)),
      surfaceTempC: Math.round(BASELINE_TEMP_C - cooled),
      canopyPct: canopy,
    };
  }, [activeZones]);

  return (
    <ThermoContext.Provider
      value={{
        mode,
        setMode,
        toggleMode,
        lang,
        setLang,
        activeZones,
        toggleZone,
        selectedZoneIndex,
        setSelectedZoneIndex,
        stepZone,
        activeCamera,
        setActiveCamera,
        zoomNonce,
        zoomDirection,
        triggerZoom,
        reduceMotion,
        setReduceMotion,
        colorBlindScale,
        setColorBlindScale,
        uxDrawerOpen,
        setUxDrawerOpen,
        a11yOpen,
        setA11yOpen,
        hasInteracted,
        markInteracted,
        surfaceTempC,
        canopyPct,
        mitigationDeltaC,
      }}
    >
      {children}
    </ThermoContext.Provider>
  );
}

export function useThermo() {
  const ctx = useContext(ThermoContext);
  if (!ctx) throw new Error("useThermo must be used inside ThermoProvider");
  return ctx;
}
