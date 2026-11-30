import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { findNearestCityProfile, reverseGeocodeLocation } from "@/lib/server/maps-helpers";

const ReverseSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  cityId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = ReverseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid latitude and longitude are required", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const mapsKeyOverride = req.headers.get("x-civic-maps-key")?.trim() || undefined;
  const { lat, lng, cityId } = parsed.data;
  const geocoded = await reverseGeocodeLocation(lat, lng, cityId, mapsKeyOverride);
  const nearestCity = findNearestCityProfile(lat, lng);

  return NextResponse.json({
    ...geocoded,
    suggestedCityId: nearestCity.id,
    municipalDirectory: nearestCity.municipalDirectory,
  });
}

export async function GET(req: NextRequest) {
  const latParam = Number(req.nextUrl.searchParams.get("lat"));
  const lngParam = Number(req.nextUrl.searchParams.get("lng"));
  const cityId = req.nextUrl.searchParams.get("cityId") || undefined;

  if (!Number.isFinite(latParam) || !Number.isFinite(lngParam)) {
    return NextResponse.json({ error: "Query parameters lat and lng are required" }, { status: 400 });
  }

  const mapsKeyOverride = req.headers.get("x-civic-maps-key")?.trim() || undefined;
  const geocoded = await reverseGeocodeLocation(latParam, lngParam, cityId, mapsKeyOverride);
  const nearestCity = findNearestCityProfile(latParam, lngParam);

  return NextResponse.json({
    ...geocoded,
    suggestedCityId: nearestCity.id,
    municipalDirectory: nearestCity.municipalDirectory,
  });
}
