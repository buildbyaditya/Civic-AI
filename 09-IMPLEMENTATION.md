# CIVIC AI — Implementation Plan

## 1. Lean Build Team

Because **Phase 0 & Phase 1 are Web-first (PWA only)**, no native iOS or Android engineer is needed for MVP—cutting early engineering burn while shipping both mobile and desktop experiences simultaneously.

### Phase 1 Team (Web App / PWA MVP — 3 to 5 people)
- **1 Product / Tech Lead** (architecture, OpenAPI contracts, municipal pilot partnerships)
- **1–2 Full-Stack Web Engineers** (Next.js App Router PWA, Google Maps + AQ heatmap, IndexedDB offline drafts, Operator Console)
- **1 Backend / Cloud & AI Engineer** (Cloud Run microservices, Gemini multimodal/drafter orchestration, AQI spatial cache, Firestore/BigQuery)
- **1 Product Designer** (Material 3 `tokens.json`, mobile-first PWA UX, AQI visual system, Solutions Hub clarity)
- **Part-time QA / Security & Environmental Content Advisor** (verifying Indian SWM 2026 / GRAP / municipal escalation guides)

### Phase 2 Team Addition (Dart / Flutter Native iOS & Android Expansion)
- **+1 Senior Flutter / Dart Engineer** (reuses 100% of existing OpenAPI contracts, Firebase backend, and Material 3 design tokens—no backend team doubling required).

---

## 2. Phase 1 — Web App / PWA Build Sprints (Sprints 0–8, ~12–16 Weeks)

### Sprint 0 — Foundation & Shared Contracts (Weeks 1–2)
- Monorepo setup (`apps/web`, `packages/shared-contracts`, `packages/design-tokens`, `services/*`, `infra/`)
- GCP (`asia-south1` / `asia-south2`) & Firebase projects (dev/staging/prod), IAM, Secret Manager, App Check
- OpenAPI 3.1 contract skeleton + Style Dictionary Material 3 tokens compiled to Tailwind CSS
- CI/CD pipelines (GitHub Actions → Firebase App Hosting + Cloud Run) & BigQuery telemetry sink

### Sprint 1 — Web PWA Capture, Auth & Offline Drafts (Weeks 3–4)
- Firebase Auth (Phone OTP, Google, Guest preview) + DPDP consent flow
- Mobile-first PWA camera capture (`MediaDevices` / native file capture), gallery upload, client-side Canvas/Wasm compression & EXIF stripping
- Browser Geolocation + interactive Google Map pin + landmark input
- IndexedDB (`Dexie.js`) offline draft queue + Serwist Service Worker + iOS Safari opportunistic foreground sync
- Signed-URL Cloud Storage uploads + `POST /v1/reports` baseline

### Sprint 2 — Gemini Multimodal Triage & Privacy Redaction (Weeks 5–6)
- `moderation-service`: automated face & license-plate blurring + anti-vigilantism/emergency safety checks
- `ai-service`: Gemini Flash multimodal classification across all **5 domains** (Waste & Cleanliness, Civic Sense Hotspots, AQI/Emissions, Environment/Climate, Infrastructure)
- Strict JSON schema validation, severity estimation, multilingual description normalization, and manual-fallback path
- Initial 300-image gold civic/waste/smoke evaluation harness

### Sprint 3 — Live AQI, Environment Hub & Spatial Caching (Weeks 7–8)
- `aqi-env-service`: Google Maps Air Quality API (`currentConditions`, `forecast`, `heatmapTiles`) + Weather API + **OpenAQ v3** verification/fallback
- H3 Resolution-8 spatial cache in Firestore (15–30 min TTL) + Cloud Scheduler pre-warming for pilot city wards
- Citizen Home live AQI Hero Card (India NAQI 0–500 + WHO 2021 multiplier + active GRAP Stage I–IV banner)
- Interactive Map combining AQI heatmap overlay + clustered civic/environmental issue pins + auto-attaching AQI context to every report

