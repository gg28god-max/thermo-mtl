"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Leaf,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Accessibility,
  Compass,
} from "lucide-react";
import { useThermo } from "@/context/ThermoContext";
import { CAMERA_PRESETS, COPY, ZONES } from "@/data/thermoData";

export function SpatialHud() {
  const {
    mode,
    setMode,
    lang,
    setLang,
    activeZones,
    toggleZone,
    selectedZoneIndex,
    stepZone,
    activeCamera,
    setActiveCamera,
    triggerZoom,
    reduceMotion,
    colorBlindScale,
    setUxDrawerOpen,
    a11yOpen,
    setA11yOpen,
    hasInteracted,
    surfaceTempC,
    canopyPct,
    mitigationDeltaC,
  } = useThermo();

  const t = COPY[lang];
  const isThermal = mode === "thermal";
  const selectedZone = ZONES[selectedZoneIndex];
  const selectedZoneActive = activeZones[selectedZone.id];

  const thermalGradient = colorBlindScale
    ? "linear-gradient(180deg, #f97316 0%, #facc15 50%, #3b82f6 100%)"
    : "linear-gradient(180deg, #ec5e45 0%, #f3cc9e 48%, #34c38f 100%)";

  const heatDotColor = colorBlindScale ? "#f97316" : "var(--accent-heat)";
  const coolAccentColor = colorBlindScale ? "#3b82f6" : "var(--accent-cool-text)";

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-7">
      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Column: Brand Card + Block Conditions */}
        <div className="pointer-events-auto flex flex-col gap-3.5 w-[290px] sm:w-[316px]">
          {/* Brand Card */}
          <div className="hud-glass rounded-[20px] px-5 py-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.06em]"
                style={{
                  background: "var(--surface-glass-subtle)",
                  color: "var(--text-secondary)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {t.location}
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.06em]"
                style={{
                  background: isThermal ? "var(--accent-heat-soft)" : "var(--accent-cool-soft)",
                  color: isThermal ? "var(--accent-heat-text)" : "var(--accent-cool-text)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${!reduceMotion && isThermal ? "animate-pulse" : ""}`}
                  style={{
                    backgroundColor: isThermal ? "var(--accent-heat)" : "var(--accent-cool)",
                  }}
                />
                {isThermal ? t.thermalPill : t.daylightPill}
              </span>
            </div>
            <h1
              className="text-[32px] font-bold leading-none tracking-[-0.03em]"
              style={{ color: "var(--text-primary)" }}
            >
              ThermoMTL
            </h1>
          </div>

          {/* Live Block Conditions Card */}
          <div className="hud-glass rounded-[20px] px-5 py-4 flex flex-col gap-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-semibold" style={{ color: "var(--text-primary)" }}>
                {t.blockConditions}
              </h2>
              <span
                className="text-[11px] font-medium"
                style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}
              >
                {Object.values(activeZones).filter(Boolean).length}/4
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Surface Temp */}
              <div className="flex-1 flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[30px] font-bold leading-tight tracking-[-0.03em] tabular-nums"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {surfaceTempC}°C
                  </span>
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: heatDotColor,
                      boxShadow: `0 0 10px ${heatDotColor}`,
                    }}
                  />
                </div>
                <span className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>
                  {t.surfaceTemp}
                </span>
              </div>

              <div className="h-10 w-px" style={{ background: "var(--border-divider)" }} />

              {/* Canopy */}
              <div className="flex-1 flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <Leaf className="h-3.5 w-3.5" style={{ color: "var(--accent-cool)" }} />
                  <span className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>
                    {t.canopy}
                  </span>
                </div>
                <span
                  className="text-[24px] font-bold leading-tight tracking-[-0.02em] tabular-nums"
                  style={{ color: "var(--text-primary)" }}
                >
                  {canopyPct}%
                </span>
              </div>
            </div>

            <div className="h-px w-full" style={{ background: "var(--border-divider)" }} />

            {/* Mitigation Impact */}
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[23px] font-bold leading-tight tracking-[-0.02em] tabular-nums"
                  style={{ color: mitigationDeltaC > 0 ? coolAccentColor : "var(--text-muted)" }}
                >
                  {mitigationDeltaC > 0 ? `-${mitigationDeltaC.toFixed(1)}°C ${t.cooled}` : `0.0°C ${t.cooled}`}
                </span>
                {mitigationDeltaC > 0 && (
                  <ArrowDown className="h-4 w-4" style={{ color: coolAccentColor }} />
                )}
              </div>
              <span className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>
                {t.mitigationImpact}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Right Column: Utility Pill + Griffintown Coordinates */}
        <div className="pointer-events-auto flex flex-col items-end gap-2.5">
          <nav
            aria-label="Scene controls"
            className="hud-glass rounded-full px-2 py-1.5 flex items-center gap-2.5"
          >
            {/* Daylight / Thermal Segmented Toggle */}
            <div
              role="group"
              aria-label="Visual mode"
              className="flex items-center gap-1"
            >
              <button
                type="button"
                onClick={() => setMode("daylight")}
                aria-pressed={!isThermal}
                className="rounded-full px-3.5 py-1.5 text-[13px] cursor-pointer transition-colors"
                style={{
                  background: !isThermal ? "var(--surface-pill-active)" : "transparent",
                  color: !isThermal ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: !isThermal ? 600 : 500,
                }}
              >
                {t.daylight}
              </button>
              <button
                type="button"
                onClick={() => setMode("thermal")}
                aria-pressed={isThermal}
                className="rounded-full px-3.5 py-1.5 text-[13px] cursor-pointer transition-colors"
                style={{
                  background: isThermal ? "var(--surface-pill-active)" : "transparent",
                  color: isThermal ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: isThermal ? 600 : 500,
                }}
              >
                {t.thermal}
              </button>
            </div>

            <div className="h-4 w-px" style={{ background: "var(--border-divider)" }} />

            {/* EN | FR Switcher */}
            <div className="flex items-center gap-1.5 px-1 text-[13px]">
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className="cursor-pointer transition-colors"
                style={{
                  color: lang === "en" ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: lang === "en" ? 700 : 500,
                }}
              >
                EN
              </button>
              <span style={{ color: "var(--text-muted)" }}>|</span>
              <button
                type="button"
                onClick={() => setLang("fr")}
                aria-pressed={lang === "fr"}
                className="cursor-pointer transition-colors"
                style={{
                  color: lang === "fr" ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: lang === "fr" ? 700 : 500,
                }}
              >
                FR
              </button>
            </div>

            <div className="h-4 w-px" style={{ background: "var(--border-divider)" }} />

            {/* UX Process Drawer Trigger */}
            <button
              type="button"
              onClick={() => {
                setA11yOpen(false);
                setUxDrawerOpen(true);
              }}
              className="rounded-full px-2.5 py-1 text-[13px] font-semibold cursor-pointer hover:opacity-80 transition-opacity"
              style={{ color: "var(--text-primary)" }}
            >
              {t.uxProcess}
            </button>

            <div className="h-4 w-px" style={{ background: "var(--border-divider)" }} />

            {/* Accessibility Popover Trigger */}
            <button
              type="button"
              onClick={() => setA11yOpen(!a11yOpen)}
              aria-expanded={a11yOpen}
              aria-label={t.a11yTitle}
              className="rounded-full p-1.5 cursor-pointer transition-colors"
              style={{
                background: a11yOpen ? "var(--surface-pill-active)" : "var(--surface-glass-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <Accessibility className="h-4 w-4" />
            </button>
          </nav>

          {/* Griffintown Coordinates Pill */}
          <div
            className="hud-glass rounded-full px-3 py-1.5 flex items-center gap-2 text-[11px] font-medium"
            style={{ color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: "var(--accent-cool)" }}
            />
            45.4949° N · 73.5623° W
          </div>
        </div>
      </div>

      {/* RIGHT-EDGE VERTICAL THERMAL INDEX */}
      <aside
        aria-label={t.thermalIndex}
        className="pointer-events-auto fixed right-5 sm:right-7 top-1/2 -translate-y-1/2 hidden sm:flex flex-col items-center gap-2 hud-glass rounded-[20px] px-2.5 py-3"
      >
        <span
          className="text-[11px] font-semibold"
          style={{ color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}
        >
          +38°C
        </span>
        <div
          className="w-3 h-40 rounded-full border border-white/40"
          style={{ background: thermalGradient }}
        />
        <span
          className="text-[11px] font-semibold"
          style={{ color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}
        >
          +18°C
        </span>
        <span className="text-[10px] font-medium text-center leading-tight" style={{ color: "var(--text-secondary)" }}>
          {t.thermalIndex}
        </span>
      </aside>

      {/* BOTTOM ROW: Control Dock + Onboarding Hint Pill */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Bottom-Left Control Dock */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
          {/* Cam 1 | Cam 2 | Cam 3 */}
          <div className="hud-glass rounded-full p-1.5 flex items-center gap-1">
            {CAMERA_PRESETS.map((cam, i) => {
              const active = activeCamera === cam.id;
              return (
                <React.Fragment key={cam.id}>
                  <button
                    type="button"
                    onClick={() => setActiveCamera(cam.id)}
                    aria-pressed={active}
                    className="rounded-full px-3.5 py-1.5 text-[13px] cursor-pointer transition-colors"
                    style={{
                      background: active ? "var(--surface-pill-active)" : "transparent",
                      color: active ? "var(--text-primary)" : "var(--text-secondary)",
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    {cam.label[lang]}
                  </button>
                  {i === 1 && (
                    <div className="h-3.5 w-px" style={{ background: "var(--border-divider)" }} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* < Zone X / 4 > Stepper */}
          <div className="hud-glass rounded-full px-3 py-2 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => stepZone(-1)}
              aria-label="Previous zone"
              className="p-0.5 cursor-pointer hover:opacity-75"
              style={{ color: "var(--text-secondary)" }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleZone(selectedZone.id)}
              className="text-[13px] font-semibold cursor-pointer flex items-center gap-2"
              style={{ color: "var(--text-primary)" }}
              title={selectedZone.description[lang]}
            >
              <span>
                {t.zone} {selectedZoneIndex + 1} / {ZONES.length}
              </span>
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: selectedZoneActive
                    ? colorBlindScale
                      ? "#3b82f6"
                      : "var(--accent-cool)"
                    : colorBlindScale
                      ? "#f97316"
                      : "var(--accent-heat)",
                }}
              />
            </button>
            <button
              type="button"
              onClick={() => stepZone(1)}
              aria-label="Next zone"
              className="p-0.5 cursor-pointer hover:opacity-75"
              style={{ color: "var(--text-secondary)" }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* - / + Zoom Pill */}
          <div className="hud-glass rounded-full px-3.5 py-2 flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => triggerZoom(-1)}
              aria-label="Zoom out"
              className="cursor-pointer hover:opacity-70"
              style={{ color: "var(--text-primary)" }}
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => triggerZoom(1)}
              aria-label="Zoom in"
              className="cursor-pointer hover:opacity-70"
              style={{ color: "var(--text-primary)" }}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Bottom-Right Subtle Onboarding Hint Pill */}
        <AnimatePresence>
          {!hasInteracted && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: 0.35 }}
              className="pointer-events-auto hud-glass rounded-full px-3.5 py-2 hidden md:flex items-center gap-2 text-[12px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              <Compass className="h-3.5 w-3.5" style={{ color: "var(--accent-cool)" }} />
              <span>{t.hint}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
