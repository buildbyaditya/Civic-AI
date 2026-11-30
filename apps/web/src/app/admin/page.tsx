"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, Sliders, Globe, FileClock, ArrowRight, ExternalLink, Plug, Settings } from "lucide-react";
import { useCivic } from "@/lib/store";

interface IntegrationStatusPayload {
  civicAiLive: { configured: boolean; source: string; label: string };
  civicAiVision: { configured: boolean; source: string; label: string };
  googleMapsLive: { configured: boolean; label: string };
  locationGeocoding: { configured: boolean; label: string };
  airAndWeather: { configured: boolean; label: string };
}

export default function AdminPortalPage() {
  const { session, signInAsRole, cities, reports, policy, updatePolicy, auditLogs, apiKeys, getAuthHeaders } =
    useCivic();
  const [apiStatus, setApiStatus] = useState<IntegrationStatusPayload | null>(null);

  useEffect(() => {
    fetch("/api/v1/integrations/status", { headers: getAuthHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setApiStatus(d as IntegrationStatusPayload))
      .catch(() => null);
  }, [getAuthHeaders]);

  if (session?.role !== "admin") {
    return (
      <div className="civic-surface mx-auto max-w-lg rounded-2xl p-6 text-center sm:p-8">
        <Shield className="mx-auto h-8 w-8 text-[#141413]" />
        <h1 className="font-editorial mt-3 text-3xl text-[#141413]">Admin Governance</h1>
        <p className="mt-2 text-sm text-[#57534E]">
          City SLA policies, verified municipal portal directories, and audit logs are restricted to Administrators.
        </p>
        <button
          type="button"
          onClick={() => signInAsRole("admin")}
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] px-5 text-sm font-semibold text-white sm:w-auto"
        >
          <span>Sign in as Admin (Aditya Verma)</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5E2DA] pb-5">
        <h1 className="font-editorial text-3xl text-[#141413] sm:text-4xl">
          Governance, SLAs &amp; audit trail
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Configure municipal response targets across water, drainage, waste, air quality, and infrastructure, and verify connected services.
        </p>
      </div>

      {/* Responsive 2x2 / 4-col Stat Strip */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#E5E2DA] overflow-hidden rounded-2xl border border-[#E5E2DA] bg-white sm:grid-cols-4 sm:divide-y-0">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#78716C]">Active cities</div>
          <div className="font-display tabular-nums mt-1 text-3xl font-bold text-[#141413]">
            {cities.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#78716C]">Tracked cases</div>
          <div className="font-display tabular-nums mt-1 text-3xl font-bold text-[#141413]">
            {reports.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#78716C]">PII redaction</div>
          <div className="font-display tabular-nums mt-1 text-3xl font-bold text-[#15803D]">
            100%
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#78716C]">Audit events</div>
          <div className="font-display tabular-nums mt-1 text-3xl font-bold text-[#141413]">
            {auditLogs.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Policies */}
        <div className="civic-surface flex flex-col justify-between space-y-5 rounded-2xl p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[#E5E2DA] pb-3">
            <Sliders className="h-4 w-4 text-[#141413]" />
            <h2 className="font-display text-base font-bold text-[#141413]">
              SLA &amp; safety controls
            </h2>
          </div>

          <div className="space-y-4 text-xs">
            <label className="block space-y-1.5">
              <div className="flex justify-between font-medium text-[#44403C]">
                <span>Open burning SLA (GRAP)</span>
                <span className="tabular-nums font-bold text-[#B91C1C]">
                  {policy.burningGrapSlaHours}h
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                value={policy.burningGrapSlaHours}
                onChange={(e) => updatePolicy({ burningGrapSlaHours: Number(e.target.value) })}
                className="w-full accent-[#141413]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between font-medium text-[#44403C]">
                <span>Water leakage &amp; sewage SLA</span>
                <span className="tabular-nums font-bold text-[#0F4C81]">
                  {policy.waterDrainageSlaHours}h
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={24}
                step={2}
                value={policy.waterDrainageSlaHours}
                onChange={(e) => updatePolicy({ waterDrainageSlaHours: Number(e.target.value) })}
                className="w-full accent-[#141413]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between font-medium text-[#44403C]">
                <span>Garbage / GVP SLA</span>
                <span className="tabular-nums font-bold text-[#141413]">
                  {policy.wasteGvpSlaHours}h
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={48}
                step={6}
                value={policy.wasteGvpSlaHours}
                onChange={(e) => updatePolicy({ wasteGvpSlaHours: Number(e.target.value) })}
                className="w-full accent-[#141413]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between font-medium text-[#44403C]">
                <span>Pothole / road repair SLA</span>
                <span className="tabular-nums font-bold text-[#141413]">
                  {policy.potholeSlaHours}h
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={96}
                step={12}
                value={policy.potholeSlaHours}
                onChange={(e) => updatePolicy({ potholeSlaHours: Number(e.target.value) })}
                className="w-full accent-[#141413]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between font-medium text-[#44403C]">
                <span>Civic AI human-review threshold</span>
                <span className="tabular-nums font-bold text-[#0F4C81]">
                  {Math.round(policy.aiAutoApproveConfidence * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={95}
                value={Math.round(policy.aiAutoApproveConfidence * 100)}
                onChange={(e) =>
                  updatePolicy({ aiAutoApproveConfidence: Number(e.target.value) / 100 })
                }
                className="w-full accent-[#141413]"
              />
            </label>

            <div className="space-y-2.5 border-t border-[#E5E2DA] pt-4">
              <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3">
                <div>
                  <div className="font-semibold text-[#141413]">Mandatory face &amp; plate blur</div>
                  <div className="text-[11px] text-[#78716C]">Fail-closed redaction on all public views</div>
                </div>
                <input
                  type="checkbox"
                  checked={policy.enforcePiiRedaction}
                  onChange={(e) => updatePolicy({ enforcePiiRedaction: e.target.checked })}
                  className="h-4 w-4 accent-[#15803D]"
                />
              </label>

              <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3">
                <div>
                  <div className="font-semibold text-[#141413]">Anti-vigilantism filter</div>
                  <div className="text-[11px] text-[#78716C]">Prevents naming private individuals</div>
                </div>
                <input
                  type="checkbox"
                  checked={policy.antiVigilantismMode}
                  onChange={(e) => updatePolicy({ antiVigilantismMode: e.target.checked })}
                  className="h-4 w-4 accent-[#15803D]"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Audit Trail */}
        <div className="civic-surface flex flex-col rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E5E2DA] pb-3">
            <div className="flex items-center gap-2">
              <FileClock className="h-4 w-4 text-[#141413]" />
              <h2 className="font-display text-base font-bold text-[#141413]">
                Immutable audit log
              </h2>
            </div>
            <span className="text-xs text-[#78716C]">DPDP 2023 aligned</span>
          </div>

          <div className="mt-2 flex-1 divide-y divide-[#E5E2DA] lg:max-h-[440px] lg:overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-1 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div>
                  <span className="tabular-nums font-semibold text-[#141413]">{log.id}</span>{" "}
                  <span className="text-[#44403C]">{log.actor}</span>{" "}
                  <span className="text-[#78716C]">({log.role})</span>
                  <div className="mt-0.5 text-[#57534E]">{log.action}</div>
                </div>
                <div className="shrink-0 tabular-nums text-[11px] text-[#78716C]">
                  {log.target} · {log.timestamp}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Connected Services Status (Zero Model Names, Zero Raw Env Names) */}
      <section className="civic-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-[#E5E2DA] pb-3.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Plug className="h-4 w-4 text-[#0F4C81]" />
            <h2 className="font-display text-base font-bold text-[#141413]">
              Civic AI &amp; Maps live services
            </h2>
          </div>
          <Link
            href="/settings"
            className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-lg border border-[#E5E2DA] bg-[#F6F5F0] px-3 text-xs font-semibold text-[#141413] hover:border-[#141413] sm:self-auto"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Manage keys in Settings</span>
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: "Civic AI Live",
              detail: "Voice & camera streaming",
              live: Boolean(apiKeys.civicAiApiKey || apiStatus?.civicAiLive.configured),
              fallback: "Configure in Settings",
            },
            {
              label: "Civic AI Vision & Sarthi",
              detail: "Photo auto-fill & operations",
              live: Boolean(apiKeys.civicAiApiKey || apiStatus?.civicAiVision.configured),
              fallback: "Local triage active",
            },
            {
              label: "Live Google Map",
              detail: "Street, satellite & pins",
              live: Boolean(apiKeys.googleMapsJsKey || apiStatus?.googleMapsLive.configured),
              fallback: "Embedded live map active",
            },
            {
              label: "Street & Landmarks",
              detail: "Address & sensitive sites",
              live: Boolean(
                apiKeys.googleMapsServerKey ||
                  apiKeys.googleMapsJsKey ||
                  apiStatus?.locationGeocoding.configured
              ),
              fallback: "Open live geocode active",
            },
            {
              label: "Air & Weather",
              detail: "500m AQI, wind & temp",
              live: Boolean(
                apiKeys.googleMapsServerKey ||
                  apiKeys.googleMapsJsKey ||
                  apiStatus?.airAndWeather.configured
              ),
              fallback: "Open telemetry active",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex flex-col justify-between rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5 text-xs sm:last:col-span-2 lg:last:col-span-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#141413]">{item.label}</span>
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    item.live ? "bg-[#15803D]" : "bg-[#B45309]"
                  }`}
                />
              </div>
              <div className="mt-1 text-[11px] text-[#57534E]">{item.detail}</div>
              <div
                className={`mt-1.5 text-[11px] font-semibold ${
                  item.live ? "text-[#15803D]" : "text-[#78716C]"
                }`}
              >
                {item.live ? "Connected (Live)" : item.fallback}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Directory — Mobile Cards + Desktop Table */}
      <section className="civic-surface overflow-hidden rounded-2xl">
        <div className="flex items-center gap-2 border-b border-[#E5E2DA] bg-[#FAFAF8] px-5 py-4">
          <Globe className="h-4 w-4 text-[#141413]" />
          <h2 className="font-display text-base font-bold text-[#141413]">
            Verified municipal &amp; SPCB directory
          </h2>
        </div>

        {/* Mobile Stacked Cards (<768px) */}
        <div className="divide-y divide-[#E5E2DA] md:hidden">
          {cities.map((c) => (
            <div key={c.id} className="space-y-1.5 p-4 text-xs">
              <div className="flex items-baseline justify-between">
                <span className="font-bold text-[#141413]">{c.city}</span>
                <span className="tabular-nums font-semibold text-[#57534E]">
                  NAQI {c.naqi}
                </span>
              </div>
              <div className="text-[#57534E]">{c.municipalDirectory.ulbName}</div>
              <div className="text-[#78716C]">{c.municipalDirectory.spcbName}</div>
              <div className="flex gap-4 pt-1 font-semibold text-[#0F4C81]">
                <a href={c.municipalDirectory.swachhataPortal} target="_blank" rel="noreferrer">Swachhata</a>
                <a href={c.municipalDirectory.spcbPortal} target="_blank" rel="noreferrer">SPCB</a>
                <a href={c.municipalDirectory.rtiPortal} target="_blank" rel="noreferrer">RTI</a>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (>=768px) */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E2DA] bg-[#F6F5F0] text-[#78716C]">
              <tr>
                <th className="px-5 py-3 font-semibold">City &amp; ward</th>
                <th className="px-5 py-3 font-semibold">ULB &amp; helpline</th>
                <th className="px-5 py-3 font-semibold">SPCB</th>
                <th className="px-5 py-3 font-semibold">Live NAQI</th>
                <th className="px-5 py-3 font-semibold">Portals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E2DA]">
              {cities.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3.5 font-semibold text-[#141413]">
                    {c.city}
                    <div className="text-[11px] font-normal text-[#78716C]">{c.ward}</div>
                  </td>
                  <td className="px-5 py-3.5 text-[#44403C]">
                    {c.municipalDirectory.ulbName}
                    <div className="tabular-nums text-[11px] text-[#78716C]">
                      {c.municipalDirectory.helpline}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[#44403C]">{c.municipalDirectory.spcbName}</td>
                  <td className="px-5 py-3.5 tabular-nums font-semibold text-[#141413]">
                    {c.naqi} ({c.category})
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-3 font-semibold text-[#0F4C81]">
                      <a href={c.municipalDirectory.swachhataPortal} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                        Swachhata <ExternalLink className="h-3 w-3" />
                      </a>
                      <a href={c.municipalDirectory.spcbPortal} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                        SPCB <ExternalLink className="h-3 w-3" />
                      </a>
                      <a href={c.municipalDirectory.rtiPortal} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                        RTI <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
