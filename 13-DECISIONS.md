# CIVIC AI — Architecture Decision Records (ADRs)

## ADR-001 (Superseded → Updated): Web-First PWA Now, Dart / Flutter Native iOS & Android Later

- **Status:** Accepted (Supersedes initial Kotlin Android-first draft)
- **Decision:** Launch Phase 0 & Phase 1 exclusively as a **mobile-first, responsive Progressive Web App (Next.js / TypeScript PWA)** covering citizens, AQI/solutions, and operators. Build native mobile apps in Phase 2 using **Dart / Flutter** targeting both **iOS and Android** from a single native codebase.
- **Rationale:**
  - **Zero download friction:** Citizens can report garbage, open burning, or check hyperlocal AQI instantly from a QR code or web link without a 50MB store download.
  - **Faster, leaner MVP:** One unified TypeScript/React codebase delivers mobile web, desktop citizen hubs, and municipal operator consoles simultaneously (~30–40% faster/cheaper than maintaining Kotlin + Web in Phase 1).
  - **Unified iOS + Android path:** Choosing Dart/Flutter for Phase 2 avoids rebuilding an Android-only Kotlin app a second time in Swift for iOS, while unlocking native capabilities Web PWAs lack (especially iOS background uploads via `BGTaskScheduler`, native camera pipelines, and home-screen AQI widgets).
- **Trade-offs & Mitigation:** iOS Safari does not support the Web Background Sync API; mitigated in Phase 1 via Dexie.js IndexedDB persistence + an explicit opportunistic foreground sync engine with clear pending-upload badges until Phase 2 Flutter arrives.

---

## ADR-002: Modular Serverless First on Google Cloud & Firebase

- **Status:** Accepted
- **Decision:** Run stateless backend microservices on **Cloud Run**, paired with Firebase Auth, App Check, Firestore, Cloud Storage, Pub/Sub, Cloud Tasks, Cloud Scheduler, and BigQuery (deployed in India regions `asia-south1` / `asia-south2` for India-first pilots).
- **Rationale:** Low operational overhead, rapid iteration, scale-to-zero dev/staging costs, and automatic horizontal scaling during sudden AQI/GRAP pollution emergencies.

---

## ADR-003: AI Is Advisory Behind Deterministic Policy Controls

- **Status:** Accepted
- **Decision:** Gemini never mutates operational Firestore state directly, never invents GPS coordinates, and never submits official municipal/legal filings autonomously. All AI outputs (classification, routing, verification, grievance/RTI drafts) pass through strict schema validation, deterministic policy checks, and human/citizen confirmation.
- **Rationale:** Safety, legal accountability, zero fabricated statutory citations, predictable municipal SLAs, and auditability.

---

## ADR-004: Firestore for Operational State, BigQuery for Civic & Climate Intelligence

- **Status:** Accepted
- **Decision:** Use Firestore for real-time case lifecycles, cached AQI cells, action guides, and operator queues; stream anonymized events and unit-economics logs to BigQuery for ward scorecards, GVP recurrence analytics, AQI-source correlation, and AI evaluation.
- **Rationale:** Real-time Web and FlutterFire SDK listeners, simple hierarchical document model, clean separation of OLTP vs OLAP workloads.

---

## ADR-005: Mobile-First Utility UX Scaling Upward to Desktop Operator Consoles

- **Status:** Accepted
- **Decision:** Design every citizen workflow (reporting, AQI pulse, Solutions Hub, escalation wizard) for one-handed mobile viewport use first (`< 768px`), progressively enhancing to multi-column desktop layouts and full-screen split-map municipal operator consoles.
- **Rationale:** > 80% of real-world civic and pollution encounters happen outdoors on phones, even when accessed via a mobile browser PWA.

---

## ADR-006: Multi-Source Hyperlocal AQI Fusion with H3 Spatial Caching

- **Status:** Accepted (New)
- **Decision:** Use **Google Maps Air Quality API** (500m × 500m grid, native India NAQI + 7 pollutants + `heatmapTiles`) as primary AQI provider, paired with **Weather API** and cross-verified/backed up by **OpenAQ v3** (CPCB CAAQMS ground stations) and Phase 2 **NASA FIRMS** fire hotspots. Cache readings server-side by **H3 Resolution-8 cell** (`20–30 min TTL`).
- **Rationale:** Eliminates blind spots between sparse physical monitoring stations while cutting Air Quality API costs by **> 95%**, keeping early pilots largely inside Google Maps' 10,000 free monthly request cap and guaranteeing uptime during 10× smog spikes.

---

## ADR-007: Hotspot-Centric Civic Sense Reporting (Strict Anti-Vigilantism)

- **Status:** Accepted (New)
- **Decision:** Frame all civic-sense and public-hygiene reports around **public places, recurring hotspots, and missing infrastructure** (dustbins, public toilets, sanitation collection) rather than targeting or shaming private individuals. Enforce mandatory automated face/license-plate redaction before public display and forbid public comment threads.
- **Rationale:** Behavioral science research proves lasting civic sense comes from removing disorder quickly and fixing infrastructure opportunity gaps—not vigilante shaming, which creates legal liability, DPDP privacy violations, and physical retaliation risks.

---

## ADR-008: Actionable Citizen Solutions & Guided Municipal Escalation as First-Class Product Pillar

- **Status:** Accepted (New)
- **Decision:** Treat the **Citizen Solutions Hub** (AQI health & reduction playbooks, SWM Rules 2026 4-stream waste segregation, civic sense, climate action) and the **4-Tier Municipal Reporting & Escalation Guide** (plus guarded AI Complaint/RTI Drafter) as core Phase 1 MVP features alongside issue reporting.
- **Rationale:** Complaint apps lose citizen trust when authorities are slow or not yet directly integrated. Giving citizens immediate health protection steps, everyday solution habits, and structured legal escalation tools (ULB/Swachhata → SPCB/SAMEER → CPGRAMS → RTI/NGT) delivers real value from Day 1—even before formal municipal API sign-offs.

---

## ADR-009: OpenAPI-First Contracts & Shared Material 3 Design Tokens for Web-to-Flutter Continuity

- **Status:** Accepted (New)
- **Decision:** Maintain a single OpenAPI 3.1 API specification (`packages/shared-contracts`) and a single Material 3 design token registry (`packages/design-tokens/tokens.json`) from Sprint 0, generating TypeScript/Tailwind artifacts for Phase 1 Web and Dart/Flutter `ThemeData` + Dio SDKs for Phase 2 Native Mobile.
- **Rationale:** Guarantees zero backend rewrites, consistent visual & accessibility semantics (especially color-blind-safe AQI scales), and rapid Phase 2 Flutter delivery.
