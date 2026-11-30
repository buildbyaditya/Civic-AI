import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { CITY_AQI_PROFILES } from "@/data/civic-data";

const ReportSlimSchema = z.object({
  id: z.string(),
  categoryLabel: z.string(),
  domain: z.string(),
  status: z.string(),
  severity: z.string(),
  priorityScore: z.number(),
  address: z.string(),
  landmark: z.string(),
  aiSummary: z.string(),
  slaTargetHours: z.number(),
  slaBreached: z.boolean(),
  confirmations: z.number(),
  isGvpHotspot: z.boolean(),
  authority: z.string(),
});

const SarthiSchema = z.object({
  cityId: z.string().default("delhi-south"),
  question: z.string().max(600),
  officerName: z.string().default("Ward Officer"),
  reports: z.array(ReportSlimSchema).default([]),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = SarthiSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Civic AI Sarthi request" }, { status: 400 });
  }

  const { cityId, question, officerName, reports } = parsed.data;
  const city = CITY_AQI_PROFILES.find((c) => c.id === cityId) ?? CITY_AQI_PROFILES[0];

  const openReports = reports.filter(
    (r) => r.status !== "verified_closed" && r.status !== "resolved"
  );
  const breached = openReports.filter((r) => r.slaBreached);
  const airUrgent = openReports.filter((r) => r.domain === "air_quality_emissions");
  const waterUrgent = openReports.filter((r) => r.domain === "water_drainage");
  const pendingVerify = reports.filter((r) => r.status === "resolved");
  const top3 = [...openReports].sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 3);

  const activeAiKey = req.headers.get("x-civic-ai-key")?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (activeAiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: activeAiKey });
      const prompt = `You are Civic AI Sarthi, a calm, concise municipal operations advisor for ${officerName} in ${city.city} (${city.ward}).
Never mention underlying vendor or model names — always identify as Civic AI Sarthi.
Live NAQI is ${city.naqi} (${city.category}, GRAP Stage ${city.grapStage}).
Current ward reports JSON: ${JSON.stringify(reports)}

Answer this officer's question in plain, direct, human prose (no emojis, no fluff, concrete action steps citing exact Case IDs across water leakage, drainage, sewage, waste, and air quality): "${question}"`;

      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: prompt,
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (text) {
        return NextResponse.json({
          answer: text,
          recommendedCaseIds: top3.map((r) => r.id),
          engineLabel: "Civic AI Sarthi",
        });
      }
    } catch {
      // Fall through cleanly to deterministic ward synthesis
    }
  }

  const q = question.toLowerCase();
  let answer = "";

  if (/e-waste|ewaste|6-step|recycl|sortation|hazard removal|settlement|pick up/.test(q)) {
    answer = `6-Step Municipal Waste & E-Waste Recycling Protocol for ${city.ward}:

1. Pick Up — Dispatch GPS-tracked 4-stream tipper or electric e-waste van to office/GVP site with digital manifest.
2. Receiving — Log gross intake weight (kg) at the Ward MRF / Authorized E-Waste facility weighbridge.
3. Sortation — Separate E-Waste electronics, dry recyclables, wet organic compost stream, and special-care items.
4. Hazard Removal — Safely extract lithium-ion batteries, mercury CFL tubes, CRT glass, and sharps with full SafaiMitra PPE before processing.
5. Processing — Dismantle/shred clean electronics & metals, bale dry recyclables, and compost wet organic waste.
6. Settlement and Reporting — Log material recovery value in INR, calculate CO2e avoided, and export CPCB / SWM 2026 compliance settlement reports.

Next action: Review batch EW-42-089 (currently at Step 3 Sortation — 420 kg) and verify Stage 4 Hazard Removal before conveyor processing.`;
  } else if (/water|leak|drain|sewage|dirty|flood|jal/.test(q)) {
    const lines = waterUrgent.map(
      (r, i) =>
        `${i + 1}. [${r.id}] ${r.categoryLabel} at ${r.address} (${r.landmark}) — Priority ${r.priorityScore}/100, ${r.slaTargetHours}h SLA. Action: Dispatch ${r.authority} unit immediately and collect water/drainage clearance proof.`
    );
    answer = `Water & Drainage Action Brief for ${city.ward} (${waterUrgent.length} active cases):\n\n${
      lines.length
        ? lines.join("\n")
        : "No open water leakage or drainage tickets in the queue right now."
    }\n\nPriority hygiene check: inspect nearby drinking-water joints whenever open sewage overflow is reported in the same lane.`;
  } else if (/dispatch|order|morning|crew|route/.test(q)) {
    const lines = top3.map(
      (r, i) =>
        `${i + 1}. [${r.id}] ${r.categoryLabel} at ${r.address} (${r.landmark}) — Priority ${r.priorityScore}/100, ${r.slaBreached ? "SLA BREACHED" : `${r.slaTargetHours}h SLA`}. Action: Dispatch ${r.authority} field unit immediately and upload geotagged after-photo.`
    );
    answer = `Field Crew Dispatch Order for ${city.ward} (NAQI ${city.naqi}, GRAP Stage ${city.grapStage}):\n\n${
      lines.length ? lines.join("\n") : "No open high-priority cases pending dispatch."
    }\n\nNote: Ensure every crew uploads a clear wide-angle after-work photograph matching original landmarks for Civic AI verification.`;
  } else if (/breach|sla|overdue|risk|urgent/.test(q)) {
    if (breached.length > 0) {
      answer = `${breached.length} case(s) have already crossed target SLA and can trigger Tier 2 SPCB/SAMEER or CPGRAMS citizen escalations:\n\n${breached
        .map(
          (r) =>
            `- ${r.id} (${r.categoryLabel}) at ${r.address}: ${r.confirmations} citizen confirmations. Immediate step: Acknowledge and assign a field inspector within the next 60 minutes.`
        )
        .join("\n")}\n\nNext highest risk: ${
        top3[0] ? `${top3[0].id} (${top3[0].categoryLabel}, P${top3[0].priorityScore})` : "None"
      }.`;
    } else {
      answer = `No cases are currently in SLA breach. Keep closest watch on ${
        top3[0] ? `${top3[0].id} (${top3[0].categoryLabel})` : "incoming air and water tickets"
      } because GRAP Stage ${city.grapStage} tightens air-pollution SLAs to 4–6 hours and dirty-water leaks carry 6–12h SLAs.`;
    }
  } else if (/grap|aqi|air|smog|burning|dust/.test(q)) {
    answer = `Air Quality Readiness for ${city.city} (NAQI ${city.naqi} · ${city.category} · GRAP Stage ${city.grapStage}):\n\n- Active air-pollution tickets in queue: ${airUrgent.length} (${airUrgent
      .map((r) => r.id)
      .join(", ") || "none"}).\n- Mandatory GRAP duties today: enforce zero open garbage/leaf burning, verify green dust nets and water sprinkling on C&D sites, run mechanical road sweeping on arterial corridors, and inspect smoky DG sets.\n- Recommended immediate move: clear ${
      airUrgent[0]?.id ?? "active dust/burning sites"
    } first to reduce localized PM2.5 exposure near sensitive zones.`;
  } else if (/summary|each|all report|today/.test(q)) {
    answer = `Today's Complete Ward Report Summary (${reports.length} total cases · ${openReports.length} open · ${waterUrgent.length} water & drainage · ${breached.length} SLA overdue · ${pendingVerify.length} awaiting close):\n\n${reports
      .map(
        (r) =>
          `- ${r.id} [${r.status.toUpperCase()} · P${r.priorityScore}] ${r.categoryLabel} at ${r.address}: ${r.aiSummary}`
      )
      .join("\n")}`;
  } else {
    answer = `Here is your immediate Civic AI Sarthi priority brief for ${city.ward} (NAQI ${city.naqi}, ${openReports.length} open cases):\n\n1. Top Priority: ${
      top3[0]
        ? `${top3[0].id} — ${top3[0].categoryLabel} at ${top3[0].address} (P${top3[0].priorityScore}). Dispatch ${top3[0].authority} right away.`
        : "Queue clear."
    }\n2. Water & Drainage Watch: ${
      waterUrgent.length > 0
        ? `${waterUrgent.map((w) => w.id).join(", ")} require Jal Board valve/sewer jetting response.`
        : "No open water/drainage emergencies."
    }\n3. SLA & Quick Win: ${
      breached.length > 0
        ? `${breached.map((b) => b.id).join(", ")} crossed target SLA and needs immediate crew dispatch.`
        : pendingVerify.length > 0
        ? `${pendingVerify[0].id} is Civic AI verified — notify citizen to close.`
        : "All active tickets remain within SLA."
    }`;
  }

  return NextResponse.json({
    answer,
    recommendedCaseIds: top3.map((r) => r.id),
    engineLabel: "Civic AI Sarthi",
  });
}
