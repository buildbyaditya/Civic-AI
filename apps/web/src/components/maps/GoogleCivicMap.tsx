"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Crosshair,
  ExternalLink,
  Layers,
  MapPin,
  Search,
  Settings,
  Wind,
} from "lucide-react";
import { useCivic } from "@/lib/store";

export interface MapMarkerPin {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  severity?: "critical" | "high" | "medium" | "low";
  selected?: boolean;
}

export interface GeocodedLocationPayload {
  lat: number;
  lng: number;
  formattedAddress: string;
  streetAddress: string;
  wardOrLocality: string;
  city: string;
  state: string;
  postalCode: string;
  plusCode: string | null;
  nearestLandmark: string;
  nearSensitiveSite: { name: string; type: string; distanceMeters: number } | null;
  coordLabel: string;
  source: string;
}

interface PlaceSuggestion {
  placeId: string;
  title: string;
  subtitle: string;
  lat?: number;
  lng?: number;
  source: string;
}

interface GoogleCivicMapProps {
  lat: number;
  lng: number;
  zoom?: number;
  heightClass?: string;
  markers?: MapMarkerPin[];
  interactivePin?: boolean;
  showSearch?: boolean;
  showAqiLayerToggle?: boolean;
  onLocationChange?: (loc: GeocodedLocationPayload) => void;
  onMarkerSelect?: (id: string) => void;
}

let loadedKey = "";
let gmapsLoadPromise: Promise<boolean> | null = null;

