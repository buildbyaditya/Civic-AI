"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { useCivic } from "@/lib/store";

interface ConnectionStatus {
  civicAiLive: { configured: boolean; source: string; label: string };
  civicAiVision: { configured: boolean; source: string; label: string };
  googleMapsLive: { configured: boolean; label: string };
  locationGeocoding: { configured: boolean; label: string };
  airAndWeather: { configured: boolean; label: string };
}

export default function SettingsPage() {
  const { apiKeys, apiKeysLoaded, saveApiKeys, clearApiKeys, getAuthHeaders } = useCivic();

  const [civicAiApiKey, setCivicAiApiKey] = useState("");
  const [googleMapsJsKey, setGoogleMapsJsKey] = useState("");
  const [googleMapsServerKey, setGoogleMapsServerKey] = useState("");
  const [googleMapsMapId, setGoogleMapsMapId] = useState("DEMO_MAP_ID");

  const [showAiKey, setShowAiKey] = useState(false);
  const [showMapsKey, setShowMapsKey] = useState(false);
  const [showServerKey, setShowServerKey] = useState(false);

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState<ConnectionStatus | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!apiKeysLoaded) return;
    setCivicAiApiKey(apiKeys.civicAiApiKey);
    setGoogleMapsJsKey(apiKeys.googleMapsJsKey);
    setGoogleMapsServerKey(apiKeys.googleMapsServerKey);
    setGoogleMapsMapId(apiKeys.googleMapsMapId || "DEMO_MAP_ID");
  }, [apiKeys, apiKeysLoaded]);

  const checkConnections = async (overrideHeaders?: Record<string, string>) => {
    setChecking(true);
    try {
      const resp = await fetch("/api/v1/integrations/status", {
        headers: overrideHeaders ?? getAuthHeaders(),
      });
      if (resp.ok) {
        setStatus((await resp.json()) as ConnectionStatus);
      }
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (apiKeysLoaded) {
      void checkConnections();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKeysLoaded]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveApiKeys({
        civicAiApiKey,
        googleMapsJsKey,
        googleMapsServerKey,
        googleMapsMapId,
      });
      const nextHeaders: Record<string, string> = {};
      if (civicAiApiKey.trim()) nextHeaders["x-civic-ai-key"] = civicAiApiKey.trim();
      const mKey = googleMapsServerKey.trim() || googleMapsJsKey.trim();
      if (mKey) nextHeaders["x-civic-maps-key"] = mKey;
      await checkConnections(nextHeaders);
      setNotice("Saved locally in your browser's IndexedDB. All live features now use your saved keys.");
      setTimeout(() => setNotice(""), 5000);
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    await clearApiKeys();
    setCivicAiApiKey("");
    setGoogleMapsJsKey("");
    setGoogleMapsServerKey("");
    setGoogleMapsMapId("DEMO_MAP_ID");
    await checkConnections({});
    setNotice("Cleared all saved API keys from this browser's IndexedDB.");
    setTimeout(() => setNotice(""), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E5E2DA] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#141413] sm:text-4xl">
            API Keys &amp; Browser Storage Settings
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Store your Civic AI and Google Maps API keys privately inside this browser&apos;s IndexedDB to activate live voice/camera reporting, Civic AI Sarthi, and interactive Google Maps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void checkConnections()}
          disabled={checking}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DA] bg-white px-3.5 text-xs font-semibold text-[#141413] hover:border-[#141413]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
          <span>{checking ? "Checking..." : "Check status"}</span>
        </button>
      </div>

      {/* Browser-Local Security Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#E5E2DA] bg-[#FAFAF8] p-4 text-xs text-[#44403C]">
        <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C81]" />
        <div className="space-y-1 leading-relaxed">
          <div className="font-semibold text-[#141413]">
            Stored exclusively in your browser&apos;s IndexedDB
          </div>
          <p>
            Keys entered below are saved only inside your local browser database on this device. Nothing is written to source files or pushed to GitHub. You can erase them in one tap anytime.
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#15803D]/30 bg-[#F4F9F5] px-4 py-3 text-xs font-semibold text-[#15803D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Form Card */}
        <form
          onSubmit={handleSave}
          className="civic-surface flex flex-col justify-between space-y-5 rounded-2xl p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center gap-2 border-b border-[#E5E2DA] pb-3">
            <KeyRound className="h-4 w-4 text-[#141413]" />
            <h2 className="font-display text-base font-bold text-[#141413]">
              Configure API keys
            </h2>
          </div>

          {/* 1. Civic AI Key */}
          <div className="space-y-1.5">
            <label htmlFor="civic-ai-key" className="block text-xs font-semibold text-[#141413]">
              Civic AI API Key
            </label>
            <p className="text-[11px] text-[#78716C]">
              Activates Civic AI Live (real-time voice &amp; camera reporting), photo auto-fill, Civic AI Sarthi voice &amp; chat, and official letter drafting.
            </p>
            <div className="relative flex items-center">
              <input
                id="civic-ai-key"
                type={showAiKey ? "text" : "password"}
                value={civicAiApiKey}
                onChange={(e) => setCivicAiApiKey(e.target.value)}
                autoComplete="off"
                placeholder="Paste your Civic AI API key"
                className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] pr-11 pl-3.5 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
              />
              <button
                type="button"
                aria-label={showAiKey ? "Hide key" : "Show key"}
                onClick={() => setShowAiKey((v) => !v)}
                className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-lg text-[#78716C] hover:text-[#141413]"
              >
                {showAiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* 2. Google Maps Browser Key */}
          <div className="space-y-1.5 border-t border-[#E5E2DA] pt-4">
            <label htmlFor="gmaps-js-key" className="block text-xs font-semibold text-[#141413]">
              Google Maps API Key (Interactive Map)
            </label>
            <p className="text-[11px] text-[#78716C]">
              Activates draggable pins, click-to-locate coordinates, Satellite view, ward markers, and the live Air Quality heatmap layer.
            </p>
            <div className="relative flex items-center">
              <input
                id="gmaps-js-key"
                type={showMapsKey ? "text" : "password"}
                value={googleMapsJsKey}
                onChange={(e) => setGoogleMapsJsKey(e.target.value)}
                autoComplete="off"
                placeholder="Paste your Google Maps browser API key"
                className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] pr-11 pl-3.5 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
              />
              <button
                type="button"
                aria-label={showMapsKey ? "Hide key" : "Show key"}
                onClick={() => setShowMapsKey((v) => !v)}
                className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-lg text-[#78716C] hover:text-[#141413]"
              >
                {showMapsKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* 3. Optional Separate Maps Server Key */}
          <div className="space-y-1.5">
            <label htmlFor="gmaps-srv-key" className="block text-xs font-semibold text-[#141413]">
              Google Maps Location &amp; Air Quality Key (Optional)
            </label>
            <p className="text-[11px] text-[#78716C]">
              Leave blank to reuse the Google Maps key above for street reverse-geocoding, landmark lookup, Air Quality, and Weather.
            </p>
            <div className="relative flex items-center">
              <input
                id="gmaps-srv-key"
                type={showServerKey ? "text" : "password"}
                value={googleMapsServerKey}
                onChange={(e) => setGoogleMapsServerKey(e.target.value)}
                autoComplete="off"
                placeholder="Optional separate key for Geocoding, Places & AQI"
                className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] pr-11 pl-3.5 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
              />
              <button
                type="button"
                aria-label={showServerKey ? "Hide key" : "Show key"}
                onClick={() => setShowServerKey((v) => !v)}
                className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-lg text-[#78716C] hover:text-[#141413]"
              >
                {showServerKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* 4. Vector Map ID */}
          <div className="space-y-1.5">
            <label htmlFor="gmaps-id" className="block text-xs font-semibold text-[#141413]">
              Google Maps Style ID (Optional)
            </label>
            <input
              id="gmaps-id"
              type="text"
              value={googleMapsMapId}
              onChange={(e) => setGoogleMapsMapId(e.target.value)}
              placeholder="DEMO_MAP_ID"
              className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-2.5 border-t border-[#E5E2DA] pt-4 sm:flex-row">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{saving ? "Saving..." : "Save keys in Browser IndexedDB"}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleClear()}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DA] bg-white px-4 text-xs font-semibold text-[#B91C1C] hover:border-[#B91C1C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear keys</span>
            </button>
          </div>
        </form>

        {/* Live Status Sidebar */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="civic-surface space-y-3 rounded-2xl p-5">
            <div className="flex items-center gap-2 border-b border-[#E5E2DA] pb-3">
              <MapPin className="h-4 w-4 text-[#0F4C81]" />
              <h2 className="font-display text-base font-bold text-[#141413]">
                Active service status
              </h2>
            </div>

            <div className="divide-y divide-[#E5E2DA] text-xs">
              {[
                {
                  name: "Civic AI Live (Voice & Camera)",
                  active: Boolean(apiKeys.civicAiApiKey || status?.civicAiLive.configured),
                  readyText: "Live session ready",
                  fallbackText: "Add Civic AI key to enable",
                },
                {
                  name: "Civic AI Vision & Sarthi",
                  active: Boolean(apiKeys.civicAiApiKey || status?.civicAiVision.configured),
                  readyText: "Live vision & reasoning active",
                  fallbackText: "Built-in local triage active",
                },
                {
                  name: "Live Google Map",
                  active: Boolean(apiKeys.googleMapsJsKey || status?.googleMapsLive.configured),
                  readyText: "Interactive pins & AQI layer active",
                  fallbackText: "Live map view active (add key for drag pins)",
                },
                {
                  name: "Street Address & Landmarks",
                  active: Boolean(
                    apiKeys.googleMapsServerKey ||
                      apiKeys.googleMapsJsKey ||
                      status?.locationGeocoding.configured
                  ),
                  readyText: "Google Geocoding & Places active",
                  fallbackText: "Open live street lookup active",
                },
                {
                  name: "Air Quality & Weather",
                  active: Boolean(
                    apiKeys.googleMapsServerKey ||
                      apiKeys.googleMapsJsKey ||
                      status?.airAndWeather.configured
                  ),
                  readyText: "Live Google Air & Weather active",
                  fallbackText: "Live open telemetry active",
                },
              ].map((row) => (
                <div key={row.name} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <div className="font-semibold text-[#141413]">{row.name}</div>
                    <div className="mt-0.5 text-[11px] text-[#78716C]">
                      {row.active ? row.readyText : row.fallbackText}
                    </div>
                  </div>
                  <span
                    className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                      row.active ? "bg-[#15803D]" : "bg-[#B45309]"
                    }`}
                  />
                </div>
              ))}
            </div>

            {apiKeys.updatedAt && (
              <div className="border-t border-[#E5E2DA] pt-3 text-[11px] text-[#78716C]">
                Last saved in browser IndexedDB:{" "}
                {new Date(apiKeys.updatedAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            )}
          </div>

          <div className="civic-surface flex flex-1 flex-col justify-between gap-3 rounded-2xl p-5 text-xs">
            <div>
              <div className="font-semibold text-[#141413]">Jump straight into live testing</div>
              <p className="mt-1 text-[11px] text-[#78716C]">
                Open any workspace to verify live voice, camera auto-fill, Google Maps, or Civic AI Sarthi.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Link
                href="/report"
                className="flex min-h-10 items-center justify-between rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 font-semibold text-[#141413] hover:border-[#141413]"
              >
                <span>Open Photo + Civic AI Live Report</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/map"
                className="flex min-h-10 items-center justify-between rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 font-semibold text-[#141413] hover:border-[#141413]"
              >
                <span>Open Live Google Map</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/municipality"
                className="flex min-h-10 items-center justify-between rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 font-semibold text-[#141413] hover:border-[#141413]"
              >
                <span>Open Civic AI Sarthi Desk</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
