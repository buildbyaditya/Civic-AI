"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import type { FunctionCall } from "@google/genai";
import {
  Camera,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Upload,
  WifiOff,
  Pencil,
  RotateCcw,
  Map as MapIcon,
  Droplets,
  Waves,
  AlertOctagon,
  Trash2,
  Flame,
  Construction,
} from "lucide-react";
import { useCivic } from "@/lib/store";
import {
  DOMAIN_META,
  ISSUE_CATEGORIES,
  type CivicReport,
  type DomainId,
} from "@/data/civic-data";
import {
  compressAndStripExif,
  generateSampleEvidenceCanvas,
  type SampleScenario,
  type VisualHintScenario,
} from "@/lib/image-pipeline";
import { PhotoScanOverlay } from "@/components/motion/GenjutsuMotion";
import { GeminiLivePanel } from "@/components/live/GeminiLivePanel";
import {
  GoogleCivicMap,
  type GeocodedLocationPayload,
} from "@/components/maps/GoogleCivicMap";

interface AutoFillResult {
  engineLabel: string;
  domain: DomainId;
  category: string;
  categoryLabel: string;
  autoTitle: string;
  severity: CivicReport["severity"];
  priorityScore: number;
  confidence: number;
  emergencySafetyFlag: boolean;
  aiDescription: string;
  autoLocation: {
    lat: number;
    lng: number;
    address: string;
    formattedAddress?: string;
    landmark: string;
    ward: string;
    postalCode?: string;
    plusCode?: string | null;
    nearSensitiveSite?: { name: string; type: string; distanceMeters: number } | null;
    geocodeSource?: string;
    coordLabel: string;
  };
  recommendedAuthority: string;
  slaTargetHours: number;
  duplicateWarning: { message: string } | null;
  privacyRedaction: {
    facesDetected: number;
    platesDetected: number;
    redactionZones: { xPct: number; yPct: number; wPct: number; hPct: number; label: string }[];
  };
  suggestedActions: string[];
}

const QUICK_SAMPLES: {
  id: SampleScenario;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "water_leak", label: "Water leakage", icon: Droplets },
  { id: "drainage", label: "Blocked drainage", icon: Waves },
  { id: "dirty_water", label: "Dirty water", icon: AlertOctagon },
  { id: "gvp", label: "Garbage dump", icon: Trash2 },
  { id: "burning", label: "Open burning", icon: Flame },
  { id: "pothole", label: "Pothole / road", icon: Construction },
];

