import { CITY_AQI_PROFILES, CityAqiProfile, getNaqiBandMeta } from "@/data/civic-data";

export interface ReverseGeocodeResult {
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
  nearSensitiveSite: {
    name: string;
    type: string;
    distanceMeters: number;
  } | null;
  coordLabel: string;
  source: "google_maps_geocoding" | "openstreetmap_nominatim" | "ward_fallback";
}

export interface PlaceSuggestion {
  placeId: string;
  title: string;
  subtitle: string;
  lat?: number;
  lng?: number;
  source: "google_places_new" | "openstreetmap_nominatim";
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatCoords(lat: number, lng: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(5)}° ${ns}, ${Math.abs(lng).toFixed(5)}° ${ew}`;
}

const CITY_STATE_FALLBACK: Record<string, string> = {
  "delhi-south": "Delhi",
  "bengaluru-east": "Karnataka",
  "mumbai-west": "Maharashtra",
  "pune-central": "Maharashtra",
};

function stateForCity(city: CityAqiProfile): string {
  return CITY_STATE_FALLBACK[city.id] ?? "India";
}

export function findNearestCityProfile(lat: number, lng: number): CityAqiProfile {
  let best = CITY_AQI_PROFILES[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const city of CITY_AQI_PROFILES) {
    const d = haversineMeters(lat, lng, city.lat, city.lng);
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  return best;
}

/**
 * Reverse geocode exact lat/lng via Google Maps Geocoding API + Google Places API (New),
 * with automatic OpenStreetMap Nominatim live fallback when no server key is configured.
 */
export async function reverseGeocodeLocation(
  lat: number,
  lng: number,
  fallbackCityId?: string,
  apiKeyOverride?: string
): Promise<ReverseGeocodeResult> {
  const serverKey = apiKeyOverride?.trim() || process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim();
  const fallbackCity =
    CITY_AQI_PROFILES.find((c) => c.id === fallbackCityId) ?? findNearestCityProfile(lat, lng);

  if (serverKey) {
    try {
      const geoUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(
        `${lat},${lng}`
      )}&language=en&key=${encodeURIComponent(serverKey)}`;