### Sprint 4 — Citizen Solutions Hub & Municipal Escalation Guide (Weeks 9–10)
- `actionGuides` CMS schema & seed content (research-verified AQI health & source-reduction playbooks, SWM Rules 2026 4-stream interactive waste sorter, home/RWA composting, civic-sense & climate checklists)
- `/municipalDirectories` seeded for pilot city (ULB ward offices, Swachhata-MoHUA, SPCB, CPCB SAMEER, State Portal, CPGRAMS, RTI filing info)
- Interactive **4-Tier Municipal Escalation Wizard** + guarded **AI Complaint / Escalation / RTI Letter Drafter** (English + Hindi + PDF/Copy export)
- Post-submit contextual "What You Can Do Right Now" action recommendations

### Sprint 5 — Ward Routing, Duplicates & Operator Console (Weeks 11–12)
- `routing-escalation-service`: ward GIS point-in-polygon routing, dynamic GRAP severity boost, SLA timers, duplicate candidate detection, and recurring GVP hotspot linking
- Operator Web Console: priority triage queue, GRAP Emergency Mode filter, command map, case drawer, assignment, status transitions, duplicate merge, and CSV/GeoJSON export

### Sprint 6 — Tracking, Notifications & Before/After Verification (Week 13)
- Citizen report timeline with SLA countdown & automatic escalation prompt on breach
- `notification-service`: FCM Web Push + email alerts for case progress & severe AQI/GRAP triggers
- Authority resolution photo upload + **Verification Agent** (Gemini Pro) before/after comparison + citizen confirmation loop

### Sprint 7 — Pilot Hardening, Localization & Accessibility (Week 14)
- Cross-browser & mobile PWA QA matrix (Android Chrome, iOS Safari PWA install/camera/sync, desktop browsers, 3G throttling)
- WCAG 2.2 AA audit (keyboard nav, ARIA, color-blind-safe AQI badges, 48px targets)
- Full localization pass (English + Hindi + 1 pilot regional language)
- Load testing (simulated GRAP Stage IV 10× AQI spike), security penetration checks, rate-limit & abuse-queue verification

### Sprint 8 — Web Production & City Pilot Launch (Weeks 15–16)
- Production web launch with QR-code ward onboarding posters (zero-download reporting)
- Pilot city operator onboarding (ULB/NGO partners), SLO dashboards, incident runbooks, and BigQuery unit-economics tracking

---

## 3. Phase 2 — Dart / Flutter Native iOS & Android Expansion (Sprints 9–12)

*(Detailed engineering guide in `18-FLUTTER-MOBILE-EXPANSION.md`.)*

- **Sprint 9 — Flutter Core & Shared Contracts:** Scaffold `apps/mobile-flutter/`, generate Dart OpenAPI client from `packages/shared-contracts`, import Material 3 `ThemeData` from `packages/design-tokens`, wire FlutterFire (Auth, App Check, FCM, Storage).
- **Sprint 10 — Native Camera, Maps & Offline SQLite Sync:** Native `camera` plugin, `google_maps_flutter` + AQI heatmap tile overlay, encrypted `Drift` SQLite draft queue + Android `WorkManager` / iOS `BGTaskScheduler` true background uploads.
- **Sprint 11 — AQI Widgets, Solutions Parity & Native Push:** Port full Citizen Solutions Hub, 4-stream sorter, Municipal Escalation Drafter, Home Screen AQI Widgets (Android App Widgets / iOS WidgetKit), and rich GRAP push alerts.
- **Sprint 12 — Store Release & Dual-Client Parity:** iOS App Store & Google Play privacy disclosures, crash/performance monitoring, deep-link parity with Web PWA URLs, and phased rollout.

---

## 4. Definition of Done

A feature is done **only** when it includes:
- Unit, integration, and (for UI flows) E2E automated tests
- OpenAPI schema & validation updates (keeping Web and future Flutter contracts aligned)
- Error handling & offline/fallback behavior verified
- Role-based authorization & privacy/redaction verification
- Immutable audit logging for state mutations
- WCAG 2.2 AA accessibility check & localized strings
- Telemetry/cost logging & production monitoring alerts
- Updated documentation in `docs/`
