# CIVIC AI — Feature Specification

## 1. Citizen Web App (Phase 1 PWA → Phase 2 Flutter Native Parity)

### 1.1 Home & Civic Pulse
- **Hyperlocal AQI & Environment Card (Hero):** Live local NAQI score (0–500), color-blind-safe status badge (*Good* to *Severe*), dominant pollutant (e.g., $\text{PM}_{2.5}$), WHO 2021 multiplier (e.g., "11× WHO 24-hr limit"), active **GRAP Stage I–IV** banner when applicable, and one-tap **"What To Do Now"** action drawer.
- **Primary CTA:** **Report a Civic or Environmental Issue** (camera-first, < 30 seconds).
- **Quick Category Shortcuts:** Garbage/Dumping, Open Burning/Smoke, Construction/Road Dust, Civic Hygiene/Dirty Toilet, Pothole/Drain, Tree/Water/Climate.
- **Nearby Issues Feed & Map Preview:** Privacy-safe neighborhood reports with **"Still There / Confirm Impact"** (helps prioritize chronic hotspots without creating duplicates).
- **My Reports & Pending Escalations:** Live status cards + SLA breach alerts.
- **Solutions & Municipal Guides Carousel:** Contextual action cards based on current AQI and local season (e.g., winter smog GRAP guide, monsoon drain/flooding checklist, 4-stream waste sorting).

### 1.2 Multimodal Report Capture (5 Domains)
- **Media intake:** Mobile browser camera (`MediaDevices` / native file capture), gallery upload, optional 10–15s video clip (for flowing sewage, active smoke/dust plumes, noisy generators), and optional voice note / speech-to-text in local languages.
- **Location intelligence:** Browser Geolocation API + draggable Google Map pin + auto reverse-geocoded street/ward/city + optional landmark note.
- **Automatic environmental snapshot:** Silently attaches current hyperlocal AQI, $\text{PM}_{2.5}$/$\text{PM}_{10}$, wind speed/direction, temperature, and active GRAP stage for air/waste/climate reports.
- **Offline draft mode:** Encrypted local IndexedDB queue (PWA) with background/opportunistic upload on reconnect (upgraded to Drift SQLite + `WorkManager`/`BGTaskScheduler` in Phase 2 Flutter).
- **Safe-capture nudge:** Non-intrusive reminder for smoke, burning, industrial, or civic-sense issues: *"Stay at a safe distance. Do not confront violators directly."*

### 1.3 AI Assist (Gemini Multimodal Analysis)
Gemini returns a strict, schema-validated structured payload (all AI-generated fields are visibly badged and citizen-editable):

```json
{
  "domain": "air_quality_emissions",
  "category": "open_waste_burning",
  "subCategory": "municipal_garbage_pile_fire",
  "severity": "critical",
  "urgencyReason": "Active thick smoke plume within residential zone during GRAP Stage II (AQI 338).",
  "description": "Open burning of mixed municipal garbage and plastic waste along the roadside, generating dense dark smoke near pedestrian traffic.",
  "confidence": 0.94,
  "evidenceQuality": "good",
  "duplicateRisk": 0.18,
  "recommendedAuthorityType": "ulb_sanitation_and_spcb",
  "privacyFlags": {
    "facesDetected": 1,
    "licensePlatesDetected": 0,
    "redactionRequired": true
  },
  "suggestedCitizenGuideIds": [
    "aqi-smoke-immediate-protection",
    "escalate-open-burning-spcb-sameer"
  ]
}
```

*(Full 5-domain taxonomy and 32+ category definitions live in `15-TAXONOMY-AQI-CLIMATE.md`.)*

### 1.4 Live Air Quality (AQI) & Environment Dashboard
- **Interactive Multi-Layer Map:**
  - Google Maps Air Quality **500m × 500m Heatmap Tiles** (`heatmapTiles`) toggleable with reported civic/waste/burning/dust pins and recurring GVP hotspots.
  - Satellite thermal/fire anomaly markers (NASA FIRMS, Phase 2) for regional crop/landfill burning correlation.
