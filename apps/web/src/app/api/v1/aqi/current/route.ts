import { NextRequest, NextResponse } from "next/server";
import { CITY_AQI_PROFILES } from "@/data/civic-data";
import {
  fetchLiveAirAndWeather,
  findNearestCityProfile,
} from "@/lib/server/maps-helpers";

const spatialCache = new Map<string, { expiresAt: number; payload: unknown }>();

export async function GET(req: NextRequest) {
  const mapsKeyOverride = req.headers.get("x-civic-maps-key")?.trim() || undefined;
  const cityParam = req.nextUrl.searchParams.get("city");
  const latStr = req.nextUrl.searchParams.get("lat");
  const lngStr = req.nextUrl.searchParams.get("lng");
  const lat = latStr ? Number(latStr) : Number.NaN;
  const lng = lngStr ? Number(lngStr) : Number.NaN;

  const hasCustomCoords =
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  const baseProfile = hasCustomCoords
    ? findNearestCityProfile(lat, lng)
    : CITY_AQI_PROFILES.find((c) => c.id === (cityParam || "delhi-south")) ??
      CITY_AQI_PROFILES[0];

  const targetLat = hasCustomCoords ? lat : baseProfile.lat;
  const targetLng = hasCustomCoords ? lng : baseProfile.lng;

  const bucketLat = (Math.round(targetLat * 200) / 200).toFixed(3);
  const bucketLng = (Math.round(targetLng * 200) / 200).toFixed(3);
  const cacheKey = `${bucketLat}:${bucketLng}:${mapsKeyOverride ? "keyed" : "std"}:15m`;

  const cached = spatialCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(
      { ...(cached.payload as object), cacheHit: true },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  }

  const payload = await fetchLiveAirAndWeather(targetLat, targetLng, baseProfile, mapsKeyOverride);

  spatialCache.set(cacheKey, {
    expiresAt: Date.now() + 15 * 60 * 1000,
    payload,
  });

  return NextResponse.json(
    { ...payload, cacheHit: false },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
  );
}
