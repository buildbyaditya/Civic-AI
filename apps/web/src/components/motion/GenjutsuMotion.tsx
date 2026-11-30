"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { animate, stagger } from "animejs";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * QuietScrollReveal: Restrained GSAP ScrollTrigger entrance (no bounce, no gimmick).
 */
export function QuietReveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          delay,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 94%", once: true },
        }
      );
    }, ref);

    return () => ctx.revert();
  }, [delay]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * AnimeAqiNumber: Crisp editorial anime.js animated counter + clean horizontal scale bar
 * (light surface, zero glowing neon rings).
 */
export function AnimeAqiReadout({
  naqi,
  color,
  label,
  whoMultiplier,
  pollutants,
}: {
  naqi: number;
  color: string;
  label: string;
  whoMultiplier: number;
  pollutants: { key: string; value: number; max: number; unit: string }[];
}) {
  const numRef = useRef<HTMLSpanElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<HTMLDivElement>(null);

  const scalePct = Math.min(100, Math.max(4, Math.round((naqi / 500) * 100)));

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (numRef.current) {
      if (reduced) {
        numRef.current.textContent = String(naqi);
      } else {
        const obj = { val: 0 };
        animate(obj, {
          val: naqi,
          duration: 780,
          ease: "outExpo",
          onUpdate: () => {
            if (numRef.current) numRef.current.textContent = String(Math.round(obj.val));
          },
        });
      }
    }

    if (meterRef.current) {
      if (reduced) {
        meterRef.current.style.width = `${scalePct}%`;
      } else {
        meterRef.current.style.width = "0%";
        animate(meterRef.current, {
          width: `${scalePct}%`,
          duration: 820,
          ease: "outQuart",
        });
      }
    }

    if (barsRef.current) {
      const fills = barsRef.current.querySelectorAll<HTMLElement>("[data-pollutant-bar]");
      if (reduced) {
        fills.forEach((f) => {
          f.style.width = `${f.dataset.pct ?? "0"}%`;
        });
      } else {
        fills.forEach((f) => {
          f.style.width = "0%";
        });
        animate(fills, {
          width: (el: unknown) => `${(el as HTMLElement).dataset.pct ?? "0"}%`,
          delay: stagger(45, { start: 120 }),
          duration: 640,
          ease: "outQuart",
        });
      }
    }
  }, [naqi, scalePct, pollutants]);

  return (
    <div className="space-y-6">
      {/* Main Figure + Clean Linear AQI Spectrum */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#78716C]">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
            <span>National Air Quality Index (NAQI)</span>
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            <span
              ref={numRef}
              className="font-display tabular-nums text-6xl leading-none font-extrabold text-[#141413] sm:text-7xl"
            >
              {naqi}
            </span>
            <span className="font-display text-xl font-bold" style={{ color }}>
              {label}
            </span>
          </div>
        </div>

        <div className="sm:text-right">
          <div className="tabular-nums text-sm font-semibold text-[#141413]">
            {whoMultiplier}x WHO 24-hour PM2.5 guideline
          </div>
          <div className="text-xs text-[#78716C]">
            WHO safe limit: 15 ug/m3 · India NAAQS: 60 ug/m3
          </div>
        </div>
      </div>

      {/* Minimal Linear AQI Bar */}
      <div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEDE6]">
          <div
            ref={meterRef}
            className="h-full rounded-full"
            style={{ width: "0%", backgroundColor: color }}
          />
        </div>
        <div className="mt-1.5 flex justify-between tabular-nums text-[11px] text-[#78716C]">
          <span>0 Good</span>
          <span className="hidden sm:inline">100 Satisfactory</span>
          <span>200 Moderate</span>
          <span className="hidden sm:inline">300 Poor</span>
          <span>500 Severe</span>
        </div>
      </div>

      {/* Clean Hairline Pollutant Table Grid */}
      <div
        ref={barsRef}
        className="grid grid-cols-2 gap-3 border-t border-[#E5E2DA] pt-5 sm:grid-cols-4 lg:grid-cols-7"
      >
        {pollutants.map((p) => {
          const pct = Math.min(100, Math.max(6, Math.round((p.value / p.max) * 100)));
          const barCol = pct > 72 ? "#B91C1C" : pct > 45 ? "#B45309" : "#15803D";
          return (
            <div key={p.key} className="space-y-1.5 last:col-span-2 sm:last:col-span-2 lg:last:col-span-1">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-medium text-[#78716C]">{p.key}</span>
                <span className="tabular-nums font-semibold text-[#141413]">
                  {p.value}
                  <span className="ml-0.5 text-[10px] font-normal text-[#78716C]">{p.unit}</span>
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[#EFEDE6]">
                <div
                  data-pollutant-bar="true"
                  data-pct={pct}
                  className="h-full rounded-full"
                  style={{ width: "0%", backgroundColor: barCol }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * PhotoScanOverlay: Clean anime.js optical sweep + privacy blur shields over captured photo.
 */
export function PhotoScanOverlay({
  scanning,
  redacted,
  zones,
}: {
  scanning: boolean;
  redacted: boolean;
  zones: { xPct: number; yPct: number; wPct: number; hPct: number; label: string }[];
}) {
  const beamRef = useRef<HTMLDivElement>(null);
  const zonesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scanning || !beamRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const anim = animate(beamRef.current, {
      top: ["0%", "84%", "0%"],
      duration: 1200,
      loop: true,
      ease: "inOutSine",
    });
    return () => {
      anim.pause();
    };
  }, [scanning]);

  useEffect(() => {
    if (!redacted || !zonesRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const items = zonesRef.current.querySelectorAll("[data-redact-box]");
    animate(items, {
      scale: [0.9, 1],
      opacity: [0, 1],
      delay: stagger(80),
      duration: 380,
      ease: "outQuart",
    });
  }, [redacted, zones]);

  return (
    <>
      {scanning && (
        <div
          ref={beamRef}
          className="scan-beam pointer-events-none absolute inset-x-0 top-0 h-14"
        />
      )}
      {redacted && (
        <div ref={zonesRef} className="pointer-events-none absolute inset-0">
          {zones.map((z, i) => (
            <div
              key={i}
              data-redact-box="true"
              style={{
                left: `${z.xPct}%`,
                top: `${z.yPct}%`,
                width: `${z.wPct}%`,
                height: `${z.hPct}%`,
              }}
              className="absolute flex min-h-[26px] min-w-[68px] items-center justify-center overflow-hidden rounded-md border border-dashed border-white/80 bg-[#141413]/70 px-1.5 backdrop-blur-md"
            >
              <span className="whitespace-nowrap text-[9px] leading-none font-semibold text-white">
                {z.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