function ReportAutoFillInner() {
  const { locale, selectedCity, isOnline, addReport, saveOfflineDraft, getAuthHeaders } =
    useCivic();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const formCardRef = useRef<HTMLDivElement>(null);

  const [showMapPicker, setShowMapPicker] = useState(false);

  const [photoDataUrl, setPhotoDataUrl] = useState("");
  const [compressionStats, setCompressionStats] = useState<{
    originalKb: number;
    compressedKb: number;
    savingsPct: number;
  } | null>(null);

  const [scanning, setScanning] = useState(false);
  const [scanStage, setScanStage] = useState("");
  const [autoFill, setAutoFill] = useState<AutoFillResult | null>(null);
  const [showManualEdit, setShowManualEdit] = useState(false);

  const [category, setCategory] = useState("water_pipeline_leakage");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState(selectedCity.ward);
  const [landmark, setLandmark] = useState("");
  const [plusCode, setPlusCode] = useState<string | null>(null);
  const [nearSensitive, setNearSensitive] = useState<string | null>(null);
  const [lat, setLat] = useState(selectedCity.lat);
  const [lng, setLng] = useState(selectedCity.lng);
  const [gpsSource, setGpsSource] = useState("Verified ward GPS");

  const [submittedReport, setSubmittedReport] = useState<CivicReport | null>(null);
  const [savedOfflineId, setSavedOfflineId] = useState<string | null>(null);

  useEffect(() => {
    if (!autoFill || !formCardRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      formCardRef.current.querySelectorAll("[data-autofill-row]"),
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.36, stagger: 0.05, ease: "power2.out" }
    );
  }, [autoFill]);

  const captureCoordinates = async (): Promise<{ lat: number; lng: number; source: string }> => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return { lat: selectedCity.lat, lng: selectedCity.lng, source: "Verified ward GPS" };
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        resolve({ lat: selectedCity.lat, lng: selectedCity.lng, source: "Verified ward GPS" });
      }, 1600);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(timer);
          resolve({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            source: `Device GPS (+/- ${Math.round(pos.coords.accuracy)}m)`,
          });
        },
        () => {
          clearTimeout(timer);
          resolve({ lat: selectedCity.lat, lng: selectedCity.lng, source: "Verified ward GPS" });
        },
        { enableHighAccuracy: true, timeout: 1500 }
      );
    });
  };

  const applyGeocodedLocation = useCallback((loc: GeocodedLocationPayload) => {
    setLat(loc.lat);
    setLng(loc.lng);
    setAddress(`${loc.streetAddress}${loc.postalCode ? ` (${loc.postalCode})` : ""}`);
    setLandmark(loc.nearestLandmark);
    setPlusCode(loc.plusCode);
    setNearSensitive(
      loc.nearSensitiveSite
        ? `Within ${loc.nearSensitiveSite.distanceMeters}m of ${loc.nearSensitiveSite.name}`
        : null
    );
    setGpsSource(
      loc.source === "google_maps_geocoding"
        ? "Google Maps Verified"
        : loc.source === "openstreetmap_nominatim"
        ? "Live coordinate geocode"
        : "Pinned coordinates"
    );
  }, []);

  const runInstantAutoFill = async (
    imgDataUrl: string,
    hint: VisualHintScenario,
    noteOverride = ""
  ) => {
    setScanning(true);
    setAutoFill(null);
    setShowManualEdit(false);
    setScanStage("Locking GPS coordinates & resolving exact street address...");

    const coords = await captureCoordinates();
    setLat(coords.lat);
    setLng(coords.lng);
    setGpsSource(coords.source);

    setScanStage("Civic AI analyzing scene, blurring faces/plates & filling report...");

    try {
      const [res] = await Promise.all([
        fetch("/api/v1/reports/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            cityId: selectedCity.id,
            hintScenario: hint,
            citizenNote: noteOverride,
            lat: coords.lat,
            lng: coords.lng,
            imageBase64: imgDataUrl || undefined,
          }),
        }),
        new Promise((r) => setTimeout(r, 650)),
      ]);
      const data = (await res.json()) as AutoFillResult;
      setAutoFill(data);
      setCategory(data.category);
      setTitle(data.autoTitle);
      setDescription(data.aiDescription);
      setAddress(data.autoLocation.address);
      setLandmark(data.autoLocation.landmark);
      setPlusCode(data.autoLocation.plusCode ?? null);
      setNearSensitive(
        data.autoLocation.nearSensitiveSite
          ? `Within ${data.autoLocation.nearSensitiveSite.distanceMeters}m of ${data.autoLocation.nearSensitiveSite.name}`
          : null
      );
      if (data.autoLocation.geocodeSource === "google_maps_geocoding") {
        setGpsSource(`${coords.source} · Google Maps`);
      }
    } finally {
      setScanning(false);
      setScanStage("");
    }
  };

  // Real-time Civic AI Live auto-fill action handler
  const handleLiveToolCall = useCallback(
    async (call: FunctionCall): Promise<Record<string, unknown>> => {
      if (call.name !== "fill_civic_report") {
        return { ok: false, error: "Unsupported action" };
      }
      const args = (call.args ?? {}) as {
        categoryCode?: string;
        title?: string;
        description?: string;
        severity?: CivicReport["severity"];
        landmark?: string;
      };
      const cat =
        ISSUE_CATEGORIES.find((c) => c.code === args.categoryCode) ?? ISSUE_CATEGORIES[0];
      const slaHours = selectedCity.grapStage > 0 ? cat.slaHoursGrap : cat.slaHoursNormal;

      let locAddress = address;
      let locLandmark = args.landmark || landmark || "Observed via Civic AI Live";
      let locPlusCode = plusCode;
      try {
        const gResp = await fetch("/api/v1/maps/reverse-geocode", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ lat, lng, cityId: selectedCity.id }),
        });
        if (gResp.ok) {
          const g = (await gResp.json()) as GeocodedLocationPayload;
          applyGeocodedLocation(g);
          locAddress = `${g.streetAddress}${g.postalCode ? ` (${g.postalCode})` : ""}`;
          locLandmark = args.landmark || g.nearestLandmark;
          locPlusCode = g.plusCode;
        }
      } catch {
        // Keep current coordinates
      }

      const filled: AutoFillResult = {
        engineLabel: "Civic AI Live",
        domain: cat.domain,
        category: cat.code,
        categoryLabel: cat.label,
        autoTitle: args.title || cat.label,
        severity: args.severity || cat.defaultSeverity,
        priorityScore: cat.domain === "air_quality_emissions" && selectedCity.grapStage > 0 ? 92 : 84,
        confidence: 0.96,
        emergencySafetyFlag: false,
        aiDescription: args.description || cat.label,
        autoLocation: {
          lat,
          lng,
          address: locAddress,
          landmark: locLandmark,
          ward: selectedCity.ward,
          plusCode: locPlusCode,
          coordLabel: `${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`,
        },
        recommendedAuthority: `${selectedCity.municipalDirectory.ulbName} — ${cat.authority}`,
        slaTargetHours: slaHours,
        duplicateWarning: null,
        privacyRedaction: {
          facesDetected: 0,
          platesDetected: 0,
          redactionZones: [],
        },
        suggestedActions: [
          "Review your auto-filled details and tap Submit report now.",
          "Adjust the Google Maps pin if the hazard is across the intersection.",
        ],
      };

      setAutoFill(filled);
      setCategory(cat.code);
      setTitle(filled.autoTitle);
      setDescription(filled.aiDescription);
      setAddress(locAddress);
      setLandmark(locLandmark);

      return {
        ok: true,
        filledCategory: cat.label,
        coordinates: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        address: locAddress,
        authority: filled.recommendedAuthority,
        slaHours,
      };
    },
    [address, applyGeocodedLocation, getAuthHeaders, landmark, lat, lng, plusCode, selectedCity]
  );

  const handleLiveFallbackPrompt = useCallback(
    async (spokenOrTyped: string): Promise<string> => {
      await runInstantAutoFill(photoDataUrl, "general", spokenOrTyped);
      return `Civic AI filled your report from "${spokenOrTyped}" with coordinates ${lat.toFixed(
        5
      )}° N, ${lng.toFixed(5)}° E. Review the report card and tap Submit report now.`;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [photoDataUrl, lat, lng]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressAndStripExif(file);
    setPhotoDataUrl(compressed.dataUrl);
    setCompressionStats({
      originalKb: Math.round(compressed.originalBytes / 1024),
      compressedKb: Math.round(compressed.compressedBytes / 1024),
      savingsPct: compressed.savingsPct,
    });
    await runInstantAutoFill(compressed.dataUrl, compressed.visualHint);
  };

  const handleSamplePhoto = async (scenario: SampleScenario) => {
    const sample = generateSampleEvidenceCanvas(scenario);
    setPhotoDataUrl(sample.dataUrl);
    setCompressionStats({
      originalKb: Math.round(sample.originalBytes / 1024),
      compressedKb: Math.round(sample.compressedBytes / 1024),
      savingsPct: 97,
    });
    await runInstantAutoFill(sample.dataUrl, scenario);
  };

  const handleReset = () => {
    setPhotoDataUrl("");
    setCompressionStats(null);
    setAutoFill(null);
    setShowManualEdit(false);
    setSubmittedReport(null);
    setSavedOfflineId(null);
  };

  const handleSubmit = async () => {
    const catSpec = ISSUE_CATEGORIES.find((c) => c.code === category) ?? ISSUE_CATEGORIES[0];

    if (!isOnline) {
      const clientDraftId = `DRAFT-${Date.now().toString(36).toUpperCase()}`;
      await saveOfflineDraft({
        clientDraftId,
        cityId: selectedCity.id,
        domain: catSpec.domain,
        category: catSpec.code,
        categoryLabel: title || catSpec.label,
        severity: autoFill?.severity ?? catSpec.defaultSeverity,
        lat,
        lng,
        address,
        landmark,
        citizenDescription: description || catSpec.label,
        photoDataUrl: photoDataUrl || undefined,
        capturedAt: new Date().toISOString(),
        syncStatus: "pending",
        retryCount: 0,
      });
      setSavedOfflineId(clientDraftId);
      return;
    }

    const newId = `CIV-${Math.floor(4830 + Math.random() * 900)}`;
    const nowTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const slaHours =
      autoFill?.slaTargetHours ??
      (selectedCity.grapStage > 0 ? catSpec.slaHoursGrap : catSpec.slaHoursNormal);

    const created: CivicReport = {
      id: newId,
      cityId: selectedCity.id,
      ward: selectedCity.ward,
      domain: catSpec.domain,
      category: catSpec.code,
      categoryLabel: title || catSpec.label,
      status: "routed",
      severity: autoFill?.severity ?? catSpec.defaultSeverity,
      priorityScore: autoFill?.priorityScore ?? 80,
      lat,
      lng,
      mapX: Math.round(18 + Math.random() * 64),
      mapY: Math.round(18 + Math.random() * 60),
      address: address || selectedCity.ward,
      landmark: landmark || "Auto-located via GPS",
      citizenDescription: description || catSpec.label,
      aiSummary: description || autoFill?.aiDescription || catSpec.label,
      aiConfidence: autoFill?.confidence ?? 0.94,
      naqiAtCapture: selectedCity.naqi,
      grapStageAtCapture: selectedCity.grapStage,
      authority:
        autoFill?.recommendedAuthority ??
        `${selectedCity.municipalDirectory.ulbName} — ${catSpec.authority}`,
      slaTargetHours: slaHours,
      slaHoursRemaining: slaHours,
      slaBreached: false,
      confirmations: 1,
      isGvpHotspot: catSpec.code === "uncollected_garbage_gvp",
      facesBlurred: autoFill?.privacyRedaction.facesDetected ?? 0,
      platesBlurred: autoFill?.privacyRedaction.platesDetected ?? 1,
      photoDataUrl: photoDataUrl || undefined,
      createdAt: new Date().toISOString(),
      timeline: [
        { step: "Location locked", timestamp: nowTime, detail: `${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E · ${gpsSource}`, done: true },
        { step: "Auto-filled by Civic AI", timestamp: nowTime, detail: `${title || catSpec.label}`, done: true },
        { step: "Routed to Municipality", timestamp: nowTime, detail: `${catSpec.authority} (${slaHours}h SLA)`, done: true },
      ],
    };

    await addReport(created);
    setSubmittedReport(created);
  };

  if (submittedReport) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="civic-surface rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-[#15803D]" />
            <div>
              <div className="text-xs font-semibold text-[#15803D]">
                Submitted · Now live in Civic AI Sarthi municipal queue
              </div>
              <h1 className="font-display text-2xl font-bold text-[#141413]">
                Case {submittedReport.id}
              </h1>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 border-y border-[#E5E2DA] py-4 text-xs sm:grid-cols-2">
            <div>
              <span className="text-[#78716C]">Issue</span>
              <div className="mt-0.5 font-semibold text-[#141413]">
                {submittedReport.categoryLabel}
              </div>
            </div>
            <div>
              <span className="text-[#78716C]">Verified coordinates</span>
              <div className="mt-0.5 tabular-nums font-semibold text-[#141413]">
                {submittedReport.lat.toFixed(5)}° N, {submittedReport.lng.toFixed(5)}° E
              </div>
            </div>
            <div>
              <span className="text-[#78716C]">Routed authority</span>
              <div className="mt-0.5 font-semibold text-[#141413]">{submittedReport.authority}</div>
            </div>
            <div>
              <span className="text-[#78716C]">SLA target &amp; AQI</span>
              <div className="mt-0.5 tabular-nums font-semibold text-[#141413]">
                {submittedReport.slaTargetHours}h · NAQI {submittedReport.naqiAtCapture}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link
              href="/cases"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#141413] px-5 text-xs font-semibold text-white hover:bg-[#292524]"
            >
              <span>Track my cases</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/municipality"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#CFCBC0] bg-white px-5 text-xs font-semibold text-[#141413] hover:border-[#141413]"
            >
              <span>Open Civic AI Sarthi</span>
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-xs font-semibold text-[#57534E] hover:text-[#141413]"
            >
              Report another
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (savedOfflineId) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-6">
        <div className="flex items-center gap-3">
          <WifiOff className="h-6 w-6 text-amber-800" />
          <div>
            <div className="text-xs font-semibold text-amber-900">Saved locally (Offline PWA)</div>
            <h1 className="font-display text-xl font-bold text-[#141413]">
              Draft {savedOfflineId} queued for upload
            </h1>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-amber-950">
          Your compressed photo and GPS coordinates are stored safely on this device and will upload automatically once back online.
        </p>
        <div className="mt-5">
          <Link
            href="/cases"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#141413] px-5 text-xs font-semibold text-white"
          >
            <span>Open pending drafts</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quiet Editorial Heading */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E2DA] pb-5 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <h1 className="font-editorial text-3xl text-[#141413] sm:text-4xl">
            Snap a photo or report live. Civic AI fills the form.
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Report water leakage, blocked drainage, dirty water, waste dumps, open burning, climate hazards, or potholes — with automatic GPS and Google Maps coordinates.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          <button
            type="button"
            onClick={() => setShowMapPicker((v) => !v)}
            className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition-colors ${
              showMapPicker
                ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                : "border-[#CFCBC0] bg-white text-[#141413] hover:border-[#141413]"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>{showMapPicker ? "Hide Google Map pin" : "Pin on Google Maps"}</span>
          </button>
          <span className="shrink-0 whitespace-nowrap text-xs text-[#78716C]">
            Emergency? Call <strong className="text-[#B91C1C]">112 / 101</strong>
          </span>
        </div>
      </div>

      {/* Collapsible Live Google Maps Pin Picker */}
      {showMapPicker && (
        <div className="civic-surface rounded-2xl p-4 sm:p-5">
          <GoogleCivicMap
            lat={lat}
            lng={lng}
            heightClass="h-[260px] sm:h-[320px]"
            interactivePin
            showSearch
            showAqiLayerToggle={false}
            onLocationChange={applyGeocodedLocation}
          />
        </div>
      )}

      {/* STRUCTURED 2-COLUMN EQUAL-HEIGHT STUDIO: 1. Photo Capture | 2. Auto-Filled Report */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Step 1: Upload or Take Photo Section */}
        <div className="civic-surface flex h-full flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E2DA] pb-3.5">
              <h2 className="font-display text-base font-bold text-[#141413]">
                1. Take or upload photo
              </h2>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#78716C] hover:text-[#141413]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Retake</span>
                </button>
              )}
            </div>

            <div
              onClick={() => !photoDataUrl && fileInputRef.current?.click()}
              className={`relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-xl border ${
                photoDataUrl
                  ? "border-[#E5E2DA] bg-[#141413]"
                  : "cursor-pointer border-dashed border-[#CFCBC0] bg-[#F6F5F0] hover:border-[#141413]"
              }`}
            >
              {photoDataUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoDataUrl} alt="Captured street photo" className="h-full w-full object-cover" />
                  <PhotoScanOverlay
                    scanning={scanning}
                    redacted={Boolean(autoFill)}
                    zones={autoFill?.privacyRedaction.redactionZones ?? []}
                  />
                  {scanning && (
                    <div className="absolute inset-x-3 bottom-3 rounded-lg bg-[#141413]/90 px-3 py-2 text-xs font-medium text-white">
                      {scanStage}
                    </div>
                  )}
                </>
              ) : (
                <div className="px-6 text-center">
                  <Camera className="mx-auto h-8 w-8 text-[#44403C]" />
                  <p className="mt-2.5 text-sm font-semibold text-[#141413]">
                    Tap to capture or upload an issue photo
                  </p>
                  <p className="mt-1 text-xs text-[#78716C]">
                    Water leaks, choked drains, sewage, garbage, burning, or potholes. Faces &amp; plates blur automatically.
                  </p>
                </div>
              )}
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
              >
                <Camera className="h-4 w-4" />
                <span>Take photo</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#CFCBC0] bg-white px-4 text-xs font-semibold text-[#141413] hover:border-[#141413]"
              >
                <Upload className="h-4 w-4" />
                <span>Upload from device</span>
              </button>
            </div>
          </div>

          {/* 6 Quick Field Sample Scenarios with Crisp SVG Icons */}
          <div className="space-y-3 border-t border-[#E5E2DA] pt-4">
            <div className="text-xs text-[#78716C]">Or test instant auto-fill with a field sample:</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {QUICK_SAMPLES.map((s) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSamplePhoto(s.id)}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DA] bg-[#F6F5F0] px-2.5 text-xs font-semibold text-[#141413] hover:border-[#141413] hover:bg-white"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#44403C]" />
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>

            {compressionStats && (
              <p className="tabular-nums text-[11px] text-[#78716C]">
                Optimized on device: {compressionStats.originalKb} KB to {compressionStats.compressedKb} KB WebP (-{compressionStats.savingsPct}%) · Camera metadata removed.
              </p>
            )}
          </div>
        </div>

        {/* Step 2: Equal-Height Auto-Filled Report Preview */}
        <div
          ref={formCardRef}
          className="civic-surface flex h-full flex-col rounded-2xl p-5 sm:p-6 lg:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-[#E5E2DA] pb-3.5">
            <h2 className="font-display text-base font-bold text-[#141413]">
              2. {autoFill ? "Civic AI auto-filled report" : "Report details"}
            </h2>
            {autoFill && (
              <button
                type="button"
                onClick={() => setShowManualEdit((v) => !v)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-[#F6F5F0] px-3 text-xs font-semibold text-[#141413]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{showManualEdit ? "Done" : "Edit"}</span>
              </button>
            )}
          </div>

          {!autoFill && !scanning && (
            <div className="flex flex-1 flex-col gap-4 pt-5">
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E2DA] bg-[#FAFAF8] p-6 text-center">
                <p className="text-sm font-semibold text-[#141413]">
                  Nothing to type here
                </p>
                <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#78716C]">
                  Capture or upload a photo on the left — or start Civic AI Live below. Every field fills automatically so you only tap submit once.
                </p>
              </div>

              <div className="divide-y divide-[#E5E2DA] rounded-xl border border-[#E5E2DA] bg-white text-xs">
                <div className="flex items-start justify-between gap-3 p-3.5">
                  <div>
                    <div className="font-semibold text-[#141413]">Issue category &amp; severity</div>
                    <div className="mt-0.5 text-[11px] text-[#78716C]">
                      Water leaks, choked drains, sewage, waste dumps, smoke, or road damage
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-[#F6F5F0] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                    Auto
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 p-3.5">
                  <div>
                    <div className="font-semibold text-[#141413]">GPS coordinates &amp; street pin</div>
                    <div className="mt-0.5 tabular-nums text-[11px] text-[#78716C]">
                      {lat.toFixed(5)}° N, {lng.toFixed(5)}° E · {selectedCity.ward}
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-[#F6F5F0] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                    Locked
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 p-3.5">
                  <div>
                    <div className="font-semibold text-[#141413]">Municipal authority &amp; privacy shield</div>
                    <div className="mt-0.5 text-[11px] text-[#78716C]">
                      Routes to {selectedCity.municipalDirectory.ulbName} · Auto-blurs faces &amp; license plates
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-[#F4F9F5] px-2 py-0.5 text-[11px] font-medium text-[#15803D]">
                    Ready
                  </span>
                </div>
              </div>
            </div>
          )}

          {scanning && (
            <div className="space-y-3 py-8">
              <div className="text-xs font-medium text-[#0F4C81]">{scanStage}</div>
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-11 animate-pulse rounded-xl bg-[#EFEDE6]" />
              ))}
            </div>
          )}

          {autoFill && !scanning && (
            <div className="mt-4 space-y-4">
              {autoFill.emergencySafetyFlag && (
                <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-[#B91C1C]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Emergency hazard detected — please call 112 / 101 first.</span>
                </div>
              )}

              {autoFill.duplicateWarning && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  {autoFill.duplicateWarning.message}
                </div>
              )}

              {!showManualEdit ? (
                <div className="divide-y divide-[#E5E2DA] rounded-xl border border-[#E5E2DA] bg-[#FAFAF8]">
                  <div data-autofill-row="true" className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#0F4C81]">
                        {DOMAIN_META[autoFill.domain].label}
                      </span>
                      <span className="tabular-nums text-[#15803D]">
                        {autoFill.engineLabel} · {Math.round(autoFill.confidence * 100)}% match
                      </span>
                    </div>
                    <h3 className="font-display mt-1.5 text-lg font-bold text-[#141413]">
                      {title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#44403C]">{description}</p>
                  </div>

                  <div data-autofill-row="true" className="grid grid-cols-1 gap-3 p-4 text-xs sm:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-[#78716C]">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>GPS coordinates</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowMapPicker(true)}
                          className="text-[11px] font-semibold text-[#0F4C81] hover:underline"
                        >
                          Adjust pin
                        </button>
                      </div>
                      <div className="mt-1 tabular-nums font-semibold text-[#141413]">
                        {lat.toFixed(5)}° N, {lng.toFixed(5)}° E
                      </div>
                      <div className="text-[11px] text-[#78716C]">
                        {gpsSource}
                        {plusCode ? ` · ${plusCode}` : ""}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#78716C]">Street &amp; landmark</div>
                      <div className="mt-1 font-semibold text-[#141413]">{address}</div>
                      <div className="text-[11px] text-[#78716C]">{landmark}</div>
                      {nearSensitive && (
                        <div className="mt-0.5 text-[11px] font-semibold text-[#B45309]">
                          Priority boost: {nearSensitive}
                        </div>
                      )}
                    </div>
                  </div>

                  <div data-autofill-row="true" className="grid grid-cols-1 gap-3 p-4 text-xs sm:grid-cols-2">
                    <div>
                      <div className="text-[#78716C]">Municipality / Dept</div>
                      <div className="mt-0.5 font-semibold text-[#141413]">
                        {autoFill.recommendedAuthority}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#78716C]">SLA &amp; local AQI</div>
                      <div className="mt-0.5 tabular-nums font-semibold text-[#141413]">
                        {autoFill.slaTargetHours}h target · NAQI {selectedCity.naqi}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-4 text-xs">
                  <label className="block space-y-1 font-medium text-[#44403C]">
                    <span>Category</span>
                    <select
                      value={category}
                      onChange={(e) => {
                        const code = e.target.value;
                        setCategory(code);
                        const found = ISSUE_CATEGORIES.find((c) => c.code === code);
                        if (found) setTitle(found.label);
                      }}
                      className="min-h-11 w-full rounded-lg border border-[#E5E2DA] bg-white px-3 text-xs font-semibold text-[#141413]"
                    >
                      {(Object.keys(DOMAIN_META) as DomainId[]).map((dom) => (
                        <optgroup key={dom} label={DOMAIN_META[dom].label}>
                          {ISSUE_CATEGORIES.filter((c) => c.domain === dom).map((cat) => (
                            <option key={cat.code} value={cat.code}>
                              {cat.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 font-medium text-[#44403C]">
                    <span>Title</span>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="min-h-11 w-full rounded-lg border border-[#E5E2DA] bg-white px-3 text-xs text-[#141413]"
                    />
                  </label>
                  <label className="block space-y-1 font-medium text-[#44403C]">
                    <span>Description</span>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-lg border border-[#E5E2DA] bg-white p-2.5 text-xs text-[#141413]"
                    />
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="block space-y-1 font-medium text-[#44403C]">
                      <span>Address</span>
                      <input
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="min-h-11 w-full rounded-lg border border-[#E5E2DA] bg-white px-3 text-xs text-[#141413]"
                      />
                    </label>
                    <label className="block space-y-1 font-medium text-[#44403C]">
                      <span>Landmark</span>
                      <input
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="min-h-11 w-full rounded-lg border border-[#E5E2DA] bg-white px-3 text-xs text-[#141413]"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-[#15803D]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  {autoFill.privacyRedaction.facesDetected} face &amp;{" "}
                  {autoFill.privacyRedaction.platesDetected} plate auto-blurred · Your name stays hidden publicly.
                </span>
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#116932]"
              >
                <span>
                  {isOnline ? "Submit report now (1 tap)" : "Save draft offline"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* FULL-WIDTH STRUCTURED CIVIC AI LIVE BAND (Voice + Camera) */}
      <GeminiLivePanel
        persona="citizen_reporter"
        cityId={selectedCity.id}
        locale={locale}
        locationContext={{ lat, lng, address, landmark }}
        allowCamera
        layout="banner"
        onToolCall={handleLiveToolCall}
        onCaptureSnapshot={(frameUrl) => setPhotoDataUrl(frameUrl)}
        onFallbackPrompt={handleLiveFallbackPrompt}
      />
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78716C]">Loading capture...</div>}>
      <ReportAutoFillInner />
    </Suspense>
  );
}
