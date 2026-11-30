import { NextRequest, NextResponse } from "next/server";
import {
  autocompleteIndianPlaces,
  resolveGooglePlaceDetails,
} from "@/lib/server/maps-helpers";

export async function GET(req: NextRequest) {
  const mapsKeyOverride = req.headers.get("x-civic-maps-key")?.trim() || undefined;
  const placeId = req.nextUrl.searchParams.get("placeId")?.trim();
  if (placeId) {
    const details = await resolveGooglePlaceDetails(placeId, mapsKeyOverride);
    if (!details) {
      return NextResponse.json({ error: "Could not resolve place coordinates" }, { status: 404 });
    }
    return NextResponse.json({ place: details });
  }

  const q = req.nextUrl.searchParams.get("q") || "";
  const latStr = req.nextUrl.searchParams.get("lat");
  const lngStr = req.nextUrl.searchParams.get("lng");
  const lat = latStr ? Number(latStr) : undefined;
  const lng = lngStr ? Number(lngStr) : undefined;

  const suggestions = await autocompleteIndianPlaces(
    q,
    Number.isFinite(lat) ? lat : undefined,
    Number.isFinite(lng) ? lng : undefined,
    mapsKeyOverride
  );

  return NextResponse.json({ suggestions });
}