      const [geoResp, placesResp] = await Promise.all([
        fetch(geoUrl, { signal: AbortSignal.timeout(4500) }),
        fetch("https://places.googleapis.com/v1/places:searchNearby", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": serverKey,
            "X-Goog-FieldMask": "places.displayName,places.types,places.location",
          },
          body: JSON.stringify({
            includedTypes: [
              "school",
              "primary_school",
              "secondary_school",
              "hospital",
              "park",
              "transit_station",
              "bus_station",
            ],
            maxResultCount: 4,
            rankPreference: "DISTANCE",
            locationRestriction: {
              circle: {
                center: { latitude: lat, longitude: lng },
                radius: 350,
              },
            },
          }),
          signal: AbortSignal.timeout(4000),
        }).catch(() => null),
      ]);

      let nearSensitiveSite: ReverseGeocodeResult["nearSensitiveSite"] = null;
      let nearestLandmark = "";

      if (placesResp && placesResp.ok) {
        const pJson = (await placesResp.json()) as {
          places?: Array<{
            displayName?: { text?: string };
            types?: string[];
            location?: { latitude?: number; longitude?: number };
          }>;
        };
        const first = pJson.places?.[0];
        if (first?.displayName?.text) {
          const dist =
            first.location?.latitude && first.location?.longitude
              ? haversineMeters(lat, lng, first.location.latitude, first.location.longitude)
              : 120;
          nearestLandmark = `Near ${first.displayName.text} (${dist}m)`;
          const sensitiveType = (first.types ?? []).find((t) =>
            ["school", "primary_school", "secondary_school", "hospital", "park"].includes(t)
          );
          if (sensitiveType) {
            nearSensitiveSite = {
              name: first.displayName.text,
              type: sensitiveType.replaceAll("_", " "),
              distanceMeters: dist,
            };
          }
        }
      }

      if (geoResp.ok) {
        const geoJson = (await geoResp.json()) as {
          status?: string;
          plus_code?: { compound_code?: string; global_code?: string };
          results?: Array<{
            formatted_address?: string;
            address_components?: Array<{
              long_name: string;
              short_name: string;
              types: string[];
            }>;
          }>;
        };
        const top = geoJson.results?.[0];
        if (geoJson.status === "OK" && top) {
          const comps = top.address_components ?? [];
          const pick = (...types: string[]) =>
            comps.find((c) => types.some((t) => c.types.includes(t)))?.long_name ?? "";

          const route = pick("route", "premise", "point_of_interest");
          const sublocality = pick(
            "sublocality_level_1",
            "sublocality_level_2",
            "sublocality",
            "neighborhood"
          );
          const locality = pick("locality", "administrative_area_level_2") || fallbackCity.city;
          const state = pick("administrative_area_level_1") || stateForCity(fallbackCity);
          const postalCode = pick("postal_code");
          const plusCode =
            geoJson.plus_code?.compound_code ?? geoJson.plus_code?.global_code ?? null;

          const streetAddress = [route, sublocality].filter(Boolean).join(", ") || top.formatted_address || fallbackCity.ward;

          return {
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6)),
            formattedAddress: top.formatted_address ?? `${streetAddress}, ${locality}`,
            streetAddress,
            wardOrLocality: sublocality || locality,
            city: locality,
            state,
            postalCode,
            plusCode,
            nearestLandmark: nearestLandmark || (route ? `Along ${route}` : `Near ${sublocality || locality}`),
            nearSensitiveSite,
            coordLabel: formatCoords(lat, lng),
            source: "google_maps_geocoding",
          };
        }
      }
    } catch {
      // Fall through to live OpenStreetMap Nominatim fallback
    }
  }

  // Live free reverse-geocoding fallback (OpenStreetMap Nominatim) when Google server key is absent
  try {
    const nomResp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        String(lat)
      )}&lon=${encodeURIComponent(String(lng))}&zoom=18&addressdetails=1`,
      {
        headers: {
          "User-Agent": "CivicAI-India-PWA/1.0 (civic-reporting-location-lookup)",
          "Accept-Language": "en",
        },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (nomResp.ok) {
      const nom = (await nomResp.json()) as {
        display_name?: string;
        name?: string;
        address?: Record<string, string>;
      };
      const addr = nom.address ?? {};
      const road = addr.road || addr.pedestrian || addr.residential || addr.highway || "";
      const sublocality =
        addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || fallbackCity.ward;
      const city = addr.city || addr.town || addr.county || addr.state_district || fallbackCity.city;
      const state = addr.state || stateForCity(fallbackCity);
      const postalCode = addr.postcode || "";
      const streetAddress = [road, sublocality].filter(Boolean).join(", ") || nom.display_name || fallbackCity.ward;

      return {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        formattedAddress: nom.display_name || `${streetAddress}, ${city}`,
        streetAddress,
        wardOrLocality: sublocality,
        city,
        state,
        postalCode,
        plusCode: null,
        nearestLandmark: nom.name ? `Near ${nom.name}` : road ? `Along ${road}` : `Near ${sublocality}`,
        nearSensitiveSite: null,
        coordLabel: formatCoords(lat, lng),
        source: "openstreetmap_nominatim",
      };
    }
  } catch {
    // Offline fallback
  }

  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    formattedAddress: `${fallbackCity.ward}, ${fallbackCity.city}, ${stateForCity(fallbackCity)}`,
    streetAddress: fallbackCity.ward,
    wardOrLocality: fallbackCity.ward,
    city: fallbackCity.city,
    state: stateForCity(fallbackCity),
    postalCode: "",
    plusCode: null,
    nearestLandmark: `Near ${fallbackCity.ward}`,
    nearSensitiveSite: null,
    coordLabel: formatCoords(lat, lng),
    source: "ward_fallback",
  };
}

/**
 * Autocomplete Indian streets, wards, and landmarks via Google Places API (New),
 * with OpenStreetMap Nominatim live fallback when no server key is configured.
 */
export async function autocompleteIndianPlaces(
  query: string,
  biasLat?: number,
  biasLng?: number,
  apiKeyOverride?: string
): Promise<PlaceSuggestion[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const serverKey = apiKeyOverride?.trim() || process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim();
  if (serverKey) {
    try {
      const payload: Record<string, unknown> = {
        input: clean,
        includedRegionCodes: ["in"],
        languageCode: "en",
      };
      if (typeof biasLat === "number" && typeof biasLng === "number") {
        payload.locationBias = {
          circle: {
            center: { latitude: biasLat, longitude: biasLng },
            radius: 35000,
          },
        };
      }
      const resp = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": serverKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000),
      });
      if (resp.ok) {
        const json = (await resp.json()) as {
          suggestions?: Array<{
            placePrediction?: {
              placeId?: string;
              structuredFormat?: {
                mainText?: { text?: string };
                secondaryText?: { text?: string };
              };
              text?: { text?: string };
            };
          }>;
        };
        const out: PlaceSuggestion[] = [];
        for (const s of json.suggestions ?? []) {
          const pred = s.placePrediction;
          if (!pred?.placeId) continue;
          out.push({
            placeId: pred.placeId,
            title: pred.structuredFormat?.mainText?.text ?? pred.text?.text ?? clean,
            subtitle: pred.structuredFormat?.secondaryText?.text ?? "India",
            source: "google_places_new",
          });
        }
        if (out.length > 0) return out.slice(0, 6);
      }
    } catch {
      // Fall through to Nominatim
    }
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&addressdetails=1&q=${encodeURIComponent(
      clean
    )}`;
    const resp = await fetch(url, {
      headers: {
        "User-Agent": "CivicAI-India-PWA/1.0 (civic-reporting-place-search)",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(4000),
    });
    if (resp.ok) {
      const items = (await resp.json()) as Array<{
        place_id: number;
        display_name: string;
        name?: string;
        lat: string;
        lon: string;
      }>;
      return items.map((item) => {
        const parts = item.display_name.split(",").map((p) => p.trim());
        return {
          placeId: `osm:${item.place_id}`,
          title: item.name || parts[0] || clean,
          subtitle: parts.slice(1, 4).join(", "),
          lat: Number(item.lat),
          lng: Number(item.lon),
          source: "openstreetmap_nominatim",
        };
      });
    }
  } catch {
    // Offline
  }

  return [];
}

