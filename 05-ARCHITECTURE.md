# CIVIC AI — Technical Architecture

## 1. Recommended Architecture

Use a **contract-first, modular serverless architecture** where a single shared OpenAPI 3.1 + Firebase backend serves the **Phase 1 Web PWA** today and seamlessly powers the **Phase 2+ Dart/Flutter Native iOS & Android App** with zero backend rewrites.

```text
+-------------------------------------------------------------------+
|  Phase 1 (Now): Next.js Responsive PWA (Citizen + AQI + Operator) |
|  Phase 2+ (Next): Dart / Flutter Native iOS & Android App         |
|  (Shared OpenAPI 3.1 SDKs + Shared Material 3 design-tokens)      |
+---------------------------------+---------------------------------+
                                  |
                     Firebase Auth + App Check
                                  |
                    API Gateway / Cloud Run (api)
                                  |
         +------------------------+------------------------+
         |                        |                        |
     Firestore              Cloud Storage          Spatial AQI Cache
  (Operational DB)     (Original + Redacted)     (Firestore / Redis)
         |                        |                        |
         +-----------+------------+                        |
                     |                                     |
             Event & Task Layer                    Cloud Scheduler
             (Pub/Sub + Cloud Tasks)               (Hourly / 15m)
                     |                                     |
   +---------+-------+--------+------------+        +------+------+
   |         |                |            |        |             |
ai-service  routing-       moderation-  notif-   aqi-env-     integration-
 (Gemini)   escalation     service      service  service       service
   |         |                |            |        |             |
   |    Ward GIS / SLA   Face/Plate    FCM Web /  Google AQ    ULB / SPCB /
   |    + 4-Tier Guide   Blur + Abuse  Email /    Weather /    Swachhata /
   |    + RTI Drafter    Checks        Mobile     OpenAQ v3 /  CPGRAMS kits
   |                                   Push       NASA FIRMS
   +------------------------+----------------------+
                            |
                         BigQuery
                            |
         Ward Cleanliness / AQI Analytics / ML Hotspots / AI Evals
```

---

## 2. Frontend Clients