- **Pollutant Deep-Dive:** Real-time concentrations & health impact explainers for $\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{SO}_2$, $\text{CO}$, $\text{O}_3$, and $\text{NH}_3$, alongside local temperature, humidity, wind direction, and pollen/UV risk.
- **24-Hour & 72-Hour Forecast:** Best low-pollution hours for outdoor walks, ventilation, or school commutes.
- **GRAP & Emergency Compliance Tracker:** Displays active GRAP Stage (I–IV), banned activities (e.g., C&D work, DG sets, open burning), and one-tap reporting of violations.
- **Ward Cleanliness & Climate Snapshot:** Public anonymized metrics—open GVPs, median cleanup time, ward AQI trend, and community actions logged.

### 1.5 Citizen Solutions Hub ("How We Can Solve This")
*(Full playbook content and structure specified in `16-CITIZEN-SOLUTIONS-MUNICIPAL-GUIDE.md`.)*

- **AQI & Air Pollution Solutions:**
  - Dynamic **Personal Protection Checklist** by AQI band (0–500): N95/N99 mask seal guide, HEPA / budget DIY Corsi-Rosenthal air cleaner build guide, smart window ventilation schedule, sensitive-group care (children, elderly, asthma/heart conditions), and myth-busting (e.g., why houseplants cannot replace HEPA filtration).
  - **Citizen Source-Reduction Steps:** Zero leaf/waste burning (compost/mulch instead), PUC & tire-pressure maintenance, anti-idling, transit/carpool habits, wet-dust control during home repairs, clean cooking transition.
  - **Community & RWA Clean-Air Playbook:** Petitioning for mechanical road sweeping, green buffer belts, local dust screens, and school clean-air protocols.
- **Waste Management & Cleanliness Playbooks:**
  - **SWM Rules 2026 4-Stream Segregation Guide:** Interactive visual lookup ("Which bin does this item go in?") covering **Wet**, **Dry**, **Sanitary**, and **Special Care** waste.
  - **Home & Apartment Composting Guide:** Step-by-step aerobic bin/khamba setup, odor troubleshooting, and Bulk Waste Generator (BWG) compliance for RWAs.
  - **Zero-Waste & Authorized Drop-Off Guide:** Single-use plastic swaps, e-waste/battery/expired-medicine disposal, and safe **Adopt-a-Spot Cleanup Drive Toolkit** (PPE safety + pre-coordinating ULB pickup trucks so collected waste is actually lifted).
- **Civic Sense & Climate Action Playbooks:**
  - Constructive civic-hygiene habits (pocket trash pouch, zero spitting/littering, responsible pet waste, water-tap discipline), nudges for families/schools, native urban tree planting & root de-concretization guide, rainwater harvesting basics, and Urban Heat Island (UHI) cooling actions.
- **Progress & Positive Stewardship (Non-Vigilante):**
  - Personal/household action checklists (e.g., *"Started 4-stream sorting"*, *"Reported & verified GVP cleanup"*) and optional ward-level community milestones—celebrating constructive stewardship without public shaming.

### 1.6 Municipal Reporting & Escalation Guide + AI Letter Drafter
- **Interactive "How to Report to Your Municipality" Guide:**
  - Evidence quality checklist (clear daylight frame, wide context + landmark, GPS enabled, safe distance).
  - Plain-language map of **who handles what** in Indian (and configurable global) cities: ULB Ward Office / Sanitary Inspector, City 311, Swachhata-MoHUA, SPCB, CPCB SAMEER, Water/Sewerage Board, Forest/Parks Dept, Traffic Police.
- **4-Tier Escalation Wizard:**
  - **Tier 1 (0–24h / 48h):** CIVIC AI automated dispatch or guided handoff to ULB / Ward / Swachhata-MoHUA App.
  - **Tier 2 (SLA breached or pollution emergency):** SPCB Portal / CPCB SAMEER App / GRAP Control Room / Ward Commissioner.
  - **Tier 3 (Unresolved or fake closure):** State CM Grievance Portal / **CPGRAMS** (`pgportal.gov.in`) + Appellate Appeal on poor closure.
  - **Tier 4 (Systemic/chronic hazard):** **RTI Act 2005** application (demanding sanitation contractor logs, ward budgets, inspection reports within 30 days) and **National Green Tribunal (NGT)** / Article 21 citizen remedy guide.
