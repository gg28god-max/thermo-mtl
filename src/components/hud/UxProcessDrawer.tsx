"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useThermo } from "@/context/ThermoContext";
import { COPY } from "@/data/thermoData";

export function UxProcessDrawer() {
  const { uxDrawerOpen, setUxDrawerOpen, lang } = useThermo();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const t = COPY[lang];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (uxDrawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!uxDrawerOpen && dialog.open) {
      dialog.close();
    }
  }, [uxDrawerOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ux-drawer-title"
      className="ux-drawer-dialog"
      onCancel={(e) => {
        e.preventDefault();
        setUxDrawerOpen(false);
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          setUxDrawerOpen(false);
        }
      }}
    >
      <div className="flex h-full w-full justify-end p-4 sm:p-6 pointer-events-none">
        <section
          className="hud-glass pointer-events-auto h-full w-full max-w-[420px] rounded-[22px] p-6 flex flex-col gap-4 overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <span
                className="w-fit rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.06em]"
                style={{
                  background: "var(--accent-cool-soft)",
                  color: "var(--accent-cool-text)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {t.etsBadge}
              </span>
              <h2
                id="ux-drawer-title"
                className="text-[22px] font-bold tracking-[-0.02em]"
                style={{ color: "var(--text-primary)" }}
              >
                {t.drawerTitle}
              </h2>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => setUxDrawerOpen(false)}
              aria-label="Close UX Process drawer"
              className="rounded-full p-2 cursor-pointer transition-opacity hover:opacity-80"
              style={{
                background: "var(--surface-glass-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Key Metric Chips */}
          <div className="grid grid-cols-3 gap-2">
            <div
              className="rounded-xl px-3 py-2.5 flex flex-col"
              style={{ background: "var(--accent-heat-soft)" }}
            >
              <span
                className="text-[15px] font-bold"
                style={{ color: "var(--accent-heat-text)", fontFamily: "var(--font-mono)" }}
              >
                +12°C
              </span>
              <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                {t.metricContrast}
              </span>
            </div>
            <div
              className="rounded-xl px-3 py-2.5 flex flex-col"
              style={{ background: "var(--accent-cool-soft)" }}
            >
              <span
                className="text-[15px] font-bold"
                style={{ color: "var(--accent-cool-text)", fontFamily: "var(--font-mono)" }}
              >
                4 Zones
              </span>
              <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                {t.metricZones}
              </span>
            </div>
            <div
              className="rounded-xl px-3 py-2.5 flex flex-col"
              style={{ background: "var(--surface-glass-subtle)" }}
            >
              <span
                className="text-[15px] font-bold"
                style={{ color: "var(--text-primary)", fontFamily: "var(--font-mono)" }}
              >
                EN / FR
              </span>
              <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                {t.metricLang}
              </span>
            </div>
          </div>

          <div className="h-px w-full" style={{ background: "var(--border-divider)" }} />

          {/* 4 Case Study Steps */}
          <div className="flex flex-col gap-3">
            {t.caseSteps.map((step) => (
              <article
                key={step.title}
                className="rounded-xl p-4 flex flex-col gap-1.5"
                style={{
                  background: "var(--surface-glass-subtle)",
                  border: "1px solid var(--border-divider)",
                }}
              >
                <h3 className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
                  {step.title}
                </h3>
                <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {step.body}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </dialog>
  );
}