### Phase 1 (Now): Web Application / PWA (`apps/web/`)
- **Framework:** Next.js (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS fed by `packages/design-tokens/tokens.json` (Material 3 palette & scale)
- **PWA & Offline:** Serwist Service Worker + Dexie.js (IndexedDB encrypted drafts) + Canvas/Wasm client-side media compression & EXIF stripping
- **Maps & AQI Visualization:** Google Maps JS API + Air Quality `heatmapTiles` overlay + marker clustering
- **Hardware APIs:** `MediaDevices` / HTML5 camera capture (`capture="environment"`), Browser Geolocation API, Web Speech API (optional voice description), FCM Web Push
- **Unified Multi-Role App:** Serves Citizen Mobile Web, Desktop Citizen & Solutions Hub, Public Ward Insights, and the Municipal/Operator Console via role-based route groups.
- *(Full engineering blueprint in `17-WEB-IMPLEMENTATION-GUIDE.md`.)*

### Phase 2+ (Next): Dart / Flutter Native iOS & Android (`apps/mobile-flutter/`)
- **Language & Engine:** Dart / Flutter compiled to native ARM binaries (Impeller renderer)
- **Architecture:** Clean Architecture + Riverpod state management + GoRouter declarative navigation + OpenAPI-generated Dart client (`dio` + `freezed`)
- **Offline & Background Sync:** Encrypted SQLite (`Drift`) + true OS background upload workers (`WorkManager` on Android, `BGTaskScheduler` on iOS — solving iOS Safari PWA background-sync limitations)
- **Native Hardware:** Direct camera pipeline (`camera` / CameraX / AVFoundation), native Fused Location / CoreLocation, optional on-device ML Kit face/plate blur preview, native FCM push, Home Screen AQI Widgets & iOS Live Activities
- **Design Parity:** Consumes the exact same `packages/design-tokens/tokens.json` compiled into Dart `ThemeData`.
- *(Full engineering blueprint in `18-FLUTTER-MOBILE-EXPANSION.md`.)*

---

## 3. Backend Microservices (Cloud Run)

Avoid a monolithic backend. Isolate scaling, blast radius, and secrets across focused Cloud Run services:

| Service | Responsibility |
|---|---|
| `api-service` | Auth/RBAC verification, idempotency enforcement, report CRUD, citizen action checklists, operator queue & case mutations, public map feeds |
| `ai-service` | Gemini multimodal classification across 5 domains, structured JSON extraction, duplicate semantic scoring, before/after resolution comparison, multilingual translation, guarded Complaint/Escalation/RTI letter drafting |
| `aqi-env-service` | Hyperlocal AQI fusion (Google Maps Air Quality API + Weather/Pollen + OpenAQ v3 fallback + NASA FIRMS fire hotspots), H3/geohash spatial caching (15–30 min TTL), GRAP stage detection, and historical AQI snapshots |
| `routing-escalation-service` | Ward/ULB/SPCB/CPCB GIS point-in-polygon routing, dynamic GRAP severity elevation, SLA deadline tracking, recurring Garbage Vulnerable Point (GVP) detection, and 4-tier escalation triggers |
| `moderation-service` | Mandatory face/license-plate/house-number redaction pipeline, EXIF stripping, anti-vigilantism/harassment filtering, spam & rate-limit risk scoring |
| `notification-service` | FCM Web Push (Phase 1) & native iOS/Android Push (Phase 2), email digests, GRAP emergency alerts, SLA breach alerts, and citizen resolution verification prompts |
| `integration-service` | Connectors and standardized export bundles for ULB 311 systems, Swachhata-MoHUA, CPCB SAMEER/SPCB, and CPGRAMS handoff packages |

---

## 4. Data & Storage Architecture

### Firestore (Primary Operational State)
- `users`, `organizations`, `municipalDirectories`
- `reports`, `reports/{id}/events`, `reports/{id}/evidence`
- `assignments`, `routingRules`, `escalations`
- `aqiSnapshots` (cached H3/geohash cells), `hotspots` (recurring GVPs & chronic dust/burning zones)
- `actionGuides` (versioned localized AQI/waste/civic-sense/municipal playbooks), `citizenActions` (private checklist progress)
- `notifications`, `auditLogs`

### Cloud Storage (Tiered Evidence Security)
- `evidence-raw/` — private, short-retention original uploads (strictly IAM-restricted for legal audit/investigations only)
- `evidence-redacted/` — EXIF-stripped, face/plate-blurred WebP/JPEG derivatives served via signed URLs to operators & public maps
- `evidence-resolution/` — authority before/after proof images
- `exports-letters/` — ephemeral PDF complaint/RTI drafts downloaded by citizens

### BigQuery (Analytics, Climate Intelligence & AI Evaluation)
- Anonymized civic & environmental event warehouse
- Ward-level Cleanliness Scorecards, GVP recurrence analytics, and AQI-to-burning/dust correlation models
- AI classification & verification evaluation datasets
- Per-request Gemini & Google Maps cost/token telemetry

---

## 5. AI Orchestration Pipeline (14 Steps)

1. Validate input payload, MIME type, file size, and idempotency key
2. Strip unnecessary EXIF metadata & run fast safety/malware/abuse screening
3. Run automated **PII Redaction** (blur human faces, vehicle license plates, private door identifiers) to produce safe working derivative
4. Enrich geospatial & environmental context: reverse geocode, ward GIS polygon lookup, and attach cached local **AQI / $\text{PM}_{2.5}$ / weather / active GRAP stage**
5. Run **Gemini Flash** multimodal classification & structured extraction (domain, category, sub-category, severity, description, confidence, evidence quality)
6. Validate strict JSON schema output (reject or retry malformed outputs)
7. Escalate ambiguous, low-confidence, or high-severity cases to **Gemini Pro** reasoning pass
8. Check geospatial + semantic duplicate candidates & recurring **GVP / pollution hotspot** overlap
9. Evaluate policy-controlled routing rules (ULB Ward Sanitation, SPCB/CPCB, Water Board, Forest Dept, Roads) & dynamic GRAP SLA multipliers
10. Apply human-review gate (mandatory for critical hazards, civic-sense hotspot escalations, identifiable-person flags, or low AI confidence)
11. Commit report & immutable initial event to Firestore via authorized backend transaction
12. Return matched **Citizen Solution Guides** & safe next-step guidance immediately to the reporter
13. Dispatch authority routing / notifications / external ticket handoff asynchronously via Pub/Sub & Cloud Tasks
14. Emit structured audit log & BigQuery cost/analytics telemetry

---

## 6. Policy-Controlled AI Pattern (Why Gemini Never Mutates State Directly)

Gemini proposes structured classifications, routing suggestions, verification verdicts, and editable grievance drafts—**never** direct database writes or official government submissions.

```text
Gemini Multimodal / Copilot
          ↓
Structured JSON / Tool Proposal
          ↓
Deterministic Policy & Safety Engine (No vigilantism, verified portal URLs)
          ↓
Strict JSON Schema Validation
          ↓
RBAC & Tenant Authorization
          ↓
Transactional Firestore Mutation + Immutable Audit Log
```

---

## 7. Reliability, Scale & Offline Architecture

### Reliability Controls
- Idempotency keys on all write endpoints
- Exponential backoff retries + Pub/Sub Dead-Letter Queues (DLQs)
- Immutable append-only `events` & `auditLogs`
- Optimistic concurrency control on operator assignments & status transitions
- **Graceful degradation:** If Gemini times out, citizen can still pick a manual category and submit; if Google Air Quality API errors or exceeds quota, `aqi-env-service` seamlessly falls back to cached snapshots and **OpenAQ v3** station data with explicit staleness timestamps.
- **Smog/GRAP Traffic Spike Readiness:** AQI > 400 days cause 5–10× citizen traffic spikes; H3/geohash spatial caching absorbs > 95% of AQI reads at near-zero marginal API cost while Cloud Run auto-scales read endpoints.

### Offline Strategy (Web PWA Now → Flutter Later)
- **Phase 1 Web PWA:** Citizen captures photo + GPS + note offline → compressed blob & JSON saved in **IndexedDB (Dexie.js)** → Service Worker Background Sync uploads automatically on Android/Desktop Chrome; on **iOS Safari** (which lacks Web Background Sync), an explicit **opportunistic foreground sync engine** flushes queued drafts as soon as the user reopens the PWA with connectivity, backed by a clear pending-uploads badge.
- **Phase 2 Flutter Native:** Encrypted **Drift SQLite** local store + native Android `WorkManager` / iOS `BGTaskScheduler` guarantees reliable background uploads even when the app is closed.
