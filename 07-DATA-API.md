# CIVIC AI — Data Model & OpenAPI Contract

## 1. Contract-First Design Rule (Web Now → Dart/Flutter Later)

All API request/response schemas are defined in **OpenAPI 3.1** inside `packages/shared-contracts/openapi.yaml`.
- **Phase 1 Web (`apps/web`):** Auto-generates TypeScript types & Zod validators (`openapi-typescript`).
- **Phase 2 Flutter (`apps/mobile-flutter`):** Auto-generates strongly typed Dart/Freezed models & Dio API clients (`openapi-generator`).
- Clients **never** write directly to operational Firestore collections (`reports`, `escalations`, `auditLogs`, `aqiSnapshots`). All state mutations go through authenticated, policy-validated Cloud Run APIs.

---

## 2. Core Data Schemas

### 2.1 `Report` Document (`/reports/{reportId}`)

```json
{
  "id": "rep_01JXYZ9A2B3C",
  "organizationId": "org_city_delhi_mcd",
  "wardId": "ward_042_south",
  "domain": "air_quality_emissions",
  "category": "open_waste_burning",
  "subCategory": "roadside_garbage_fire",
  "status": "routed",
  "severity": "critical",
  "priorityScore": 92,
  "location": {
    "lat": 28.5672,
    "lng": 77.2100,
    "geohash": "ttnfv3k",
    "h3Index": "883da1152bfffff",
    "address": "Near Ring Road Service Lane, Ward 42",
    "landmark": "Opposite Government School Gate 2",
    "nearSensitiveSite": "school"
  },
  "description": {
    "citizen": "Huge pile of mixed plastic and dry leaves burning next to school boundary.",
    "aiNormalized": "Active open burning of mixed municipal waste generating thick smoke near an educational facility.",
    "language": "en"
  },
  "environmentalContext": {
    "capturedAt": "2026-11-28T09:15:00Z",
    "source": "google_air_quality_api",
    "naqi": 348,
    "aqiCategory": "very_poor",
    "dominantPollutant": "pm25",
    "pm25UgM3": 182.4,
    "pm10UgM3": 310.0,
    "grapStage": "stage_2",
    "windSpeedKmh": 6.2,
    "windDirectionDeg": 310,
    "tempC": 19.5
  },
  "civicSenseMeta": {
    "isHotspotIssue": true,
    "rootCauseTag": "missing_collection_and_leaf_composting",
    "hotspotId": "gvp_042_07"
  },
  "ai": {
    "model": "gemini-2.5-flash",
    "confidence": 0.94,
    "evidenceQuality": "good",
    "classificationVersion": "v2.0",
    "duplicateClusterId": null,
    "verificationStatus": "pending"
  },
  "privacy": {
    "reporterVisibility": "private_to_authority",
    "redactionStatus": "completed",
    "facesBlurred": 1,
    "platesBlurred": 0,
    "publicMapAllowed": true
  },
  "routing": {
    "authorityType": "ulb_sanitation_and_spcb",
    "externalChannelSuggested": "cpcb_sameer_and_ulb_311",
    "slaTargetHours": 4,
    "slaDueAt": "2026-11-28T13:15:00Z",
    "slaBreached": false
  },
  "escalation": {
    "currentTier": 1,
    "externalTicketRefs": [],
    "escalationDraftCount": 0
  },
  "communitySignals": {
    "confirmationsCount": 3,
    "duplicateReportsMerged": 1
  },
  "climateImpactEstimate": {
    "estimatedWasteKg": 120,
    "avoidedPm25Grams": null,
    "methodologyVersion": "v1"
  },
  "suggestedGuideIds": [
    "aqi-very-poor-protection",
    "stop-leaf-burning-compost",
    "municipal-escalation-air-burning"
  ],
  "evidence": [
    {
      "evidenceId": "ev_01",
      "type": "image",
      "redactedPath": "evidence-redacted/rep_01JXYZ9A2B3C/ev_01.webp",
      "role": "initial_report"
    }
  ],
  "createdAt": "2026-11-28T09:15:12Z",
  "updatedAt": "2026-11-28T09:16:02Z"
}
```

