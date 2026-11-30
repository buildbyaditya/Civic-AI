# CIVIC AI — Product Requirements Document (PRD)

## 1. Problem

Urban residents face compounding daily breakdowns across **sanitation, waste management, air quality (AQI), civic hygiene, climate resilience, and basic infrastructure**, yet citizen action and municipal response remain disconnected:

1. **Fragmented, high-friction reporting:** Citizens rarely know whether an issue belongs to a Municipal Ward Sanitary Inspector, Urban Local Body (ULB), State Pollution Control Board (SPCB), CPCB, Water Board, or Forest Department—or how to file on Swachhata-MoHUA, SAMEER, city 311 portals, or CPGRAMS.
2. **Low-actionability municipal intake:** Authorities receive unstructured, duplicate, or poorly geolocated complaints without evidence quality checks or environmental context (e.g., whether an open burning incident occurs during a GRAP Stage III air emergency).
3. **Passive helplessness on AQI, waste & climate:** Most AQI and complaint apps only display scary numbers or a ticket ID. They fail to tell everyday citizens **what concrete steps to take right now** to protect their health, reduce pollution/waste at home and in their colony, adopt civic-sense habits, and legally escalate unresolved municipal failures.
4. **App-download drop-off:** Requiring a heavy native app download before a citizen can report a garbage dump or check local AQI eliminates impulse reporting on the street.

---

## 2. Vision

Become the default AI-powered **civic & environmental intelligence platform**—connecting citizens, communities, and authorities to make cities measurably cleaner, healthier, greener, and more accountable.

---

## 3. Mission

Shrink the gap between **environmental/civic problem discovered** and **verified resolution**, while equipping every citizen with science-backed, step-by-step **solutions and municipal escalation power**.

---

## 4. Platform Strategy

- **Phase 0–1 (Launch):** **Web-first Progressive Web App (PWA)** built for mobile browsers first and scaling cleanly to desktop/tablet for citizen hubs and municipal operator consoles. Works instantly via URL or QR code with offline draft capture.
- **Phase 2+ (Expansion):** **Dart / Flutter Native iOS & Android App** sharing the exact same backend APIs, authentication, Firestore schema, and Material 3 design tokens—adding true OS background sync, native camera pipelines, rich push alerts, and home-screen AQI widgets.

---

## 5. Target Users

| Persona | Core Need | Primary Surface |
|---|---|---|
| **Everyday Citizen** | Report garbage, burning, dust, civic hygiene gaps, or road hazards in **20–30 seconds**; check real-time local AQI; get plain-language steps on what to do and how to escalate to the municipality. | Mobile Web PWA (Phase 1) → Flutter Native iOS/Android (Phase 2) |
| **RWA / Community Steward / Youth Volunteer** | Coordinate neighborhood zero-waste composting, adopt-a-spot cleanups, track recurring Garbage Vulnerable Points (GVPs), file structured escalations/RTIs for their ward. | Web App (Mobile & Desktop) |
| **Municipal / Civic Operator** | Triage prioritized, deduplicated, geotagged cases; manage sanitation/dust/burning SLAs; track GRAP compliance and upload proof of resolution. | Operator Web Dashboard (Desktop/Tablet) |
| **Pollution Control Board / Environmental Officer** | Monitor clustered air-pollution complaints (burning, C&D dust, industrial smoke) overlaid on real-time AQI heatmaps and satellite fire hotspots. | Operator Web Dashboard + Analytics |
| **NGO / Journalist / Researcher** | Access anonymized, privacy-safe ward cleanliness scores, AQI trends, GVP persistence, and resolution equity metrics. | Public Insights & Open Data Web Portal |

---

## 6. North-Star & Supporting Metrics

### North-star metric
**Verified civic & environmental issues resolved within target SLA** (weighted by health/environmental severity, e.g., open waste burning and active sewage/waste hazards).

### Supporting metrics
- **Reporting efficiency:** report completion rate; median capture-to-submit time (< 30s on mobile web); offline draft sync success rate.
- **AI & routing precision:** multimodal classification accuracy across all 5 domains; correct authority-routing rate (ULB vs SPCB/CPCB vs utility); duplicate reduction rate; PII/face auto-redaction recall.
- **Environmental & cleanliness outcomes:** Garbage Vulnerable Point (GVP) recurrence reduction rate; open-burning / C&D-dust response time during Poor–Severe AQI (GRAP Stages I–IV); resolution verification rate.
- **Citizen Solutions & Agency:** percentage of AQI/report viewers who open or complete an Action Guide step; official escalation/complaint letter downloads or submissions; 30-day citizen retention.
- **Trust & safety:** false-report/spam rate; zero doxxing/vigilante incidents; reporting equity ratio across lower- vs higher-income wards.