/**
 * Resolve a Google Place ID to verified latitude/longitude and full address details.
 */
export async function resolveGooglePlaceDetails(
  placeId: string,
  apiKeyOverride?: string
): Promise<ReverseGeocodeResult | null> {
  const serverKey = apiKeyOverride?.trim() || process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim();
  if (!serverKey || placeId.startsWith("osm:")) return null;

  try {
    const resp = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          "X-Goog-Api-Key": serverKey,
          "X-Goog-FieldMask":
            "id,displayName,formattedAddress,location,addressComponents,plusCode",
        },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!resp.ok) return null;
    const place = (await resp.json()) as {
      displayName?: { text?: string };
      formattedAddress?: string;
      location?: { latitude?: number; longitude?: number };
      plusCode?: { compoundCode?: string; globalCode?: string };
      addressComponents?: Array<{ longText?: string; types?: string[] }>;
    };
    const lat = place.location?.latitude;
    const lng = place.location?.longitude;
    if (typeof lat !== "number" || typeof lng !== "number") return null;

    const comps = place.addressComponents ?? [];
    const pick = (...types: string[]) =>
      comps.find((c) => types.some((t) => c.types?.includes(t)))?.longText ?? "";
    const fallbackCity = findNearestCityProfile(lat, lng);

    const sublocality = pick("sublocality_level_1", "sublocality", "neighborhood") || fallbackCity.ward;
    const city = pick("locality", "administrative_area_level_2") || fallbackCity.city;
    const state = pick("administrative_area_level_1") || stateForCity(fallbackCity);
    const postalCode = pick("postal_code");

    return {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      formattedAddress: place.formattedAddress ?? `${place.displayName?.text ?? ""}, ${city}`,
      streetAddress: place.displayName?.text
        ? `${place.displayName.text}, ${sublocality}`
        : place.formattedAddress ?? sublocality,
      wardOrLocality: sublocality,
      city,
      state,
      postalCode,
      plusCode: place.plusCode?.compoundCode ?? place.plusCode?.globalCode ?? null,
      nearestLandmark: place.displayName?.text ? `At ${place.displayName.text}` : `Near ${sublocality}`,
      nearSensitiveSite: null,
      coordLabel: formatCoords(lat, lng),
      source: "google_maps_geocoding",
    };
  } catch {
    return null;
  }
}

/**
 * Compute India CPCB NAQI sub-index from PM2.5 (ug/m3) for live fallback calculations.
 */
