"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useThermo } from "@/context/ThermoContext";
import { COPY } from "@/data/thermoData";

export function AccessibilityPopover() {
  const {
    a11yOpen,
    lang,
    reduceMotion,
    setReduceMotion,
    colorBlindScale,
    setColorBlindScale,
  } = useThermo();

  const t = COPY[lang];

  return (
    <AnimatePresence>
      {a11yOpen && (
        <motion.div
          role="dialog"
          aria-label={t.a11yTitle}
          initial={reduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="fixed right-5 sm:right-7 top-[128px] z-30 w-[330px] sm:w-[356px] hud-glass rounded-[20px] p-5 flex flex-col gap-4"
        >
          <h2 className="text-[16px] font-bold" style={{ color: "var(--text-primary)" }}>
            {t.a11yTitle}
          </h2>

          {/* Reduce Motion Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
                {t.reduceMotion}
              </span>
              <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                {t.reduceMotionDesc}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={reduceMotion}
              onClick={() => setReduceMotion(!reduceMotion)}
              className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors"
              style={{
                background: reduceMotion ? "var(--accent-cool)" : "var(--surface-glass-subtle)",
                border: "1px solid var(--border-divider)",
              }}
            >
              <span
                className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                  reduceMotion ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="h-px w-full" style={{ background: "var(--border-divider)" }} />

          {/* Thermal Color Scale */}
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
              {t.thermalScale}
            </span>
            <div
              className="grid grid-cols-2 gap-1 rounded-xl p-1"
              style={{ background: "var(--surface-glass-subtle)" }}
            >
              <button
                type="button"
                onClick={() => setColorBlindScale(false)}
                aria-pressed={!colorBlindScale}
                className="rounded-lg py-1.5 text-[12px] cursor-pointer transition-colors"
                style={{
                  background: !colorBlindScale ? "var(--surface-pill-active)" : "transparent",
                  color: !colorBlindScale ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: !colorBlindScale ? 600 : 500,
                }}
              >
                {t.scaleStandard}
              </button>
              <button
                type="button"
                onClick={() => setColorBlindScale(true)}
                aria-pressed={colorBlindScale}
                className="rounded-lg py-1.5 text-[12px] cursor-pointer transition-colors"
                style={{
                  background: colorBlindScale ? "var(--surface-pill-active)" : "transparent",
                  color: colorBlindScale ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: colorBlindScale ? 600 : 500,
                }}
              >
                {t.scaleColorBlind}
              </button>
            </div>
            <div
              className="h-2.5 w-full rounded-full"
              style={{
                background: colorBlindScale
                  ? "linear-gradient(90deg, #3b82f6 0%, #facc15 50%, #f97316 100%)"
                  : "linear-gradient(90deg, #34c38f 0%, #f3cc9e 50%, #ec5e45 100%)",
              }}
            />
            <div className="flex justify-between text-[10px]" style={{ color: "var(--text-secondary)" }}>
              <span>{t.coolLegend}</span>
              <span>{t.hotLegend}</span>
            </div>
          </div>

          <div className="h-px w-full" style={{ background: "var(--border-divider)" }} />

          {/* Keyboard Navigation */}
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
              {t.keyboardNav}
            </span>
            {[
              ["1 · 2 · 3", t.kbCam],
              ["← / →", t.kbZone],
              ["T", t.kbMode],
              ["L", t.kbLang],
              ["P", t.uxProcess],
            ].map(([keys, label]) => (
              <div key={keys} className="flex items-center justify-between text-[12px]">
                <span style={{ color: "var(--text-secondary)" }}>{label}</span>
                <kbd
                  className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                  style={{
                    background: "var(--surface-glass-subtle)",
                    border: "1px solid var(--border-divider)",
                    color: "var(--text-primary)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {keys}
                </kbd>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
