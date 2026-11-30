"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Camera,
  ArrowRight,
  MapPin,
  Wind,
  Clock,
  Check,
  ThumbsUp,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Droplets,
  Trash2,
  TreePine,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useCivic } from "@/lib/store";
import { DOMAIN_META, getNaqiBandMeta, type CityAqiProfile, type DomainId } from "@/data/civic-data";
import { AnimeAqiReadout, QuietReveal } from "@/components/motion/GenjutsuMotion";

const DOMAIN_ICONS: Record<DomainId, React.ComponentType<{ className?: string }>> = {
  water_drainage: Droplets,
  waste_cleanliness: Trash2,
  air_quality_emissions: Wind,
  environment_climate: TreePine,
  civic_sense_hygiene: ShieldCheck,
  civic_infrastructure: Wrench,
};

export default function HomePage() {
  const {
    locale,
    selectedCity,
    setSelectedCityId,
    cities,
    reports,
    confirmReport,
    completedActions,
    toggleActionItem,
    getAuthHeaders,
  } = useCivic();

  const [stepsExpanded, setStepsExpanded] = useState(true);
  const [gpsCityOverride, setGpsCityOverride] = useState<CityAqiProfile | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const activeAir = gpsCityOverride ?? selectedCity;

  const handleUseMyGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        try {
          const authHeaders = getAuthHeaders();
          const [aqResp, geoResp] = await Promise.all([
            fetch(`/api/v1/aqi/current?lat=${lat}&lng=${lng}`, { headers: authHeaders }),
            fetch(`/api/v1/maps/reverse-geocode?lat=${lat}&lng=${lng}`, { headers: authHeaders }),
          ]);
          const aq = aqResp.ok
            ? ((await aqResp.json()) as Partial<CityAqiProfile> & { source?: string })
            : null;
          const geo = geoResp.ok
            ? ((await geoResp.json()) as {
                city?: string;
                streetAddress?: string;
                wardOrLocality?: string;
              })
            : null;
          if (aq) {
            setGpsCityOverride({
              ...selectedCity,
              ...aq,
              city: geo?.city || aq.city || selectedCity.city,
              ward: geo?.streetAddress || geo?.wardOrLocality || `${lat}° N, ${lng}° E`,
              nearestCpcbStation:
                aq.source === "google_air_quality_weather_api"
                  ? "Google Air Quality API (500m)"
                  : aq.source === "open_meteo_live"
                  ? "Live GPS Coordinate Telemetry"
                  : selectedCity.nearestCpcbStation,
            });
          }
        } finally {
          setGpsLoading(false);
        }
      },
      () => setGpsLoading(false),
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const band = getNaqiBandMeta(activeAir.naqi);
  const whoMultiplier = Number((activeAir.pm25 / 15).toFixed(1));
  const pollutants = [
    { key: "PM2.5", value: activeAir.pm25, max: 250, unit: "ug/m3" },
    { key: "PM10", value: activeAir.pm10, max: 430, unit: "ug/m3" },
    { key: "NO2", value: activeAir.no2, max: 180, unit: "ug/m3" },
    { key: "SO2", value: activeAir.so2, max: 80, unit: "ug/m3" },
    { key: "CO", value: activeAir.co, max: 4, unit: "mg/m3" },
    { key: "O3", value: activeAir.o3, max: 168, unit: "ug/m3" },
    { key: "NH3", value: activeAir.nh3, max: 200, unit: "ug/m3" },
  ];

  const nearbyReports = reports.slice(0, 4);

  return (
    <div className="space-y-8 sm:space-y-12">
      {/* EDITORIAL OPENING HEADER (NO DARK GRADIENT BOXES) */}
      <section className="space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end">
          <div className="space-y-3 lg:col-span-8">
            <h1 className="font-editorial text-4xl leading-[1.06] text-[#141413] sm:text-5xl lg:text-6xl">
              {locale === "hi"
                ? `${activeAir.city} की हवा और सड़कों के लिए एक आसान नागरिक मंच।`
                : `Cleaner streets and breathable air for ${activeAir.city}.`}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#44403C] sm:text-base">
              Snap a photo or speak live to report water leaks, blocked drainage, dirty water,
              waste piles, open burning, or potholes. Coordinates and municipal routing fill
              automatically alongside practical air, water, and climate guides.
            </p>
          </div>

          {/* Primary Actions — Full-Width Friendly on Mobile, Grid-Aligned on Desktop */}
          <div className="flex flex-col gap-2.5 sm:flex-row lg:col-span-4 lg:justify-end">
            <Link
              href="/report"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#141413] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#292524]"
            >
              <Camera className="h-4 w-4 shrink-0" />
              <span>Take a photo</span>
            </Link>
            <Link
              href="/solve"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#CFCBC0] bg-white px-5 py-3 text-sm font-semibold text-[#141413] transition-colors hover:border-[#141413]"
            >
              <span>Action guides</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        </div>

        {/* City Selector Grid — Symmetrical 2-col on mobile, single row on desktop (zero horizontal scroll) */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={handleUseMyGps}
            disabled={gpsLoading}
            className={`col-span-2 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-colors sm:col-span-1 sm:w-auto ${
              gpsCityOverride
                ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                : "border-[#CFCBC0] bg-white text-[#141413] hover:border-[#141413]"
            }`}
          >
            <Crosshair className="h-3.5 w-3.5 shrink-0" />
            <span>{gpsLoading ? "Locating..." : gpsCityOverride ? "My GPS (Live)" : "Use My GPS"}</span>
          </button>
          {cities.map((c) => {
            const active = !gpsCityOverride && c.id === selectedCity.id;
            const cBand = getNaqiBandMeta(c.naqi);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setGpsCityOverride(null);
                  setSelectedCityId(c.id);
                }}
                className={`inline-flex min-h-10 items-center justify-between gap-2 rounded-full border px-4 text-xs font-semibold transition-colors sm:justify-center ${
                  active
                    ? "border-[#141413] bg-[#141413] text-white"
                    : "border-[#E5E2DA] bg-white text-[#44403C] hover:border-[#141413]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: active ? "#FFFFFF" : cBand.color }}
                  />
                  <span>{c.city}</span>
                </span>
                <span className={`tabular-nums ${active ? "text-stone-300" : "text-[#78716C]"}`}>
                  {c.naqi}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* CLEAN LIGHT AIR QUALITY REPORT SHEET */}
      <section className="civic-surface rounded-2xl p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-2 border-b border-[#E5E2DA] pb-4 text-xs text-[#78716C] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#141413]">
              <MapPin className="h-3.5 w-3.5 text-[#78716C]" />
              {activeAir.ward}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wind className="h-3.5 w-3.5" />
              {activeAir.windSpeedKmh} km/h {activeAir.windDir} · {activeAir.tempC}°C
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {activeAir.grapStage > 0 && (
              <span className="font-semibold text-[#B91C1C]">
                GRAP Stage {activeAir.grapStage} active
              </span>
            )}
            <span>Station: {activeAir.nearestCpcbStation}</span>
          </div>
        </div>

        <div className="mt-6">
          <AnimeAqiReadout
            naqi={activeAir.naqi}
            color={band.color}
            label={band.label}
            whoMultiplier={whoMultiplier}
            pollutants={pollutants}
          />
        </div>

        {/* 24-Hour Safe Ventilation Forecast */}
        <div className="mt-6 border-t border-[#E5E2DA] pt-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs font-medium text-[#44403C]">
              <Clock className="h-3.5 w-3.5 text-[#78716C]" />
              <span>
                Best ventilation window today:{" "}
                <strong className="text-[#141413]">{activeAir.bestVentilationWindow}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStepsExpanded((v) => !v)}
              className="inline-flex items-center gap-1 self-start text-xs font-semibold text-[#0F4C81] hover:underline sm:self-auto"
            >
              <span>{stepsExpanded ? "Hide protection steps" : "What to do today"}</span>
              {stepsExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-3">
            {activeAir.hourlyForecast.map((slot) => {
              const pct = Math.min(100, Math.round((slot.aqi / 450) * 100));
              const slotMeta = getNaqiBandMeta(slot.aqi);
              return (
                <div key={slot.hour} className="flex flex-col items-center gap-1.5">
                  <span className="tabular-nums text-[11px] font-semibold text-[#141413]">
                    {slot.aqi}
                  </span>
                  <div className="flex h-12 w-full items-end rounded bg-[#F6F5F0] p-0.5">
                    <div
                      className="w-full rounded-sm transition-all duration-500"
                      style={{ height: `${pct}%`, backgroundColor: slotMeta.color }}
                    />
                  </div>
                  <span className="tabular-nums text-[10px] text-[#78716C]">{slot.hour}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Inline Checkable Today's Health Steps */}
        {stepsExpanded && (
          <div className="mt-6 border-t border-[#E5E2DA] pt-5">
            <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
              <h2 className="font-display text-base font-bold text-[#141413]">
                Recommended steps for today ({band.label} air)
              </h2>
              <Link href="/solve" className="text-xs font-semibold text-[#0F4C81] hover:underline">
                Full AQI &amp; DIY filter guide
              </Link>
            </div>
            <p className="mt-1 text-xs text-[#78716C]">{band.summary}</p>
            <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3 md:items-stretch">
              {band.actions.map((step, idx) => {
                const key = `home-aqi-${selectedCity.id}-${idx}`;
                const done = Boolean(completedActions[key]);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleActionItem(key)}
                    className={`flex h-full min-h-12 items-start gap-3 rounded-xl border p-3.5 text-left text-xs leading-relaxed transition-colors ${
                      done
                        ? "border-[#15803D]/30 bg-[#F4F9F5] text-[#78716C] line-through"
                        : "border-[#E5E2DA] bg-[#FAFAF8] text-[#141413] hover:bg-white"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        done
                          ? "border-[#15803D] bg-[#15803D] text-white"
                          : "border-[#CFCBC0] bg-white"
                      }`}
                    >
                      {done && <Check className="h-3 w-3" />}
                    </span>
                    <span>{step}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* WHAT YOU CAN REPORT — CLEAN ARCHITECTURAL LIST (ZERO RAINBOW CARDS) */}
      <QuietReveal>
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#141413]">
                Report any civic or environmental issue
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                Just take one photo — GPS coordinates, address, and category fill automatically. Faces and plates are blurred.
              </p>
            </div>
            <Link href="/report" className="text-sm font-semibold text-[#0F4C81] hover:underline">
              Open camera now
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[#E5E2DA] bg-[#E5E2DA] sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(DOMAIN_META) as DomainId[]).map((domainId, idx) => {
              const meta = DOMAIN_META[domainId];
              const Icon = DOMAIN_ICONS[domainId];
              return (
                <Link
                  key={domainId}
                  href={`/report?domain=${domainId}`}
                  className="flex flex-col justify-between bg-white p-5 transition-colors hover:bg-[#FAFAF8]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums text-xs font-semibold text-[#78716C]">
                        0{idx + 1}
                      </span>
                      <Icon className="h-4 w-4 text-[#44403C]" />
                    </div>
                    <h3 className="font-display mt-2.5 text-base font-bold text-[#141413]">
                      {locale === "hi" ? meta.labelHi : meta.label}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                      {meta.summary}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C81]">
                    <span>Report</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </QuietReveal>

      {/* ACTIVE WARD REPORTS — CLEAN EDITORIAL LIST */}
      <QuietReveal>
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#141413]">
                Active reports in {selectedCity.ward}
              </h2>
              <p className="mt-1 text-sm text-[#78716C]">
                Confirm issues that are still unresolved to raise ward priority without creating duplicate tickets.
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm font-semibold">
              <Link href="/map" className="text-[#0F4C81] hover:underline">
                View map
              </Link>
              <Link href="/municipality" className="text-[#141413] hover:underline">
                Civic AI Sarthi
              </Link>
            </div>
          </div>

          <div className="divide-y divide-[#E5E2DA] overflow-hidden rounded-2xl border border-[#E5E2DA] bg-white">
            {nearbyReports.map((rep) => {
              const dMeta = DOMAIN_META[rep.domain];
              return (
                <div
                  key={rep.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="tabular-nums font-semibold text-[#141413]">{rep.id}</span>
                      <span className="text-[#CFCBC0]">·</span>
                      <span className="font-medium text-[#57534E]">{dMeta.label}</span>
                      <span className="text-[#CFCBC0]">·</span>
                      <span className="capitalize text-[#78716C]">
                        {rep.status.replace("_", " ")}
                      </span>
                      {rep.slaBreached && (
                        <>
                          <span className="text-[#CFCBC0]">·</span>
                          <span className="font-semibold text-[#B91C1C]">SLA overdue</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#141413]">
                      {rep.categoryLabel}
                    </h3>
                    <p className="max-w-2xl text-xs leading-relaxed text-[#57534E]">
                      {rep.aiSummary}
                    </p>
                    <div className="text-xs text-[#78716C]">
                      {rep.address} · {rep.authority}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => confirmReport(rep.id)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-[#F6F5F0] px-3.5 text-xs font-semibold text-[#141413] hover:border-[#141413]"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span className="tabular-nums">Still there ({rep.confirmations})</span>
                    </button>
                    {rep.slaBreached && (
                      <Link
                        href={`/solve?tab=municipal&report=${rep.id}`}
                        className="inline-flex min-h-10 items-center rounded-lg bg-[#141413] px-3.5 text-xs font-semibold text-white"
                      >
                        Escalate
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </QuietReveal>
    </div>
  );
}