function loadGoogleMapsScript(apiKey: string): Promise<boolean> {
  if (typeof window === "undefined" || !apiKey) return Promise.resolve(false);
  const w = window as unknown as {
    google?: { maps?: { importLibrary?: (lib: string) => Promise<unknown> } };
  };
  if (w.google?.maps?.importLibrary && loadedKey === apiKey) return Promise.resolve(true);
  if (gmapsLoadPromise && loadedKey === apiKey) return gmapsLoadPromise;

  loadedKey = apiKey;
  gmapsLoadPromise = new Promise((resolve) => {
    const old = document.getElementById("civic-google-maps-script");
    if (old) old.remove();

    const script = document.createElement("script");
    script.id = "civic-google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&v=weekly&loading=async`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      let attempts = 0;
      const check = setInterval(() => {
        attempts++;
        if (w.google?.maps?.importLibrary) {
          clearInterval(check);
          resolve(true);
        } else if (attempts > 30) {
          clearInterval(check);
          resolve(false);
        }
      }, 50);
    };
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return gmapsLoadPromise;
}

const SEVERITY_HEX: Record<string, string> = {
  critical: "#B91C1C",
  high: "#C2410C",
  medium: "#0F4C81",
  low: "#15803D",
};

export function GoogleCivicMap({
  lat,
  lng,
  zoom = 15,
  heightClass = "h-[320px] sm:h-[420px]",
  markers = [],
  interactivePin = true,
  showSearch = true,
  showAqiLayerToggle = true,
  onLocationChange,
  onMarkerSelect,
}: GoogleCivicMapProps) {
  const { apiKeys, getAuthHeaders } = useCivic();

  // Read Google Maps JS key dynamically from Browser IndexedDB Settings (or build-time public key)
  const jsKey =
    apiKeys.googleMapsJsKey?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_JS_KEY?.trim() ||
    "";
  const mapId =
    apiKeys.googleMapsMapId?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID?.trim() ||
    "DEMO_MAP_ID";

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapInstanceRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const primaryMarkerRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const reportMarkersRef = useRef<any[]>([]);

  const [mapsReady, setMapsReady] = useState(false);
  const [mapType, setMapType] = useState<"roadmap" | "hybrid">("roadmap");
  const [aqiOverlayOn, setAqiOverlayOn] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [geocodingBusy, setGeocodingBusy] = useState(false);
  const [locationInfo, setLocationInfo] = useState<GeocodedLocationPayload | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);

  const runReverseGeocode = useCallback(
    async (targetLat: number, targetLng: number) => {
      setGeocodingBusy(true);
      try {
        const resp = await fetch("/api/v1/maps/reverse-geocode", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({ lat: targetLat, lng: targetLng }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as GeocodedLocationPayload;
          setLocationInfo(data);
          onLocationChange?.(data);
        }
      } catch {
        // Offline fallback
      } finally {
        setGeocodingBusy(false);
      }
    },
    [getAuthHeaders, onLocationChange]
  );

  // Mount full interactive Google Maps JS API whenever user has saved a Google Maps Key in Settings
  useEffect(() => {
    if (!jsKey || !mapContainerRef.current) {
      setMapsReady(false);
      return;
    }
    let cancelled = false;

    (async () => {
      const ok = await loadGoogleMapsScript(jsKey);
      if (!ok || cancelled || !mapContainerRef.current) return;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const gmaps = (window as any).google.maps;
      const [{ Map }, { AdvancedMarkerElement, PinElement }] = await Promise.all([
        gmaps.importLibrary("maps"),
        gmaps.importLibrary("marker"),
      ]);

      if (cancelled || !mapContainerRef.current) return;

      const map = new Map(mapContainerRef.current, {
        center: { lat, lng },
        zoom,
        mapId,
        mapTypeId: mapType,
        streetViewControl: false,
        fullscreenControl: false,
        mapTypeControl: false,
        clickableIcons: false,
      });

      mapInstanceRef.current = map;

      if (interactivePin) {
        const pin = new PinElement({
          background: "#141413",
          borderColor: "#FFFFFF",
          glyphColor: "#FFFFFF",
          scale: 1.05,
        });

        const marker = new AdvancedMarkerElement({
          map,
          position: { lat, lng },
          gmpDraggable: true,
          title: "Drag pin to exact issue coordinates",
          content: pin.element,
        });

        marker.addListener("dragend", () => {
          const pos = marker.position;
          if (!pos) return;
          const nextLat = typeof pos.lat === "function" ? pos.lat() : pos.lat;
          const nextLng = typeof pos.lng === "function" ? pos.lng() : pos.lng;
          void runReverseGeocode(nextLat, nextLng);
        });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        map.addListener("click", (e: any) => {
          if (!e.latLng) return;
          const nextLat = e.latLng.lat();
          const nextLng = e.latLng.lng();
          marker.position = { lat: nextLat, lng: nextLng };
          void runReverseGeocode(nextLat, nextLng);
        });

        primaryMarkerRef.current = marker;
      }

      setMapsReady(true);
    })();

    return () => {
      cancelled = true;
    };
    // Re-initialize when jsKey or mapId changes via Settings
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jsKey, mapId]);

  useEffect(() => {
    if (!mapsReady || !mapInstanceRef.current) return;
    mapInstanceRef.current.panTo({ lat, lng });
    if (primaryMarkerRef.current) {
      primaryMarkerRef.current.position = { lat, lng };
    }
  }, [lat, lng, mapsReady]);

  useEffect(() => {
    if (!mapsReady || !mapInstanceRef.current) return;
    mapInstanceRef.current.setMapTypeId(mapType);
  }, [mapType, mapsReady]);

  useEffect(() => {
    if (!mapsReady || !mapInstanceRef.current || !jsKey) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const gmaps = (window as any).google?.maps;
    if (!gmaps) return;

    const overlays = mapInstanceRef.current.overlayMapTypes;
    overlays.clear();

    if (aqiOverlayOn) {
      const aqiLayer = new gmaps.ImageMapType({
        getTileUrl: (coord: { x: number; y: number }, tileZoom: number) =>
          `https://airquality.googleapis.com/v1/mapTypes/UAQI_RED_GREEN/heatmapTiles/${tileZoom}/${coord.x}/${coord.y}?key=${encodeURIComponent(
            jsKey
          )}`,
        tileSize: new gmaps.Size(256, 256),
        opacity: 0.45,
        name: "Live Air Quality Heatmap",
      });
      overlays.push(aqiLayer);
    }
  }, [aqiOverlayOn, mapsReady, jsKey]);

  useEffect(() => {
    if (!mapsReady || !mapInstanceRef.current) return;
    let active = true;

    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const gmaps = (window as any).google?.maps;
      if (!gmaps) return;
      const { AdvancedMarkerElement, PinElement } = await gmaps.importLibrary("marker");
      if (!active) return;

      for (const old of reportMarkersRef.current) {
        old.map = null;
      }
      reportMarkersRef.current = [];

      for (const m of markers) {
        const color = SEVERITY_HEX[m.severity ?? "medium"] ?? "#0F4C81";
        const pin = new PinElement({
          background: m.selected ? "#141413" : color,
          borderColor: "#FFFFFF",
          glyphColor: "#FFFFFF",
          scale: m.selected ? 1.15 : 0.92,
        });
        const adv = new AdvancedMarkerElement({
          map: mapInstanceRef.current,
          position: { lat: m.lat, lng: m.lng },
          title: m.title,
          content: pin.element,
        });
        adv.addListener("gmp-click", () => {
          onMarkerSelect?.(m.id);
        });
        reportMarkersRef.current.push(adv);
      }
    })();

    return () => {
      active = false;
    };
  }, [markers, mapsReady, onMarkerSelect]);

  // Debounced Places Autocomplete search across India
  useEffect(() => {
    if (!showSearch || searchQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const resp = await fetch(
          `/api/v1/maps/autocomplete?q=${encodeURIComponent(searchQuery)}&lat=${lat}&lng=${lng}`,
          { headers: getAuthHeaders() }
        );
        if (resp.ok) {
          const data = (await resp.json()) as { suggestions?: PlaceSuggestion[] };
          setSuggestions(data.suggestions ?? []);
          setSearchOpen(true);
        }
      } catch {
        setSuggestions([]);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery, lat, lng, showSearch, getAuthHeaders]);

  const handleSelectSuggestion = async (s: PlaceSuggestion) => {
    setSearchOpen(false);
    setSearchQuery(s.title);

    if (typeof s.lat === "number" && typeof s.lng === "number") {
      await runReverseGeocode(s.lat, s.lng);
      return;
    }
    try {
      const resp = await fetch(
        `/api/v1/maps/autocomplete?placeId=${encodeURIComponent(s.placeId)}`,
        { headers: getAuthHeaders() }
      );
      if (resp.ok) {
        const data = (await resp.json()) as { place?: GeocodedLocationPayload };
        if (data.place) {
          setLocationInfo(data.place);
          onLocationChange?.(data.place);
        }
      }
    } catch {
      // Ignore
    }
  };

  const handleUseLiveGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setGpsBusy(false);
        setGpsAccuracy(Math.round(pos.coords.accuracy));
        await runReverseGeocode(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setGpsBusy(false);
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    );
  };

  // Live Google Maps Embed URL (works immediately with real streets & satellite view even before adding an API key in Settings!)
  const liveGoogleEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    `${lat},${lng}`
  )}&t=${mapType === "hybrid" ? "k" : "m"}&z=${zoom}&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="space-y-3">
      {/* Top Bar: Places Search + Exact GPS Lock + Satellite / AQI Controls */}
      <div className="flex flex-col gap-2 sm:flex-row">
        {showSearch && (
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => suggestions.length > 0 && setSearchOpen(true)}
              placeholder="Search street, ward, PIN code, or landmark..."
              className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-white pr-3.5 pl-10 text-xs text-[#141413] outline-none focus:border-[#141413]"
            />
            {searchOpen && suggestions.length > 0 && (
              <div className="absolute inset-x-0 top-12 z-30 overflow-hidden rounded-xl border border-[#E5E2DA] bg-white shadow-md">
                {suggestions.map((s) => (
                  <button
                    key={s.placeId}
                    type="button"
                    onClick={() => handleSelectSuggestion(s)}
                    className="flex w-full items-start gap-2.5 border-b border-[#EFEDE6] px-3.5 py-2.5 text-left last:border-b-0 hover:bg-[#F6F5F0]"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F4C81]" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#141413]">
                        {s.title}
                      </div>
                      <div className="truncate text-[11px] text-[#78716C]">{s.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleUseLiveGps}
            disabled={gpsBusy}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#141413] px-3.5 text-xs font-semibold text-white hover:bg-[#292524] disabled:opacity-60 sm:flex-none"
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>{gpsBusy ? "Locking GPS..." : "Use exact GPS"}</span>
          </button>

          <button
            type="button"
            onClick={() => setMapType(mapType === "roadmap" ? "hybrid" : "roadmap")}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs font-medium text-[#141413] hover:border-[#141413]"
            title="Toggle Satellite View"
          >
            <Layers className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {mapType === "roadmap" ? "Satellite" : "Street"}
            </span>
          </button>

          {mapsReady && showAqiLayerToggle && (
            <button
              type="button"
              onClick={() => setAqiOverlayOn(!aqiOverlayOn)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium ${
                aqiOverlayOn
                  ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                  : "border-[#E5E2DA] bg-white text-[#141413] hover:border-[#141413]"
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AQI Layer</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Google Maps Viewport: Programmable Maps JS (with saved key) OR Live Embedded Google Map */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-[#E5E2DA] bg-[#ECE9E0] ${heightClass}`}
      >
        {jsKey ? (
          <div ref={mapContainerRef} className="h-full w-full" />
        ) : (
          <iframe
            title="Live Google Map"
            src={liveGoogleEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full w-full border-0"
          />
        )}

        {/* Quiet Bottom-Right Controls: Open in Google Maps + Optional Key Settings */}
        <div className="absolute right-3 bottom-6 z-20 flex flex-wrap items-center gap-1.5 sm:bottom-3">
          {!jsKey && (
            <Link
              href="/settings"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DA] bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-[#44403C] shadow-sm hover:border-[#141413] hover:text-[#141413]"
            >
              <Settings className="h-3 w-3" />
              <span>Interactive pins in Settings</span>
            </Link>
          )}
          <a
            href={`https://www.google.com/maps?q=${lat},${lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DA] bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#141413] shadow-sm hover:bg-[#F6F5F0]"
          >
            <span>Open Google Maps</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Clickable Ward Case Quick-Jump Pills (Clean Wrap, Zero Horizontal Scroll) */}
      {markers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {markers.map((m) => {
            const dot = SEVERITY_HEX[m.severity ?? "medium"] ?? "#0F4C81";
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onMarkerSelect?.(m.id)}
                className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                  m.selected
                    ? "border-[#141413] bg-[#141413] text-white"
                    : "border-[#E5E2DA] bg-white text-[#44403C] hover:border-[#141413]"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: m.selected ? "#FFFFFF" : dot }}
                />
                <span>{m.id}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Verified Coordinate & Geocoded Address Bar */}
      <div className="flex flex-col justify-between gap-2 rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums font-semibold text-[#141413]">
              {lat.toFixed(5)}° N, {lng.toFixed(5)}° E
            </span>
            {gpsAccuracy !== null && (
              <span className="text-[11px] font-medium text-[#15803D]">
                · GPS +/- {gpsAccuracy}m
              </span>
            )}
            {locationInfo?.plusCode && (
              <span className="text-[11px] text-[#57534E]">· Plus Code {locationInfo.plusCode}</span>
            )}
          </div>
          <div className="truncate text-[11px] text-[#57534E]">
            {geocodingBusy
              ? "Resolving exact street address and nearby landmarks..."
              : locationInfo
              ? `${locationInfo.streetAddress}${
                  locationInfo.postalCode ? ` (${locationInfo.postalCode})` : ""
                } · ${locationInfo.nearestLandmark}`
              : "Tap 'Use exact GPS' or search a street to lock verified coordinates."}
          </div>
        </div>

        <div className="shrink-0 text-[11px] font-medium text-[#78716C]">
          {mapsReady
            ? "Google Maps Interactive"
            : locationInfo?.source === "google_maps_geocoding"
            ? "Google Maps Verified"
            : "Live Google Map"}
        </div>
      </div>
    </div>
  );
}
