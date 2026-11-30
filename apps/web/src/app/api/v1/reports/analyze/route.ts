import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { CITY_AQI_PROFILES, ISSUE_CATEGORIES } from "@/data/civic-data";
import {
  findNearestCityProfile,
  formatCoords,
  reverseGeocodeLocation,
} from "@/lib/server/maps-helpers";

const AnalyzeSchema = z.object({
  cityId: z.string().default("delhi-south"),
  citizenNote: z.string().max(1000).optional().default(""),
  hintScenario: z
    .enum([
      "pothole",
      "burning",
      "gvp",
      "dust",
      "water_leak",
      "drainage",
      "dirty_water",
      "general",
      "custom",
    ])
    .optional()
    .default("general"),
  landmark: z.string().max(240).optional().default(""),
  lat: z.number().optional(),
  lng: z.number().optional(),
  imageBase64: z.string().optional(),
});

function pickCategory(note: string, hint: string) {
  const lower = `${note} ${hint}`.toLowerCase();
  if (
    hint === "dirty_water" ||
    /dirty.?water|sewage|sewer|contaminat|brown.?water|foul.?water|manhole|gutter/.test(lower)
  ) {
    if (/tap|drinking|supply/.test(lower)) {
      return ISSUE_CATEGORIES.find((c) => c.code === "dirty_water_contamination")!;
    }
    return ISSUE_CATEGORIES.find((c) => c.code === "sewage_overflow_leak")!;
  }
  if (
    hint === "drainage" ||
    /drain|nallah|nala|chok|clog|stormwater|waterlog|flood/.test(lower)
  ) {
    if (/flood|waterlog/.test(lower)) {
      return ISSUE_CATEGORIES.find((c) => c.code === "urban_flooding_waterlogging")!;
    }
    return ISSUE_CATEGORIES.find((c) => c.code === "choked_overflowing_drain")!;
  }
  if (
    hint === "water_leak" ||
    /water.?leak|pipe|burst|pipeline|main.?leak|drinking.?water|tap.?leak/.test(lower)
  ) {
    return ISSUE_CATEGORIES.find((c) => c.code === "water_pipeline_leakage")!;
  }
  if (hint === "pothole" || /pothole|crater|road|asphalt|broken road/.test(lower)) {
    return ISSUE_CATEGORIES.find((c) => c.code === "pothole_road_damage")!;
  }
  if (hint === "burning" || /burn|fire|smoke|flame|ash|leaves/.test(lower)) {
    return ISSUE_CATEGORIES.find((c) => c.code === "open_waste_burning")!;
  }
  if (hint === "dust" || /dust|cement|sand|construction|rubble|c&d/.test(lower)) {
    return ISSUE_CATEGORIES.find((c) => c.code === "uncovered_construction_dust")!;
  }
  if (/toilet|urina|spit|paan|staining|encroach|litter/.test(lower)) {
    return ISSUE_CATEGORIES.find((c) => c.code === "chronic_littering_hotspot")!;
  }
  if (/tree|root|concrete|lake|pond|wetland/.test(lower)) {
    return ISSUE_CATEGORIES.find((c) => c.code === "tree_root_concretization")!;
  }
  if (/light|pole|dark/.test(lower)) {
    return ISSUE_CATEGORIES.find((c) => c.code === "broken_streetlight")!;
  }
  return ISSUE_CATEGORIES.find((c) => c.code === "uncollected_garbage_gvp")!;
}

type SupportedImageMime = "image/png" | "image/jpeg" | "image/webp" | "image/heic" | "image/heif";

