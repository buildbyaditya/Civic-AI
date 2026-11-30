# CIVIC AI — Google Technology & Open Environmental Stack Map

## 1. Gemini API / Vertex AI

Use a **tiered model routing strategy** to balance low latency, high accuracy, and sustainable unit economics:

- **Routine high-volume tasks (Gemini Flash class):**
  - Multimodal image/short-video classification across all 5 domains (Waste, Civic Sense, AQI/Emissions, Environment/Climate, Infrastructure)
  - Structured JSON extraction (category, sub-category, severity, evidence quality, PII flags)
  - Citizen-friendly description drafting & multilingual translation (English, Hindi, regional languages)
  - Voice-note transcription & intent extraction
  - Matching reports/AQI conditions to curated Citizen Solution Guides
- **Complex reasoning tasks (Gemini Pro class — escalated selectively):**
  - Low-confidence or multi-issue photos (e.g., choked drain + plastic dumping + stagnant water)
  - Before/after resolution evidence verification (detecting fake/partial cleanups or angle mismatches)
  - Duplicate cluster reasoning & recurring GVP pattern summarization
  - Operator copilot case synthesis
  - Guarded **Official Municipal Complaint / Escalation / RTI Draft generation** grounded strictly in report facts and verified statutory templates

Never send every request to the flagship model; log token usage and cost per feature from day one.

---

## 2. Google Maps Platform (Core + Environment APIs)

### Core Location & Visualization APIs
- **Maps JavaScript API (Phase 1 Web)** & **Maps SDK for Android/iOS via `google_maps_flutter` (Phase 2):** Interactive issue maps, marker clustering, ward boundary overlays, and GVP hotspot polygons.
- **Geocoding & Reverse Geocoding API:** Converting verified GPS pins into human-readable street addresses, pin codes, and ward references.
- **Places API:** Optional landmark autocomplete (schools, hospitals, bus stops — also used to boost urgency when open burning or toxic waste occurs near sensitive sites).

*Rule:* Never ask Gemini to guess or invent GPS coordinates. Coordinates must originate from device GPS, verified user map pin, or Maps API responses.

### Google Maps Environment APIs (Key Upgrade for AQI & Climate)
- **Air Quality API (Core MVP):**
  - `currentConditions`: Hyperlocal 500m × 500m grid AQI supporting **70+ regional AQIs including India CPCB NAQI**, plus raw concentrations for $\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{SO}_2$, $\text{CO}$, $\text{O}_3$, and $\text{NH}_3$, and built-in localized health recommendations.
  - `forecast`: Hourly air quality projections to power "Best Hours to Go Outside / Ventilate" citizen advice.
  - `history`: 24-hr to 30-day pollutant trends for ward dashboards and correlating reports with pollution spikes.
  - `heatmapTiles`: Visual color-coded AQI grid overlays rendered directly on the citizen and operator maps.
- **Weather API (Core MVP):** Temperature, humidity, wind speed/direction (critical for smoke plume direction and Urban Heat Island alerts), and rain forecasts (drainage/waterlogging alerts).
- **Pollen API (Phase 1.5 / Phase 2):** Regional tree/grass/weed pollen alerts integrated into respiratory health advisories alongside AQI.
- **Solar API — Building Insights (Phase 2/3 Climate Action):** Optional rooftop clean-energy potential lookup inside the Citizen Climate Solutions Hub (e.g., helping RWAs explore rooftop solar to replace polluting diesel generators).

---

## 3. Complementary Open Environmental & Satellite Feeds

To guarantee transparency, scientific cross-verification, and resilience against third-party quota limits:
- **OpenAQ v3 API:** Aggregates official ground-level CPCB Continuous Ambient Air Quality Monitoring Stations (CAAQMS) and research sensors globally—used for station-level cross-verification, open-data citations, and automatic fallback.
- **NASA FIRMS API (MODIS / VIIRS — Phase 2):** Near-real-time satellite thermal anomaly & active fire points—overlaid on operator/climate maps to distinguish local urban waste burning from regional agricultural stubble/biomass smoke transport.
- **Official Public Policy Feeds:** CAQM GRAP stage orders, CPCB/SPCB advisories, and ULB ward directories stored in a curated, versioned Firestore collection (`municipalDirectories`).

---

## 4. Firebase Platform (Web SDK Now → FlutterFire Parity Later)