function pm25ToIndiaNaqi(pm25: number): number {
  const bp: Array<[number, number, number, number]> = [
    [0, 30, 0, 50],
    [30, 60, 51, 100],
    [60, 90, 101, 200],
    [90, 120, 201, 300],
    [120, 250, 301, 400],
    [250, 500, 401, 500],
  ];
  const clamped = Math.max(0, Math.min(500, pm25));
  for (const [cLo, cHi, iLo, iHi] of bp) {
    if (clamped <= cHi) {
      return Math.round(((iHi - iLo) / (cHi - cLo)) * (clamped - cLo) + iLo);
    }
  }
  return 500;
}

function degToCompass(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(((deg % 360) / 45)) % 8];
}

/**
 * Live hyperlocal Air Quality + Weather lookup for exact coordinates:
 * 1) Google Maps Air Quality API v1 + Google Maps Weather API v1 (when GOOGLE_MAPS_SERVER_API_KEY is set)
 * 2) Open-Meteo Air Quality & Weather API (free live coordinate lookup)
 * 3) Offline CPCB city snapshot fallback
 */
export async function fetchLiveAirAndWeather(
  lat: number,
  lng: number,
  baseProfile: CityAqiProfile,
  apiKeyOverride?: string
) {
  const serverKey = apiKeyOverride?.trim() || process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim();
  let naqi = baseProfile.naqi;
  let pm25 = baseProfile.pm25;
  let pm10 = baseProfile.pm10;
  let no2 = baseProfile.no2;
  let so2 = baseProfile.so2;
  let co = baseProfile.co;
  let o3 = baseProfile.o3;
  let nh3 = baseProfile.nh3;
  let tempC = baseProfile.tempC;
  let windSpeedKmh = baseProfile.windSpeedKmh;
  let windDir = baseProfile.windDir;
  let healthAdvice: string | null = null;
  let source: "google_air_quality_weather_api" | "open_meteo_live" | "cpcb_cached" = "cpcb_cached";
  let hourlyForecast = baseProfile.hourlyForecast;

  if (serverKey) {
    try {
      const [aqResp, weatherResp] = await Promise.all([
        fetch(
          `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(
            serverKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              universalAqi: true,
              location: { latitude: lat, longitude: lng },
              extraComputations: [
                "LOCAL_AQI",
                "POLLUTANTS_CONCENTRATION",
                "DOMINANT_POLLUTANT_CONCENTRATION",
                "HEALTH_RECOMMENDATIONS",
              ],
              languageCode: "en",
            }),
            signal: AbortSignal.timeout(4500),
          }
        ),
        fetch(
          `https://weather.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(
            serverKey
          )}&location.latitude=${encodeURIComponent(String(lat))}&location.longitude=${encodeURIComponent(
            String(lng)
          )}`,
          { signal: AbortSignal.timeout(4000) }
        ).catch(() => null),
      ]);

      if (aqResp.ok) {
        const aq = (await aqResp.json()) as {
          indexes?: Array<{ code?: string; aqi?: number }>;
          pollutants?: Array<{ code?: string; concentration?: { value?: number } }>;
          healthRecommendations?: { generalPopulation?: string };
        };
        const indIdx = aq.indexes?.find((i) => i.code === "ind_cpcb") ?? aq.indexes?.[0];
        if (typeof indIdx?.aqi === "number") {
          naqi = Math.round(indIdx.aqi);
          source = "google_air_quality_weather_api";
        }
        const getPol = (code: string) =>
          aq.pollutants?.find((p) => p.code === code)?.concentration?.value;
        if (typeof getPol("pm25") === "number") pm25 = Number(getPol("pm25")!.toFixed(1));
        if (typeof getPol("pm10") === "number") pm10 = Number(getPol("pm10")!.toFixed(1));
        if (typeof getPol("no2") === "number") no2 = Number(getPol("no2")!.toFixed(1));
        if (typeof getPol("so2") === "number") so2 = Number(getPol("so2")!.toFixed(1));
        if (typeof getPol("co") === "number") co = Number((getPol("co")! / 1000).toFixed(2));
        if (typeof getPol("o3") === "number") o3 = Number(getPol("o3")!.toFixed(1));
        if (typeof getPol("nh3") === "number") nh3 = Number(getPol("nh3")!.toFixed(1));
        if (aq.healthRecommendations?.generalPopulation) {
          healthAdvice = aq.healthRecommendations.generalPopulation;
        }
      }

      if (weatherResp && weatherResp.ok) {
        const w = (await weatherResp.json()) as {
          temperature?: { degrees?: number };
          wind?: {
            speed?: { value?: number };
            direction?: { cardinal?: string; degrees?: number };
          };
        };
        if (typeof w.temperature?.degrees === "number") {
          tempC = Number(w.temperature.degrees.toFixed(1));
        }
        if (typeof w.wind?.speed?.value === "number") {
          windSpeedKmh = Number(w.wind.speed.value.toFixed(1));
        }
        if (w.wind?.direction?.cardinal) {
          windDir = w.wind.direction.cardinal.replace("NORTH", "N").replace("SOUTH", "S").replace("EAST", "E").replace("WEST", "W").replaceAll("_", "");
        } else if (typeof w.wind?.direction?.degrees === "number") {
          windDir = degToCompass(w.wind.direction.degrees);
        }
      }
    } catch {
      // Fall through to Open-Meteo live fallback
    }
  }

  if (source === "cpcb_cached") {
    try {
      const [omAq, omW] = await Promise.all([
        fetch(
          `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&hourly=pm2_5&forecast_days=1`,
          { signal: AbortSignal.timeout(3500) }
        ),
        fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,wind_speed_10m,wind_direction_10m`,
          { signal: AbortSignal.timeout(3500) }
        ).catch(() => null),
      ]);

      if (omAq.ok) {
        const d = (await omAq.json()) as {
          current?: {
            pm2_5?: number;
            pm10?: number;
            nitrogen_dioxide?: number;
            sulphur_dioxide?: number;
            carbon_monoxide?: number;
            ozone?: number;
          };
          hourly?: { time?: string[]; pm2_5?: number[] };
        };
        if (typeof d.current?.pm2_5 === "number") {
          pm25 = Number(d.current.pm2_5.toFixed(1));
          naqi = pm25ToIndiaNaqi(pm25);
          source = "open_meteo_live";
        }
        if (typeof d.current?.pm10 === "number") pm10 = Number(d.current.pm10.toFixed(1));
        if (typeof d.current?.nitrogen_dioxide === "number") no2 = Number(d.current.nitrogen_dioxide.toFixed(1));
        if (typeof d.current?.sulphur_dioxide === "number") so2 = Number(d.current.sulphur_dioxide.toFixed(1));
        if (typeof d.current?.carbon_monoxide === "number") co = Number((d.current.carbon_monoxide / 1000).toFixed(2));
        if (typeof d.current?.ozone === "number") o3 = Number(d.current.ozone.toFixed(1));

        if (d.hourly?.time && d.hourly?.pm2_5 && d.hourly.pm2_5.length >= 21) {
          const slots = [6, 9, 12, 15, 18, 21, 23];
          const labels = ["6 AM", "9 AM", "12 PM", "3 PM", "6 PM", "9 PM", "12 AM"];
          hourlyForecast = slots.map((idx, i) => ({
            hour: labels[i],
            aqi: pm25ToIndiaNaqi(d.hourly!.pm2_5![idx] ?? pm25),
          }));
        }
      }

      if (omW && omW.ok) {
        const w = (await omW.json()) as {
          current?: { temperature_2m?: number; wind_speed_10m?: number; wind_direction_10m?: number };
        };
        if (typeof w.current?.temperature_2m === "number") tempC = Number(w.current.temperature_2m.toFixed(1));
        if (typeof w.current?.wind_speed_10m === "number") windSpeedKmh = Number(w.current.wind_speed_10m.toFixed(1));
        if (typeof w.current?.wind_direction_10m === "number") windDir = degToCompass(w.current.wind_direction_10m);
      }
    } catch {
      // Offline CPCB snapshot fallback
    }
  }

  const band = getNaqiBandMeta(naqi);
  const grapStage: 0 | 1 | 2 | 3 | 4 =
    naqi >= 451 ? 4 : naqi >= 401 ? 3 : naqi >= 301 ? 2 : naqi >= 201 ? 1 : 0;

  return {
    ...baseProfile,
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    naqi,
    category: band.label,
    grapStage,
    pm25,
    pm10,
    no2,
    so2,
    co,
    o3,
    nh3,
    tempC,
    windSpeedKmh,
    windDir,
    hourlyForecast,
    healthAdvice,
    whoPm25Multiplier: Number((pm25 / 15).toFixed(1)),
    band,
    source,
    fetchedAt: new Date().toISOString(),
  };
}
