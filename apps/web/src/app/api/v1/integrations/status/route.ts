import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const headerAiKey = req.headers.get("x-civic-ai-key")?.trim();
  const headerMapsKey = req.headers.get("x-civic-maps-key")?.trim();

  const hasAiKey = Boolean(headerAiKey || process.env.GEMINI_API_KEY?.trim());
  const hasMapsServerKey = Boolean(headerMapsKey || process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim());
  const hasMapsJsKey = Boolean(headerMapsKey || process.env.NEXT_PUBLIC_GOOGLE_MAPS_JS_KEY?.trim());

  return NextResponse.json({
    civicAiLive: {
      configured: hasAiKey,
      source: headerAiKey ? "browser_settings" : hasAiKey ? "server_config" : "standby",
      label: "Civic AI Live Voice & Camera",
    },
    civicAiVision: {
      configured: hasAiKey,
      source: headerAiKey ? "browser_settings" : hasAiKey ? "server_config" : "local_triage",
      label: "Civic AI Vision & Sarthi Engine",
    },
    googleMapsLive: {
      configured: hasMapsJsKey,
      label: "Live Google Map",
    },
    locationGeocoding: {
      configured: hasMapsServerKey,
      label: "Google Maps Geocoding & Places",
    },
    airAndWeather: {
      configured: hasMapsServerKey,
      label: "Air Quality & Weather Telemetry",
    },
    checkedAt: new Date().toISOString(),
  });
}