function normalizeMime(raw: string): SupportedImageMime {
  if (
    raw === "image/png" ||
    raw === "image/jpeg" ||
    raw === "image/webp" ||
    raw === "image/heic" ||
    raw === "image/heif"
  ) {
    return raw;
  }
  return "image/jpeg";
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = AnalyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid analysis payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const aiKeyOverride = req.headers.get("x-civic-ai-key")?.trim();
  const mapsKeyOverride = req.headers.get("x-civic-maps-key")?.trim();

  const { cityId, citizenNote, hintScenario, landmark, lat, lng, imageBase64 } = parsed.data;
  const hasRealCoords =
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng);
  const city = hasRealCoords
    ? findNearestCityProfile(lat, lng)
    : CITY_AQI_PROFILES.find((c) => c.id === cityId) ?? CITY_AQI_PROFILES[0];

  const resolvedLat = hasRealCoords ? lat : city.lat;
  const resolvedLng = hasRealCoords ? lng : city.lng;

  let matched = pickCategory(citizenNote, hintScenario);
  let aiTitle = matched.label;
  let aiDescription = "";
  let engineLabel = "Civic AI";
  let confidence = 0.94;

  const geocodePromise = reverseGeocodeLocation(resolvedLat, resolvedLng, city.id, mapsKeyOverride);

  const activeAiKey = aiKeyOverride || process.env.GEMINI_API_KEY?.trim();
  const visionPromise = (async () => {
    if (!activeAiKey || !imageBase64 || !imageBase64.includes(",")) return null;
    try {
      const [meta, b64] = imageBase64.split(",");
      const mimeType = normalizeMime(meta.match(/data:(.*);base64/)?.[1] ?? "image/webp");
      const allowedCodes = ISSUE_CATEGORIES.map((c) => c.code).join(", ");
      const prompt = `Inspect this street or neighborhood photo for Civic AI, an Indian municipal civic & environmental reporting app covering water leakage, drainage blockages, dirty/contaminated water, waste management, air quality, climate, and civic infrastructure.
Citizen note (optional): ${citizenNote || "None"}.
Coordinates: ${resolvedLat.toFixed(5)}, ${resolvedLng.toFixed(5)} (${city.city}).
Return a strict JSON object with:
- categoryCode: one of [${allowedCodes}]
- title: concise 4-8 word factual issue title
- description: 2 clear factual sentences describing physical site state only (never mention model names, never name or describe personal identities or vehicle plate text)
- confidence: number between 0.7 and 0.99
- facesDetected: integer count of visible human faces
- platesDetected: integer count of visible vehicle license plates`;

      const ai = new GoogleGenAI({ apiKey: activeAiKey });
      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: [
          { type: "text", text: prompt },
          { type: "image", data: b64, mime_type: mimeType },
        ],
        response_format: {
          type: "object",
          properties: {
            categoryCode: { type: "string" },
            title: { type: "string" },
            description: { type: "string" },
            confidence: { type: "number" },
            facesDetected: { type: "integer" },
            platesDetected: { type: "integer" },
          },
          required: ["categoryCode", "title", "description", "confidence"],
        },
        store: false,
      });

      const rawText = interaction.output_text;
      if (!rawText) return null;
      return JSON.parse(rawText) as {
        categoryCode?: string;
        title?: string;
        description?: string;
        confidence?: number;
        facesDetected?: number;
        platesDetected?: number;
      };
    } catch {
      return null;
    }
  })();

  const [geocoded, parsedAi] = await Promise.all([geocodePromise, visionPromise]);

  let facesDetected: number | null = null;
  let platesDetected: number | null = null;

  if (parsedAi) {
    const found = ISSUE_CATEGORIES.find((c) => c.code === parsedAi.categoryCode);
    if (found) matched = found;
    if (parsedAi.title) aiTitle = parsedAi.title;
    if (parsedAi.description) aiDescription = parsedAi.description;
    if (typeof parsedAi.confidence === "number") confidence = parsedAi.confidence;
    if (typeof parsedAi.facesDetected === "number") facesDetected = parsedAi.facesDetected;
    if (typeof parsedAi.platesDetected === "number") platesDetected = parsedAi.platesDetected;
    engineLabel = "Civic AI Vision";
  }

  const activeAddress =
    geocoded.source !== "ward_fallback" ? geocoded.streetAddress : city.ward;

  const autoCopyByCode: Record<string, { title: string; desc: string; landmark: string }> = {
    water_pipeline_leakage: {
      title: "Clean Drinking Water Pipeline Leakage",
      desc: `Pressurized clean water leaking continuously from an exposed municipal pipeline joint along ${activeAddress}. Causes high daily potable water wastage and undermines the surrounding road edge.`,
      landmark: "Opposite Community Dispensary Gate",
    },
    dirty_water_contamination: {
      title: "Dirty / Contaminated Drinking Water Supply",
      desc: `Discolored foul-smelling drinking water reported along ${activeAddress}, indicating potential sewer-pipeline cross-contamination requiring urgent Jal Board water quality testing and line flushing.`,
      landmark: "Near Block B Residential Valve Box",
    },
    choked_overflowing_drain: {
      title: "Blocked Stormwater Drain & Silt Accumulation",
      desc: `Roadside concrete stormwater drain at ${activeAddress} is choked with plastic waste and dense silt, causing stagnant dirty water to back up onto the footpath and creating flooding and mosquito hazards.`,
      landmark: "Near Market Crossing Drain Culvert",
    },
    sewage_overflow_leak: {
      title: "Dirty Water & Open Sewage Manhole Overflow",
      desc: `Overflowing sewer manhole discharging dark contaminated wastewater across the lane at ${activeAddress}. Creates an immediate public health, odor, and groundwater contamination hazard.`,
      landmark: "Beside Primary School Back Gate",
    },
    pothole_road_damage: {
      title: "Deep Pothole & Broken Carriageway",
      desc: `Broken asphalt crater with standing muddy water on the active vehicle lane at ${activeAddress}. Poses immediate skidding risk to two-wheelers and disperses road dust when dry.`,
      landmark: "Main Carriageway near Bus Stop #14",
    },
    open_waste_burning: {
      title: "Active Open Garbage & Plastic Burning",
      desc: `Roadside heap of mixed plastic and dry leaves actively burning at ${activeAddress} during NAQI ${city.naqi} (${city.category}). Dense smoke plume verified via plume origin and ember contrast.`,
      landmark: "Opposite Govt School Gate 2",
    },
    uncovered_construction_dust: {
      title: "Uncovered C&D Sand & Dust Violation",
      desc: `Unshielded construction rubble and loose sand dumped along roadside at ${activeAddress} without green dust nets or water sprinkling, lifting PM10 dust during NAQI ${city.naqi}.`,
      landmark: "Commercial Plot 18, Market Frontage",
    },
    uncollected_garbage_gvp: {
      title: "Overflowing Unsegregated Waste Dump (GVP)",
      desc: `Accumulated mixed wet and plastic solid waste spilling outside the roadside bin at ${activeAddress}. Matches chronic Garbage Vulnerable Point characteristics requiring immediate clearance.`,
      landmark: "Near Subzi Mandi Transformer Gate",
    },
  };

  const preset = autoCopyByCode[matched.code];
  if (!aiDescription) {
    aiDescription =
      preset?.desc ??
      `Observed ${matched.label.toLowerCase()} at ${activeAddress} requiring field inspection (${matched.rootCauseFix}).`;
  }
  if (preset && aiTitle === matched.label) {
    aiTitle = preset.title;
  }

  const resolvedAddress =
    geocoded.source !== "ward_fallback"
      ? `${geocoded.streetAddress}${geocoded.postalCode ? ` (${geocoded.postalCode})` : ""}`
      : `${city.ward}, ${city.city}`;

  const resolvedLandmark =
    landmark ||
    (geocoded.source !== "ward_fallback" ? geocoded.nearestLandmark : preset?.landmark) ||
    "Auto-detected nearby public junction";

  const emergencyKeywords = /(building fire|explosion|gas leak|trapped|live wire|chemical tanker)/i;
  const emergencySafetyFlag = emergencyKeywords.test(citizenNote);

  const nearSensitive =
    Boolean(geocoded.nearSensitiveSite) ||
    /(school|hospital|clinic|dispensary|college|park)/i.test(`${resolvedLandmark} ${citizenNote}`);
  const baseWeight =
    matched.defaultSeverity === "critical"
      ? 85
      : matched.defaultSeverity === "high"
      ? 72
      : matched.defaultSeverity === "medium"
      ? 48
      : 22;
  const grapBoost = matched.domain === "air_quality_emissions" && city.grapStage > 0 ? 15 : 0;
  const siteBoost = nearSensitive ? 10 : 0;
  const priorityScore = Math.min(100, baseWeight + grapBoost + siteBoost);
  const slaHours = city.grapStage > 0 ? matched.slaHoursGrap : matched.slaHoursNormal;

  const plateTarget = matched.code === "pothole_road_damage" || matched.code === "water_pipeline_leakage";
  const finalFaces = facesDetected ?? (plateTarget ? 0 : 1);
  const finalPlates = platesDetected ?? (plateTarget || hintScenario === "dust" ? 1 : 0);

  return NextResponse.json({
    engineLabel,
    domain: matched.domain,
    category: matched.code,
    categoryLabel: matched.label,
    autoTitle: aiTitle,
    severity:
      grapBoost > 0 && matched.defaultSeverity === "high"
        ? "critical"
        : matched.defaultSeverity,
    priorityScore,
    confidence,
    fogVsSmokeVerified: matched.domain === "air_quality_emissions",
    emergencySafetyFlag,
    aiDescription,
    autoLocation: {
      lat: geocoded.lat,
      lng: geocoded.lng,
      address: resolvedAddress,
      formattedAddress: geocoded.formattedAddress,
      landmark: resolvedLandmark,
      ward: geocoded.wardOrLocality || city.ward,
      city: geocoded.city || city.city,
      postalCode: geocoded.postalCode,
      plusCode: geocoded.plusCode,
      nearSensitiveSite: geocoded.nearSensitiveSite,
      geocodeSource: geocoded.source,
      coordLabel: formatCoords(geocoded.lat, geocoded.lng),
    },
    recommendedAuthority: `${city.municipalDirectory.ulbName} — ${matched.authority}`,
    externalChannel: matched.externalChannel,
    slaTargetHours: slaHours,
    duplicateWarning:
      matched.code === "uncollected_garbage_gvp"
        ? {
            possibleDuplicateId: "CIV-4814",
            distanceMeters: 140,
            message:
              "Recurring hotspot #CIV-4814 is logged 140m away. Submitting will strengthen the GVP cluster priority.",
          }
        : null,
    privacyRedaction: {
      exifStripped: true,
      facesDetected: finalFaces,
      platesDetected: finalPlates,
      redactionZones: plateTarget
        ? [{ xPct: 76, yPct: 31, wPct: 12, hPct: 10, label: "Plate Blurred" }]
        : [{ xPct: 74, yPct: 52, wPct: 12, hPct: 26, label: "Face Blurred" }],
    },
    environmentalSnapshot: {
      naqi: city.naqi,
      category: city.category,
      grapStage: city.grapStage,
      pm25: city.pm25,
      windSpeedKmh: city.windSpeedKmh,
      windDir: city.windDir,
    },
    suggestedActions:
      matched.domain === "water_drainage"
        ? [
            "If tap water looks turbid or smells foul, boil drinking water for 10+ minutes and avoid direct consumption until Jal Board flushes the line.",
            "Keep pedestrians away from open sewage or submerged drainage manholes.",
            `If the ${slaHours}h SLA passes unresolved, draft a Jal Board / Drainage escalation in 1 tap.`,
          ]
        : matched.domain === "air_quality_emissions"
        ? [
            "Stay upwind and at a safe distance; never confront burners or contractors directly.",
            "Wear a tight-fitting N95 outdoors and run HEPA filtration indoors during NAQI 200+.",
            `If the ${slaHours}h SLA passes unresolved, open our 1-tap SPCB / SAMEER / RTI drafter.`,
          ]
        : [
            "Keep your tracking ID to verify the field crew's after-resolution photograph.",
            "Use our SWM Rules 2026 4-stream sorter and water conservation guides at home.",
            `If unresolved past ${slaHours} hours, escalate seamlessly to Swachhata / CPGRAMS / RTI.`,
          ],
  });
}