---

## 7. MVP Scope (Phase 1 — Web Application / PWA)

### A. Citizen Web App (Mobile-first PWA)
1. **Multimodal Issue Reporting (All 5 Domains):**
   - Web camera capture & gallery upload (client-side compression + EXIF strip), optional short video clip, voice-to-text / voice note.
   - Browser Geolocation API + interactive Google Map pin adjustment + landmark field.
   - Offline draft storage in IndexedDB with automatic/opportunistic sync on reconnect.
   - Gemini multimodal analysis returning domain, category, sub-category, severity, editable citizen description, AI confidence, duplicate warning, and recommended responsible authority.
   - Auto-attachment of local AQI, dominant pollutant, weather/wind, and active GRAP stage for air/environment reports.
2. **Live Air Quality (AQI) & Environment Hub:**
   - Real-time hyperlocal AQI (500m × 500m grid via Google Maps Air Quality API, cross-referenced with CPCB/OpenAQ) showing India NAQI (0–500) + WHO 2021 $\text{PM}_{2.5}$ comparison.
   - Pollutant breakdown ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{SO}_2$, $\text{CO}$, $\text{O}_3$, $\text{NH}_3$), 24-hr trend/forecast, interactive AQI heatmap tiles, and active GRAP Stage I–IV alert banner.
   - Context-aware "Report Air Pollution Near You" quick actions (open burning, road/construction dust, industrial smoke).
3. **Citizen Solutions & Action Hub ("How We Can Solve This"):**
   - **AQI & Air Protection Playbooks:** Dynamic step-by-step guidance matched to current local AQI (N95 mask fit, HEPA / Corsi-Rosenthal filtration, safe ventilation hours, vulnerable-group care, source-reduction checklist).
   - **Waste & Cleanliness Guides:** India SWM Rules 2026 4-stream segregation guide (Wet, Dry, Sanitary, Special Care), home/RWA composting, plastic/e-waste drop-off guidance, safe community cleanup checklist.
   - **Civic Sense & Climate Action Playbooks:** Practical civic-hygiene habits, water/energy conservation, native tree care, urban cooling & rainwater harvesting checklists.
   - **Municipal Reporting & Escalation Guide:** Step-by-step guide explaining what evidence to capture safely, how municipal routing works, the **4-Tier Escalation Ladder** (ULB/Swachhata-MoHUA → SPCB/CPCB SAMEER → State Portal/CPGRAMS → RTI Act 2005 / NGT), and an **AI Grievance & Escalation Letter Drafter** (English, Hindi, regional languages) pre-filled from the citizen's tracked report.
4. **Tracking, Transparency & Privacy:**
   - Case timeline from submission through verification/closure, with automatic SLA breach prompts offering one-click escalation guidance.
   - Multilingual UI foundation (English + Hindi + pilot regional language), Web Push / email alerts, and mandatory face/license-plate redaction before public map visibility.

### B. Civic Operator & Municipal Web Console
- Unified desktop/tablet dashboard with priority queue, SLA countdown timers, and GRAP emergency filter.
- Interactive map combining clustered civic/waste/civic-sense/environment issues + live AQI heatmap overlay + recurring GVP hotspots.
- Case detail drawer: before/after evidence viewer, AI summary, environmental snapshot, duplicate merge, ward/officer assignment, internal notes, audit log, and CSV/GeoJSON/Swachhata-compatible export.

### C. AI Capabilities
- Multimodal classification across 5 civic/environmental domains (32+ categories).
- Structured extraction, severity scoring (elevated dynamically during Severe AQI / GRAP or near schools/hospitals), and location normalization.
- Geospatial + visual duplicate detection & recurring GVP hotspot detection.
- Authority routing recommendation (Ward Sanitation, Solid Waste, SPCB/CPCB, Drainage, Roads, Parks/Forest).
- Before/after resolution evidence comparison.
- Multilingual translation, operator copilot summaries, and guarded Citizen Complaint/RTI Letter drafting.
- Abuse/spam/PII/vigilantism detection.