### 2.2 `AqiSnapshot` Document (`/aqiSnapshots/{h3Index}`)
Cached per H3 Resolution-8 cell (~0.74 km², matching Google's 500m grid) with a **15–30 minute TTL** to serve thousands of citizens from a single API call:

```json
{
  "h3Index": "883da1152bfffff",
  "center": { "lat": 28.567, "lng": 77.210 },
  "cityId": "city_delhi",
  "source": "google_air_quality_api",
  "fallbackStation": { "provider": "openaq_v3", "stationName": "R K Puram CPCB", "distanceKm": 2.1 },
  "naqi": 348,
  "category": "very_poor",
  "dominantPollutant": "pm25",
  "pollutants": {
    "pm25": 182.4,
    "pm10": 310.0,
    "no2": 58.1,
    "so2": 14.2,
    "co": 1.6,
    "o3": 32.0,
    "nh3": 29.4
  },
  "whoPm25Multiplier": 12.2,
  "grapStage": "stage_2",
  "weather": { "tempC": 19.5, "humidityPct": 64, "windSpeedKmh": 6.2, "windDirectionDeg": 310 },
  "healthSummary": {
    "general": "Avoid prolonged outdoor exertion; wear a well-fitted N95 mask outside.",
    "sensitiveGroups": "Stay indoors with windows sealed and run HEPA filtration."
  },
  "fetchedAt": "2026-11-28T09:10:00Z",
  "expiresAt": "2026-11-28T09:30:00Z"
}
```

### 2.3 `ActionGuide` Document (`/actionGuides/{guideId}`)
Structured, versioned, multilingual guides powering the Citizen Solutions & Municipal Escalation Hub:

```json
{
  "id": "swm-2026-4-stream-segregation",
  "pillar": "waste_cleanliness",
  "triggerTags": ["unsegregated_waste", "overflowing_bin", "general_home"],
  "applicableAqiMin": null,
  "difficulty": "easy",
  "estimatedMinutes": 10,
  "sources": ["MoEFCC Solid Waste Management Rules 2026", "SBM-U 2.0"],
  "locales": {
    "en": {
      "title": "4-Stream Household Waste Segregation (SWM Rules 2026)",
      "summary": "Separate Wet, Dry, Sanitary, and Special Care waste at source so recyclables stay clean and landfills stop burning.",
      "steps": [
        { "stepId": "s1", "title": "Green Bin — Wet / Biodegradable", "body": "Kitchen peels, cooked food, tea leaves, garden waste. Keep unlined or use compostable bags." },
        { "stepId": "s2", "title": "Blue Bin — Dry / Recyclable", "body": "Rinsed plastics, paper, cardboard, glass, metal. Rinse and dry so recyclers can recover them." },
        { "stepId": "s3", "title": "Red/Wrapped — Sanitary Waste", "body": "Diapers, sanitary pads, bandages wrapped in newspaper and marked clearly." },
        { "stepId": "s4", "title": "Black/Separate — Special Care / Hazardous", "body": "Batteries, CFL bulbs, paint cans, expired medicines, e-waste; hand over to authorized collection drives." }
      ]
    }
  },
  "verifiedBy": "editorial_env_team",
  "updatedAt": "2026-11-01T00:00:00Z"
}
```

---

## 3. Firestore Collection Hierarchy

```text
/users/{userId}
/users/{userId}/actionProgress/{guideId}    # Private citizen checklist completions
/organizations/{organizationId}
/organizations/{organizationId}/wards/{wardId}
/municipalDirectories/{cityId}              # Verified ULB, SPCB, CPCB, 311, CPGRAMS, RTI contacts & URLs
/reports/{reportId}
/reports/{reportId}/events/{eventId}        # Immutable append-only lifecycle & SLA events
/reports/{reportId}/evidence/{evidenceId}   # Initial, redacted, and resolution evidence refs
/hotspots/{hotspotId}                       # Recurring GVPs, chronic dust/burning & civic-hygiene hotspots
/aqiSnapshots/{h3Index}                     # Cached hyperlocal AQI + weather + GRAP snapshots
/actionGuides/{guideId}                     # Curated, localized AQI/waste/civic-sense/municipal playbooks
/escalations/{escalationId}                 # Citizen escalation records & drafted grievance metadata
/assignments/{assignmentId}
/routingRules/{ruleId}
/notifications/{notificationId}
/auditLogs/{auditId}                        # Immutable security, PII access & state-change audit log
```

---

## 4. Core REST API (v1)

### Reporting & Verification
| Method & Path | Purpose |
|---|---|
| `POST /v1/uploads/signed-url` | Issue short-lived Cloud Storage upload URL with MIME/size constraints |
| `POST /v1/reports/analyze` | Run PII redaction preview + Gemini multimodal analysis + duplicate/AQI enrichment prior to final submit |
| `POST /v1/reports` | Create report (requires `Idempotency-Key`), execute routing rules, return tracking ID & matched Solution Guides |
| `GET /v1/reports` | List citizen's own reports or role-filtered operator queue (filters: domain, category, severity, status, ward, grapActive, slaBreached) |
| `GET /v1/reports/{id}` | Retrieve full report detail, timeline events, redacted evidence signed URLs, and escalation eligibility |
| `POST /v1/reports/{id}/confirm` | Citizen "Still Present / Impacts Me" confirmation on a nearby public issue (deduped 1 per user) |
| `POST /v1/reports/{id}/events` | Authorized operator/authority status transition, assignment, or internal note |
| `POST /v1/reports/{id}/merge` | Merge duplicate reports into a canonical parent case |
| `POST /v1/reports/{id}/verify` | Authority uploads resolution evidence → triggers Verification Agent → invites citizen confirmation |

### Live AQI, Environment & Maps
| Method & Path | Purpose |
|---|---|
| `GET /v1/aqi/current?lat=&lng=` | Return cached hyperlocal NAQI, 7 pollutants, WHO comparison, weather, active GRAP stage, and top 3 "What To Do Now" actions |
| `GET /v1/aqi/forecast?lat=&lng=&hours=24` | Hourly AQI forecast + recommended low-pollution outdoor/ventilation windows |
| `GET /v1/aqi/heatmap-config` | Authorized proxy/token config for Google Maps Air Quality `heatmapTiles` |
| `GET /v1/map/issues?bbox=&domain=&status=` | Privacy-safe clustered issues + anonymized GVP hotspots (fuzzed coordinates where needed for residential privacy) |
| `GET /v1/environment/ward-scorecard/{wardId}` | Public anonymized ward cleanliness, GVP trend, resolution SLA, and AQI summary |

### Citizen Solutions Hub & Municipal Escalation
| Method & Path | Purpose |
|---|---|
| `GET /v1/guides?pillar=&aqi=&category=&lang=` | Retrieve curated AQI, waste, civic-sense, climate, and municipal reporting guides |
| `GET /v1/guides/waste-sorter?q=` | Instant lookup ("Which of the 4 SWM 2026 streams does item X belong to?") |
| `POST /v1/citizen/actions/{guideId}/progress` | Save citizen checklist progress (private) |
| `GET /v1/municipal-directory?lat=&lng=` | Resolve verified ULB ward office, Swachhata, SPCB, CPCB SAMEER, State Portal, and CPGRAMS details for a location |
| `POST /v1/escalations/draft` | Generate an editable, localized Official Municipal Complaint / SPCB Air Violation / CPGRAMS Appeal / RTI Draft from an existing `reportId` |
| `POST /v1/escalations` | Record an external escalation reference (e.g., Swachhata / SAMEER / CPGRAMS ticket number) onto the report timeline |

### Operator & Admin
| Method & Path | Purpose |
|---|---|
| `GET /v1/organizations/{id}/dashboard` | Operator metrics: SLA compliance, GVP resolution rate, GRAP emergency backlog, AI accuracy |
| `GET /v1/organizations/{id}/export` | Role-authorized CSV / GeoJSON / Swachhata-compatible export |
| `PUT /v1/admin/routing-rules/{ruleId}` | Manage GIS/domain routing rules & GRAP escalation thresholds |

---

## 5. Mandatory API Governance Rules

1. **Auth & Attestation:** Firebase ID Token + Firebase App Check verified on every authenticated and public-write request.
2. **RBAC:** Server-side custom claims & organization/ward scoping enforced on every operator/admin endpoint.
3. **Idempotency:** `Idempotency-Key` header mandatory on all `POST` write operations (crucial for flaky mobile web & offline PWA retries).
4. **Rate Limiting:** Per-user, per-IP, and per-endpoint token buckets (strict caps on `/analyze` and `/escalations/draft` to prevent Gemini cost abuse).
5. **Strict Validation:** OpenAPI / Zod schema validation on inputs and AI outputs; reject unknown fields.
6. **Auditability:** Every status change, unredacted evidence view, duplicate merge, and admin rule edit writes an immutable `auditLogs` entry.
7. **Zero Direct Client Writes:** Firestore Security Rules deny client writes to all operational collections (read-only allowed only where strictly scoped, or served entirely via API).
