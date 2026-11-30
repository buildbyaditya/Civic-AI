import { NextRequest, NextResponse } from "next/server";
import { Behavior, GoogleGenAI, Modality, Type, type FunctionDeclaration } from "@google/genai";
import { z } from "zod";
import { CITY_AQI_PROFILES, ISSUE_CATEGORIES } from "@/data/civic-data";

const TokenRequestSchema = z.object({
  persona: z.enum(["citizen_reporter", "municipality_sarthi"]),
  cityId: z.string().default("delhi-south"),
  locale: z.enum(["en", "hi"]).default("en"),
  officerName: z.string().optional(),
  locationContext: z
    .object({
      lat: z.number(),
      lng: z.number(),
      address: z.string().optional(),
      landmark: z.string().optional(),
    })
    .optional(),
  reportsSummary: z.string().max(4000).optional(),
});

function buildLiveSessionSpec(data: z.infer<typeof TokenRequestSchema>) {
  const city = CITY_AQI_PROFILES.find((c) => c.id === data.cityId) ?? CITY_AQI_PROFILES[0];
  const allowedCategoryCodes = ISSUE_CATEGORIES.map((c) => c.code).join(", ");
  const langRule =
    data.locale === "hi"
      ? "Speak naturally in clear conversational Hindi (or Hinglish if the speaker switches). Never mention underlying vendor or model names — always introduce yourself as Civic AI or Civic AI Sarthi."
      : "Speak naturally in clear, calm Indian English (or switch smoothly to Hindi if the user speaks Hindi). Never mention underlying vendor or model names — always introduce yourself as Civic AI or Civic AI Sarthi.";

  if (data.persona === "citizen_reporter") {
    const locLine = data.locationContext
      ? `Verified GPS coordinates: ${data.locationContext.lat.toFixed(5)}, ${data.locationContext.lng.toFixed(
          5
        )} (${data.locationContext.address || city.ward}${
          data.locationContext.landmark ? `, ${data.locationContext.landmark}` : ""
        }).`
      : `Default ward context: ${city.ward}, ${city.city} (NAQI ${city.naqi}, GRAP Stage ${city.grapStage}).`;

    const systemInstruction = `You are Civic AI Live, a real-time camera and voice civic & environmental reporting assistant for Indian citizens.
${langRule}
${locLine}
When the citizen points their camera or describes a street, water, drainage, waste, air, or climate issue (clean water pipeline leakage, dirty/contaminated water supply, blocked stormwater drainage or nallah, open sewage overflow, garbage dump, open waste burning, construction dust, pothole, tree concretization, or waterlogging):
1. Observe the physical scene carefully — never comment on or identify people's faces or personal vehicle plate details.
2. Confirm what hazard you see and immediately invoke the non-blocking tool fill_civic_report with the best matching categoryCode from [${allowedCategoryCodes}], a short 4-8 word title, a clear 2-sentence factual description, severity (low/medium/high/critical), and optional landmark clue.
3. Briefly tell the citizen that Civic AI has filled the report details and coordinates for 1-tap submission, plus 1 immediate safety tip (for example: boil/avoid dirty tap water, stay upwind of smoke, or call 112/101 for fire or live wire emergencies).`;

    const functionDeclarations: FunctionDeclaration[] = [
      {
        name: "fill_civic_report",
        description:
          "Automatically fills the citizen civic report form with category, title, factual site description, severity, and landmark observed via live camera or voice.",
        behavior: Behavior.NON_BLOCKING,
        parameters: {
          type: Type.OBJECT,
          properties: {
            categoryCode: {
              type: Type.STRING,
              description: `One of: ${allowedCategoryCodes}`,
            },
            title: {
              type: Type.STRING,
              description: "Concise 4-8 word factual issue title.",
            },
            description: {
              type: Type.STRING,
              description:
                "2 clear factual sentences describing physical site state only (no personal identities).",
            },
            severity: {
              type: Type.STRING,
              description: "One of: low, medium, high, critical",
            },
            landmark: {
              type: Type.STRING,
              description: "Visible street landmark or intersection hint if observed.",
            },
          },
          required: ["categoryCode", "title", "description", "severity"],
        },
      },
    ];

    return { model: "gemini-3.8-live", systemInstruction, functionDeclarations };
  }

  const officer = data.officerName || "Ward Officer";
  const systemInstruction = `You are Civic AI Sarthi, a calm, authoritative, real-time voice municipal operations assistant for ${officer} at ${city.municipalDirectory.ulbName} (${city.ward}, ${city.city}).
${langRule}
Current ambient air status: NAQI ${city.naqi} (${city.category}), GRAP Stage ${city.grapStage}.
Live Ward Queue Snapshot:
${data.reportsSummary || "Active ward cases covering water leakage, sewage drainage overflow, waste dumps, and air pollution."}

Your responsibilities:
1. Give rapid spoken briefings on today's reports (including water leakage, blocked drainage, dirty water contamination, waste dumps, e-waste, and air quality emergencies), overdue SLAs, and crew dispatch order citing exact Case IDs.
2. Guide officers cleanly across the 6-step Municipal Waste & E-Waste Recycling Process: (1) Pick Up -> (2) Receiving -> (3) Sortation -> (4) Hazard Removal (batteries/mercury/sharps PPE isolation) -> (5) Processing -> (6) Settlement and Reporting (INR recovery & CPCB compliance).
3. When the officer asks you to dispatch a crew (Jal Board valve crew, drain jetting truck, sanitation tipper, e-waste pickup van, or air squad), verify cleanup proof, or close a case, immediately invoke the non-blocking tool update_ward_case so the dashboard updates live, and confirm verbally.
4. Keep spoken answers crisp (2–4 sentences unless the officer asks for a full report-by-report walkthrough).`;

  const functionDeclarations: FunctionDeclaration[] = [
    {
      name: "update_ward_case",
      description:
        "Updates a municipal ward ticket status directly on the officer's live queue.",
      behavior: Behavior.NON_BLOCKING,
      parameters: {
        type: Type.OBJECT,
        properties: {
          caseId: {
            type: Type.STRING,
            description: "Exact Case ID such as CIV-4826, CIV-4824, CIV-4819, or CIV-4821.",
          },
          action: {
            type: Type.STRING,
            description: "One of: acknowledge, dispatch_crew, upload_verified_proof, close_case",
          },
          note: {
            type: Type.STRING,
            description: "Short operational dispatch note recorded on the timeline.",
          },
        },
        required: ["caseId", "action"],
      },
    },
    {
      name: "filter_ward_queue",
      description: "Changes the visible report list filter on the officer's screen.",
      behavior: Behavior.NON_BLOCKING,
      parameters: {
        type: Type.OBJECT,
        properties: {
          filter: {
            type: Type.STRING,
            description: "One of: needs_action, all, awaiting_close, resolved",
          },
        },
        required: ["filter"],
      },
    },
  ];

  return { model: "gemini-3.8-live", systemInstruction, functionDeclarations };
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = TokenRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Civic AI Live session request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const spec = buildLiveSessionSpec(parsed.data);
  const apiKey = req.headers.get("x-civic-ai-key")?.trim() || process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json({
      configured: false,
      reason: "Add your Civic AI API key in Settings to activate live voice and camera sessions.",
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1alpha" },
    });

    const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();

    const authToken = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        liveConnectConstraints: {
          model: spec.model,
          config: {
            responseModalities: [Modality.AUDIO],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: {
              parts: [{ text: spec.systemInstruction }],
            },
            tools: [{ functionDeclarations: spec.functionDeclarations }],
          },
        },
      },
    });

    if (!authToken.name) {
      return NextResponse.json(
        { configured: true, error: "Could not start live session token. Verify your API key in Settings." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      configured: true,
      token: authToken.name,
      sessionModel: spec.model,
      expiresAt: expireTime,
      systemInstruction: spec.systemInstruction,
      functionDeclarations: spec.functionDeclarations,
    });
  } catch {
    return NextResponse.json(
      {
        configured: true,
        error: "Unable to authenticate live session. Please verify your Civic AI API key in Settings.",
      },
      { status: 502 }
    );
  }
}
