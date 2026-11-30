import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { CITY_AQI_PROFILES } from "@/data/civic-data";

const DraftSchema = z.object({
  cityId: z.string().default("delhi-south"),
  channel: z.enum(["ulb_ward", "jal_board_water", "spcb_air", "cpgrams_appeal", "rti_2005"]),
  language: z.enum(["en", "hi"]).default("en"),
  reportId: z.string().default("CIV-4819"),
  categoryLabel: z.string().default("Uncovered C&D Site / Dust Violation"),
  address: z.string().default("Sector 12 Market, Ring Road Service Lane"),
  lat: z.number().default(28.5672),
  lng: z.number().default(77.21),
  naqi: z.number().default(342),
  grapStage: z.number().default(2),
  slaHours: z.number().default(6),
  citizenNote: z.string().default("Unresolved municipal hazard impacting neighborhood health."),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = DraftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid draft request" }, { status: 400 });
  }

  const d = parsed.data;
  const city = CITY_AQI_PROFILES.find((c) => c.id === d.cityId) ?? CITY_AQI_PROFILES[0];
  const dir = city.municipalDirectory;
  const dateStr = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  let recipient = dir.wardOffice;
  let portalUrl = dir.swachhataPortal;
  let portalName = "Swachhata-MoHUA / ULB Portal";
  let subject = "";
  let draftBody = "";
  let engineLabel = "Civic AI";

  if (d.language === "hi") {
    if (d.channel === "rti_2005") {
      recipient = `जन सूचना अधिकारी (PIO), ${dir.ulbName}`;
      portalUrl = dir.rtiPortal;
      portalName = "ऑनलाइन आरटीआई पोर्टल (RTI Online)";
      subject = `सूचना का अधिकार अधिनियम, 2005 के अंतर्गत आवेदन — वार्ड स्वच्छता एवं शिकायत ${d.reportId}`;
      draftBody = `सेवा में,
${recipient}
${dir.wardOffice}
दिनांक: ${dateStr}

विषय: ${subject}

महोदय/महोदया,

सूचना का अधिकार अधिनियम, 2005 की धारा 6(1) के अंतर्गत कृपया निम्नलिखित अभिलेख 30 दिनों के भीतर उपलब्ध कराएं:

1. स्थान: ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E) पर दर्ज समस्या (${d.categoryLabel}, संदर्भ ${d.reportId}) पर की गई कार्रवाई की प्रमाणित प्रति।
2. पिछले 30 दिनों में इस वार्ड के लिए नियुक्त स्वच्छता, जल आपूर्ति एवं ड्रेनेज रखरखाव कार्य का निरीक्षण विवरण।
3. निर्धारित समयसीमा (SLA: ${d.slaHours} घंटे) के उल्लंघन पर की गई कार्रवाई का विवरण।

भवदीय,
[आपका नाम]
[पता एवं संपर्क विवरण]`;
    } else if (d.channel === "jal_board_water") {
      recipient = `कार्यपालन अभियंता (जल आपूर्ति एवं ड्रेनेज), ${dir.ulbName} / जल बोर्ड`;
      portalUrl = dir.statePortal;
      portalName = "जल बोर्ड / राज्य नागरिक पोर्टल";
      subject = `तत्काल जल रिसाव / दूषित जल एवं ड्रेनेज शिकायत — ${d.categoryLabel} (${d.reportId})`;
      draftBody = `सेवा में,
${recipient}
दिनांक: ${dateStr}

विषय: ${subject}

महोदय/महोदया,

स्थान ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E) पर गंभीर जल/ड्रेनेज समस्या (${d.categoryLabel}, संदर्भ ${d.reportId}) बनी हुई है।

विवरण: ${d.citizenNote}

कृपया तत्काल मरम्मत दल / सुपर-सकर वाहन भेजकर जल रिसाव या गंदे पानी के ओवरफ्लो को बंद कराएं तथा पेयजल की गुणवत्ता जांच सुनिश्चित करें।

भवदीय,
[आपका नाम]`;
    } else if (d.channel === "spcb_air") {
      recipient = `सदस्य सचिव / वायु प्रदूषण नियंत्रण प्रकोष्ठ, ${dir.spcbName}`;
      portalUrl = dir.spcbPortal;
      portalName = `${dir.spcbName} / CPCB SAMEER`;
      subject = `वायु प्रदूषण एवं GRAP उल्लंघन की शिकायत — ${d.categoryLabel} (${d.reportId})`;
      draftBody = `सेवा में,
${recipient}
दिनांक: ${dateStr}

विषय: ${subject}

महोदय/महोदया,

मैं ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E) पर हो रहे गंभीर वायु प्रदूषण (${d.categoryLabel}) की ओर आपका तत्काल ध्यान आकर्षित करना चाहता/चाहती हूं।

- संदर्भ आईडी: ${d.reportId}
- स्थानीय NAQI स्तर: ${d.naqi} (GRAP चरण ${d.grapStage} लागू)
- विवरण: ${d.citizenNote}

वायु (प्रदूषण निवारण और नियंत्रण) अधिनियम, 1981 एवं सक्रिय GRAP निर्देशों के अंतर्गत आपसे अनुरोध है कि तत्काल स्थल निरीक्षण कर प्रदूषण स्रोत को बंद कराएं और फोटोग्राफिक साक्ष्य सहित अनुपालन रिपोर्ट साझा करें।

भवदीय,
[आपका नाम]`;
    } else {
      recipient = `${dir.wardOffice}, ${dir.ulbName}`;
      portalUrl = d.channel === "cpgrams_appeal" ? dir.cpgramsPortal : dir.swachhataPortal;
      portalName = d.channel === "cpgrams_appeal" ? "CPGRAMS (pgportal.gov.in)" : "Swachhata-MoHUA";
      subject = `निर्धारित समयसीमा (${d.slaHours} घंटे) उल्लंघन — ${d.categoryLabel} (${d.reportId})`;
      draftBody = `सेवा में,
${recipient}
दिनांक: ${dateStr}

विषय: ${subject}

महोदय/महोदया,

वार्ड क्षेत्र ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E) में दर्ज शिकायत ${d.reportId} (${d.categoryLabel}) अभी तक हल नहीं हुई है।

विवरण: ${d.citizenNote}
तत्कालीन वायु गुणवत्ता (NAQI): ${d.naqi}

कृपया 24 घंटे के भीतर स्थल का समाधान कराकर प्रमाणित फोटो के साथ शिकायत का निस्तारण करें।

भवदीय,
[आपका नाम]`;
    }
  } else {
    if (d.channel === "rti_2005") {
      recipient = `Public Information Officer (PIO), ${dir.ulbName}`;
      portalUrl = dir.rtiPortal;
      portalName = "Online RTI Portal";
      subject = `Application under Section 6(1) of RTI Act, 2005 — Ward Sanitation, Water & Grievance Action (${d.reportId})`;
      draftBody = `To,
${recipient}
${dir.wardOffice}
Date: ${dateStr}

Subject: ${subject}

Sir / Madam,

Under Section 6(1) of the Right to Information Act, 2005, please provide certified copies of the following official public records within the statutory 30-day period:

1. Action-Taken Report (ATR), field inspection dates, and officer-in-charge details for the reported civic/environmental hazard (${d.categoryLabel}, Reference: ${d.reportId}) located at ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E).
2. Daily sanitation, water-supply maintenance, or drain-desilting logs and contractor schedules for this ward over the last 30 days.
3. Ward civic/environmental fund utilization and penalties, if any, imposed for SLA breaches exceeding ${d.slaHours} hours.

I am enclosing/paying the prescribed ₹10 RTI application fee via the official portal.

Yours sincerely,
[Your Full Name]
[Postal Address / Email]`;
    } else if (d.channel === "jal_board_water") {
      recipient = `Executive Engineer (Water Supply & Drainage), ${dir.ulbName} / Water Board`;
      portalUrl = dir.statePortal;
      portalName = "Water Supply & Drainage Portal";
      subject = `Urgent Water Leakage / Dirty Water & Drainage Intervention — ${d.categoryLabel} (${d.reportId})`;
      draftBody = `To,
${recipient}
Date: ${dateStr}

Subject: ${subject}

Sir / Madam,

I am reporting an urgent water supply / drainage hazard observed at ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E):

- Tracking Reference: ${d.reportId}
- Issue Category: ${d.categoryLabel}
- Observed Condition: ${d.citizenNote}
- Target SLA: ${d.slaHours} hours

Under the municipal obligation to supply safe potable water and maintain unobstructed stormwater/sewer drainage (Water Act 1974 & municipal bylaws), I kindly request immediate dispatch of a repair/jetting crew, pipeline pressure testing if contamination is suspected, and photographic confirmation upon resolution.

Yours sincerely,
[Your Name]
[Contact Number / Email]`;
    } else if (d.channel === "spcb_air") {
      recipient = `Member Secretary / Air Compliance Cell, ${dir.spcbName}`;
      portalUrl = dir.spcbPortal;
      portalName = `${dir.spcbName} / CPCB SAMEER`;
      subject = `Urgent Air Pollution Violation under Air Act 1981 & GRAP Stage ${d.grapStage} — ${d.categoryLabel} (${d.reportId})`;
      draftBody = `To,
${recipient}
Date: ${dateStr}

Subject: ${subject}

Sir / Madam,

I am writing to report an unresolved public air-pollution hazard observed at ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E).

Case Facts:
- Tracking Reference: ${d.reportId}
- Category: ${d.categoryLabel}
- Ambient Air Quality at Capture: NAQI ${d.naqi} (GRAP Stage ${d.grapStage} active)
- Observation: ${d.citizenNote}
- Target SLA (${d.slaHours} hours) has elapsed without verified abatement.

Under the Air (Prevention and Control of Pollution) Act, 1981 and active GRAP enforcement directives, I respectfully request immediate site inspection, dust/burning abatement, and photographic verification of compliance.

Yours sincerely,
[Your Name]
[Contact Number / Email]`;
    } else if (d.channel === "cpgrams_appeal") {
      recipient = `Appellate Grievance Officer — Urban Development / ${dir.ulbName} (via CPGRAMS)`;
      portalUrl = dir.cpgramsPortal;
      portalName = "CPGRAMS (pgportal.gov.in)";
      subject = `Escalation for Unresolved Municipal Hazard Exceeding ${d.slaHours}h SLA — ${d.reportId}`;
      draftBody = `To,
${recipient}
Date: ${dateStr}

Subject: ${subject}

Sir / Madam,

Despite prior reporting to the local urban body (${dir.ulbName}), the public health, water, and sanitation hazard documented below remains unresolved beyond the prescribed ${d.slaHours}-hour SLA:

- Reference ID: ${d.reportId}
- Issue Type: ${d.categoryLabel}
- Exact Location: ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E)
- Local Air Quality Context: NAQI ${d.naqi} (GRAP Stage ${d.grapStage})
- Observed Condition: ${d.citizenNote}

Invoking citizens' fundamental right to clean air, safe drinking water, and sanitation (Article 21) and municipal duties under Solid Waste Management Rules, 2026, I request supervisory intervention to ensure verified on-ground resolution.

Yours sincerely,
[Your Name]`;
    } else {
      recipient = `Zonal Deputy Commissioner / Ward Sanitary Supervisor, ${dir.ulbName}`;
      portalUrl = dir.swachhataPortal;
      portalName = "Swachhata-MoHUA / City 311";
      subject = `Follow-Up on Pending Municipal Case ${d.reportId} — ${d.categoryLabel}`;
      draftBody = `To,
${recipient}
${dir.wardOffice}
Date: ${dateStr}

Subject: ${subject}

Sir / Madam,

This is a polite follow-up regarding civic case ${d.reportId} (${d.categoryLabel}) located at ${d.address} (GPS: ${d.lat.toFixed(5)}°N, ${d.lng.toFixed(5)}°E).

Observed condition: ${d.citizenNote}
Local AQI at capture: NAQI ${d.naqi}.

As the standard ${d.slaHours}-hour resolution window has lapsed, I kindly request dispatch of the ward field team and upload of an authentic after-resolution photograph so citizens can confirm closure.

Yours sincerely,
[Your Name]`;
    }
  }

  const activeAiKey = req.headers.get("x-civic-ai-key")?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (activeAiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: activeAiKey });
      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: `Refine this formal Indian civic escalation letter in ${
          d.language === "hi" ? "formal Hindi" : "formal Indian English"
        }. Preserve every single factual detail verbatim (Recipient: ${recipient}, Report ID: ${d.reportId}, GPS: ${d.lat.toFixed(
          5
        )}°N, ${d.lng.toFixed(5)}°E, Address: ${d.address}, NAQI: ${d.naqi}, SLA: ${d.slaHours}h). Do NOT invent laws, URLs, or personal details. Return plain text letter body only.\n\nDraft:\n${draftBody}`,
        store: false,
      });
      const refined = interaction.output_text?.trim();
      if (refined && refined.length > 100) {
        draftBody = refined;
        engineLabel = "Civic AI Drafter";
      }
    } catch {
      // Keep grounded template
    }
  }

  return NextResponse.json({
    recipient,
    portalName,
    portalUrl,
    subject,
    draftBody,
    engineLabel,
    disclaimer:
      "Civic AI assisted citizen draft grounded in verified public directories and statutory templates. Please review and verify all details before submitting. This is citizen information, not formal legal counsel.",
  });
}