- **Firebase Authentication:** Phone OTP (vital for India mobile-web adoption), Google Sign-In, Email/Password, and Anonymous/Guest preview sessions.
- **Cloud Firestore:** Real-time operational database for reports, status timelines, spatial AQI cache, action guides, and operator queues.
- **Cloud Storage for Firebase:** Segregated buckets/prefixes for raw restricted uploads vs redacted public derivatives and resolution proof.
- **Firebase Cloud Messaging (FCM):** Web Push notifications (Phase 1 PWA) and native iOS APNs / Android FCM push (Phase 2 Flutter).
- **Firebase App Check:** ReCAPTCHA Enterprise / Web Attestation (Phase 1) + Play Integrity / Apple App Attest (Phase 2) to block bots and API scraping.
- **Firebase App Hosting / Cloud Run:** Zero-ops CI/CD deployment for the Next.js Web PWA.
- **Firebase Crashlytics & Performance Monitoring:** Web vitals now; native crash telemetry in Phase 2 Flutter.

---

## 5. Google Cloud Infrastructure

- **Cloud Run:** Stateless containerized microservices (`api`, `ai`, `aqi-env`, `routing-escalation`, `moderation`, `notifications`, `integrations`) with scale-to-zero dev/staging and fast auto-scaling during AQI spikes.
- **Cloud Scheduler:** Periodic refresh of cached city AQI grid cells, OpenAQ station sync, GRAP status polling, SLA breach sweeps, and NASA FIRMS fire ingestion.
- **Pub/Sub & Cloud Tasks:** Decoupled event processing, reliable retries, DLQs, and scheduled SLA reminders.
- **BigQuery:** Civic & environmental analytics warehouse, ward cleanliness & AQI scorecards, AI eval logs, and cost telemetry.
- **Secret Manager, Cloud IAM, Cloud Logging/Monitoring, Cloud Armor:** Least-privilege secrets, WAF/DDoS protection, and unified observability.

---

## 6. Search Grounding Policy

Use **Gemini with Google Search Grounding** strictly in **controlled backend editorial/routing workflows**—never exposed as unverified raw search prose to citizens:
- Refreshing official ULB / SPCB / CPCB grievance portal URLs and active GRAP stage orders (queued for admin/human verification before publishing to `municipalDirectories`).
- Assisting operators when researching newly reported industrial zones or local municipal bylaws.
- *Guardrail:* Citizen-facing Complaint/RTI drafts must cite **only curated, admin-verified portal URLs and statutory templates**, never unverified live search guesses.

---

## 7. Eight-Agent Orchestration Architecture

All agents run inside backend Cloud Run services behind strict JSON schemas, RBAC, and deterministic policy gates:

| Agent Role | Responsibility | Model Tier |
|---|---|---|
| **1. Intake Agent** | Converts photo/video/voice + GPS into structured 5-domain issue JSON (category, severity, clean description, evidence quality) | Gemini Flash |
| **2. Privacy & Safety Moderation Agent** | Flags faces, license plates, personal identifiers, emergency life-safety events, spam, and vigilante/harassment content | Vision/Blur pipeline + Gemini Flash |
| **3. Environment & AQI Context Agent** | Attaches cached AQI/pollutants/weather/GRAP stage, evaluates health/urgency elevation (e.g., burning near a school during GRAP III), and selects relevant AQI action tips | Deterministic + Gemini Flash |
| **4. Triage & Duplicate Agent** | Scores urgency, clusters geospatial/visual duplicates, and flags recurring Garbage Vulnerable Points (GVPs) | Geo-index + Gemini Flash/Pro |
| **5. Authority Routing Agent** | Recommends responsible department/agency (ULB Sanitation, C&D Cell, SPCB, CPCB, Water Board, Forest Dept) using GIS polygons + routing rules | Deterministic Rules + Gemini Flash |
| **6. Resolution Verification Agent** | Compares before/after authority photos (location match, lighting/angle sanity, actual waste/smoke clearance) to detect premature or fake closures | Gemini Pro |
| **7. Citizen Guide & Escalation Copilot** | Matches dynamic "How To Solve This" playbooks and drafts editable, localized official municipal/SPCB/CPGRAMS/RTI letters from verified case timelines | Gemini Flash / Pro (strict template grounding) |
| **8. Operator Copilot** | Summarizes multi-report hotspots, drafts ward briefings, and suggests SLA/GRAP dispatch priorities for municipal staff | Gemini Pro |

---

## 8. Security Stack Summary

- Least-privilege Cloud IAM & dedicated per-service Service Accounts
- Secret Manager (all Gemini, Maps, OpenAQ, FIRMS keys kept strictly server-side; restricted browser-only Maps JS key with HTTP referrer locks)
- App Check + Cloud Armor WAF/rate limiting
- Short-lived Signed URLs for evidence access
- Encryption at rest (Google-managed / CMEK) and in transit (TLS 1.3)
- Immutable audit logs exported to Cloud Logging & BigQuery
