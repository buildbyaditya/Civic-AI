"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { ThumbsUp, ArrowRight, ShieldCheck, Wind, ExternalLink } from "lucide-react";
import { useCivic } from "@/lib/store";
import { DOMAIN_META, getNaqiBandMeta, type CivicReport, type DomainId } from "@/data/civic-data";
import {
  GoogleCivicMap,
  type GeocodedLocationPayload,
  type MapMarkerPin,
} from "@/components/maps/GoogleCivicMap";

interface PinAirSnapshot {
  naqi: number;
  category: string;
  pm25: number;
  windSpeedKmh: number;
  windDir: string;
  tempC: number;
  source: string;
}

export default function LiveMapPage() {
  const { selectedCity, reports, confirmReport, getAuthHeaders } = useCivic();
  const [domainFilter, setDomainFilter] = useState<DomainId | "all">("all");
  const [activeReportId, setActiveReportId] = useState<string>(reports[0]?.id ?? "");
  const [pinLat, setPinLat] = useState(selectedCity.lat);
  const [pinLng, setPinLng] = useState(selectedCity.lng);
  const [pinAddress, setPinAddress] = useState(selectedCity.ward);
  const [pinAir, setPinAir] = useState<PinAirSnapshot | null>(null);

  const visibleReports = useMemo(
    () => reports.filter((r) => domainFilter === "all" || r.domain === domainFilter),
    [reports, domainFilter]
  );

  const activeReport: CivicReport | null = useMemo(
    () =>
      visibleReports.find((r) => r.id === activeReportId) ??
      reports.find((r) => r.id === activeReportId) ??
      visibleReports[0] ??
      null,
    [visibleReports, reports, activeReportId]
  );

  const mapMarkers: MapMarkerPin[] = useMemo(
    () =>
      visibleReports.map((r) => ({
        id: r.id,
        lat: r.lat,
        lng: r.lng,
        title: `${r.id}: ${r.categoryLabel}`,
        subtitle: r.address,
        severity: r.severity,
        selected: activeReport?.id === r.id,
      })),
    [visibleReports, activeReport]
  );

  const handlePinLocationChange = useCallback(async (loc: GeocodedLocationPayload) => {
    setPinLat(loc.lat);
    setPinLng(loc.lng);
    setPinAddress(loc.streetAddress || loc.formattedAddress);

    try {
      const resp = await fetch(`/api/v1/aqi/current?lat=${loc.lat}&lng=${loc.lng}`, {
        headers: getAuthHeaders(),
      });
      if (resp.ok) {
        const d = (await resp.json()) as PinAirSnapshot;
        setPinAir(d);
      }
    } catch {
      // Keep default snapshot
    }
  }, [getAuthHeaders]);

  const currentNaqi = pinAir?.naqi ?? selectedCity.naqi;
  const currentWind = pinAir?.windSpeedKmh ?? selectedCity.windSpeedKmh;
  const currentWindDir = pinAir?.windDir ?? selectedCity.windDir;
  const currentTemp = pinAir?.tempC ?? selectedCity.tempC;
  const band = getNaqiBandMeta(currentNaqi);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E5E2DA] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#141413] sm:text-4xl">
            Live Google Map &amp; air overlay
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            {pinAddress} · NAQI{" "}
            <strong style={{ color: band.color }}>
              {currentNaqi} ({band.label})
            </strong>
            <span className="ml-2 inline-flex items-center gap-1 text-xs text-[#78716C]">
              <Wind className="h-3.5 w-3.5" />
              {currentWind} km/h {currentWindDir} · {currentTemp}°C
            </span>
          </p>
        </div>

        <Link
          href="/report"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
        >
          <span>Report at this pin</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Structured Domain Filter Grid (Zero Horizontal Scroll / Zero Clipping) */}
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
        <button
          type="button"
          onClick={() => setDomainFilter("all")}
          className={`col-span-2 min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors sm:col-span-1 ${
            domainFilter === "all"
              ? "border-[#141413] bg-[#141413] text-white"
              : "border-[#E5E2DA] bg-white text-[#44403C] hover:border-[#141413]"
          }`}
        >
          All Issues ({reports.length})
        </button>
        {(Object.keys(DOMAIN_META) as DomainId[]).map((dom) => (
          <button
            key={dom}
            type="button"
            onClick={() => setDomainFilter(dom)}
            className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition-colors sm:px-3.5 ${
              domainFilter === dom
                ? "border-[#141413] bg-[#141413] text-white"
                : "border-[#E5E2DA] bg-white text-[#44403C] hover:border-[#141413]"
            }`}
          >
            <span className="truncate">{DOMAIN_META[dom].label}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* Real Google Maps Platform Canvas with Places Autocomplete, GPS Lock & AQI Tile Layer */}
        <div className="lg:col-span-8">
          <GoogleCivicMap
            lat={pinLat}
            lng={pinLng}
            zoom={14}
            heightClass="h-[340px] sm:h-[460px]"
            markers={mapMarkers}
            interactivePin
            showSearch
            showAqiLayerToggle
            onLocationChange={handlePinLocationChange}
            onMarkerSelect={(id) => {
              setActiveReportId(id);
              const found = reports.find((r) => r.id === id);
              if (found) {
                setPinLat(found.lat);
                setPinLng(found.lng);
                setPinAddress(found.address);
              }
            }}
          />
        </div>

        {/* Selected Case Detail + Ward Air Telemetry (Evenly Filled Column) */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {activeReport ? (
            <div className="civic-surface flex flex-col gap-4 rounded-2xl p-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#78716C]">
                  <span className="tabular-nums font-bold text-[#141413]">{activeReport.id}</span>
                  <span>{DOMAIN_META[activeReport.domain].label}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#141413]">
                  {activeReport.categoryLabel}
                </h2>
                <p className="text-xs leading-relaxed text-[#44403C]">{activeReport.aiSummary}</p>
                <div className="space-y-1.5 border-y border-[#E5E2DA] py-3 text-xs text-[#57534E]">
                  <div>
                    <strong className="text-[#141413]">Location:</strong> {activeReport.address}
                  </div>
                  <div className="tabular-nums">
                    <strong className="text-[#141413]">Coordinates:</strong>{" "}
                    {activeReport.lat.toFixed(5)}° N, {activeReport.lng.toFixed(5)}° E
                  </div>
                  <div>
                    <strong className="text-[#141413]">Authority:</strong> {activeReport.authority}
                  </div>
                  <div>
                    <strong className="text-[#141413]">Context:</strong> NAQI{" "}
                    {activeReport.naqiAtCapture} · {activeReport.slaTargetHours}h SLA
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-[#15803D]">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>
                      {activeReport.facesBlurred} faces &amp; {activeReport.platesBlurred} plates blurred
                    </span>
                  </span>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeReport.lat},${activeReport.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#0F4C81] hover:underline"
                  >
                    <span>Directions</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => confirmReport(activeReport.id)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E2DA] bg-[#F6F5F0] text-xs font-semibold text-[#141413] hover:border-[#141413]"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>Still there ({activeReport.confirmations})</span>
                </button>
                <Link
                  href={`/solve?tab=municipal&report=${activeReport.id}`}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] text-xs font-semibold text-white hover:bg-[#292524]"
                >
                  <span>Escalate or draft RTI</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="civic-surface rounded-2xl p-5 text-xs text-[#78716C]">
              No active issues in this filter category right now. Switch back to All or report a new issue.
            </div>
          )}

          {/* Balanced Ward Air & Pin Summary Card */}
          <div className="civic-surface flex flex-1 flex-col justify-between gap-3 rounded-2xl p-5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#78716C]">Pinned ward air</span>
              <span className="tabular-nums font-bold" style={{ color: band.color }}>
                NAQI {currentNaqi} · {band.label}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 border-y border-[#E5E2DA] py-3">
              <div>
                <div className="text-[11px] text-[#78716C]">Wind &amp; temp</div>
                <div className="mt-0.5 tabular-nums font-semibold text-[#141413]">
                  {currentWind} km/h {currentWindDir} · {currentTemp}°C
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#78716C]">Visible ward pins</div>
                <div className="mt-0.5 tabular-nums font-semibold text-[#141413]">
                  {visibleReports.length} of {reports.length} cases
                </div>
              </div>
            </div>
            <div className="truncate text-[11px] text-[#57534E]">
              {pinAddress}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