- **AI Official Complaint, Escalation & RTI Drafter:**
  - Uses the citizen's existing report ID, GPS, timestamps, redacted evidence links, and SLA breach duration to draft a formal, polite, statute-referenced letter in English, Hindi, or regional language.
  - Clearly badged as a citizen-editable draft (not formal legal counsel) with one-tap Copy, PDF export, and verified official portal link.

### 1.7 Privacy Controls & Anti-Vigilantism
- Mandatory automated EXIF metadata stripping (camera serial/personal metadata) while preserving verified report coordinates separately in backend metadata.
- Automated detection & blurring of human faces, vehicle license plates, and private residential door numbers before any public map exposure.
- Reporter identity kept strictly private from public views; anonymous/pseudonymous reporting supported where legally permitted.
- Explicit policy rejecting personal harassment or individual-shaming submissions.

### 1.8 Case Tracking Lifecycle
`Submitted` → `AI Reviewed` → `Routed` → `Acknowledged` → `Assigned` → `In Progress` → `Resolved (Authority Photo)` → `Verification Requested` → `Closed` (or `Reopened` / `Escalated`).

---

## 2. Operator & Municipal Web Dashboard

### 2.1 Triage Queue
- Filterable and sortable by: Domain (Waste / Civic Sense / AQI & Pollution / Environment / Infrastructure), Severity, SLA Countdown, Active GRAP Priority, Ward/Zone, Status, AI Confidence, Recurring GVP Flag, and Duplicate Cluster.
- One-click **GRAP Emergency Mode** surfacing all active open burning, C&D dust, and industrial smoke cases at the top of the queue.

### 2.2 Command Map
- Clustered markers + issue heatmaps + **live Google Maps Air Quality heatmap tiles** + recurring **Garbage Vulnerable Point (GVP)** polygons + (Phase 2) NASA FIRMS fire hotspots.
- Slide-over case drawer preserving full map context.

### 2.3 Case View & Resolution Verification
- Side-by-side before/after evidence viewer (redacted default; audited reveal of original only for authorized municipal investigators where legally justified).
- AI summary, local AQI/weather snapshot at time of report, duplicate cluster list, citizen description, ward routing history, SLA timer, internal notes, and **AI Verification Check** comparing resolution photo against original evidence to catch fake closures.
- Bulk CSV/GeoJSON export and external ticket reference linking (Swachhata / City 311 / SPCB ticket IDs).

---

## 3. Admin & Governance Console

- Multi-tenant organization & ward GIS polygon management (ULB, SPCB, NGO partner).
- User roles (Citizen, Verified Steward, Operator, Ward Supervisor, Pollution Officer, Admin) & RBAC policies.
- Configurable 5-domain issue taxonomy, severity multipliers (e.g., GRAP boost), authority routing rules, and SLA policies.
- Solutions Hub & Municipal Directory CMS (managing verified city helplines, portal URLs, and localized guides).
- AI confidence thresholds, human-review triggers, PII redaction settings, webhook/connector management, and immutable audit log viewer.

---

## 4. Phase 2+ Dart / Flutter Native & Future Features

- **Phase 2 Dart/Flutter Native iOS & Android App:** True offline background uploads (`WorkManager` / `BGTaskScheduler`), native camera & low-light capture, on-device PII blur preview, native push notifications for AQI spikes & SLA updates, Android/iOS Home Screen AQI & Quick-Report Widgets, iOS Live Activities for active GRAP alerts.
- **Phase 3 Platform Extensions:** WhatsApp & IVR voice-first intake, municipal work-order API connectors, recurring GVP & smog-corridor predictive analytics, Open Civic & Environmental Data API, and NGO/academic research portal.