---

## 8. Strict Non-Goals & Ethical Guardrails

- **No vigilantism or public shaming of individuals:** Civic-sense reports target *locations, sanitation/bin/toilet infrastructure gaps, and systemic hotspots*—never naming, shaming, or crowdsourcing harassment of private citizens.
- **No facial recognition or biometric tracking:** Faces and license plates are detected solely for **automatic redaction/blurring**, never identification.
- **No autonomous government enforcement or automatic fines:** AI recommends; authorized municipal/SPCB officials verify and act.
- **No emergency/911 dispatch:** Life-threatening fires, medical emergencies, or violent crimes immediately redirect citizens to official emergency numbers (112 / 101 / 100 / 108).
- **No unverified legal advice or fabricated statutes:** AI-drafted municipal complaints and RTI templates are explicitly labeled as citizen-editable drafts based on vetted official templates.
- **No raw unredacted publication of sensitive reports:** Reports involving identifiable people or residential addresses undergo redaction and human review before any public map exposure.

---

## 9. Core Product Principles

1. **AI recommends; humans and authorized systems decide.**
2. **Empower, don't just complain:** Every AQI spike or civic report pairs accountability with concrete steps citizens and communities can take.
3. **Hotspots over shaming:** Fix broken systems (missing bins, uncollected GVPs, un-watered construction dust) to lift civic sense sustainably.
4. **Privacy & safety by default:** Never ask a citizen to confront a polluter; protect reporter anonymity and third-party PII automatically.

---

## 10. Key End-to-End User Flows

### Flow A: 30-Second Civic / Environmental Issue Report (Web PWA)
1. Citizen opens CIVIC AI web app (or scans ward QR code) and taps **Report Issue**.
2. Captures photo/video via mobile browser camera (or selects gallery) at a safe distance.
3. App captures GPS (editable map pin) and silently fetches local AQI + ward context.
4. Gemini analyzes media and returns: domain & category (e.g., *Open Waste Burning*), severity (*Critical — GRAP Stage III active*), clean description, confidence, possible duplicate nearby, and auto-redaction preview.
5. Citizen confirms (or edits) and submits (saved to IndexedDB draft if offline).
6. Backend validates policy, routes case to responsible ULB/SPCB queue (or generates guided external municipal submission package if authority is not yet integrated), and returns a Tracking ID.
7. Immediately post-submit, app shows a tailored **"What You Can Do Right Now"** card (e.g., mask/ventilation advice for smoke + how to also forward to CPCB SAMEER/Ward Officer if SLA lapses).
8. Authority acknowledges, assigns field team, and uploads resolution photo.
9. Verification Agent compares before/after evidence; citizen is invited to verify; case closes (or reopens / escalates).

### Flow B: Live AQI Check → Action & Reporting Loop
1. Citizen opens Home / AQI Dashboard and sees local hyperlocal AQI (e.g., `AQI 342 · Very Poor · PM2.5 174 µg/m³ · GRAP Stage II`).
2. Taps **"What To Do Right Now"** → receives personalized 3-step protection checklist + household/community reduction actions.
3. Sees nearby active pollution reports on AQI heatmap (e.g., uncovered construction site 400m away) and can upvote/confirm impact or report a new burning/dust violation in one tap.

### Flow C: SLA Breach → Guided Municipal Escalation
1. Citizen's garbage dump or industrial smoke report exceeds target SLA (e.g., 24h sanitation / 4h open burning) without resolution.
2. App surfaces the **Municipal Escalation Guide** for that exact issue type and city.
3. One tap opens the **AI Grievance / Escalation Drafter**, pre-populating date, GPS coordinates, redacted photo link, tracking history, and applicable framework (e.g., SWM Rules 2026 / Air Act 1981 / CPGRAMS / RTI Act 2005) ready to copy, download as PDF, or submit to the official portal.

---

## 11. Trust Model & Accessibility

- **Full case provenance:** Every case displays source type, evidence metadata, AQI/weather snapshot, AI confidence, visibly labeled AI-generated text, human review state, authority state, SLA timer, and immutable audit trail.
- **Inclusive accessibility (WCAG 2.2 AA):** 48px+ tap targets, screen-reader ARIA labels, color-blind-safe AQI badges (icons + labels + patterns, never color alone), voice-assisted reporting, multilingual UI (English/Hindi/regional), low-bandwidth image compression, and offline PWA drafts.
