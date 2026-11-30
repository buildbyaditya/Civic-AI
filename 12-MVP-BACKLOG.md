# CIVIC AI — Prioritized Backlog

## P0 — Phase 1 Web App (PWA) Core Launch

### Platform, Auth & Contracts
- [ ] Monorepo setup (`apps/web`, `packages/shared-contracts`, `packages/design-tokens`, `services/*`)
- [ ] OpenAPI 3.1 contract + Material 3 `tokens.json` → Tailwind CSS pipeline
- [ ] Firebase Auth (Phone OTP, Google, Guest preview) + Firebase App Check
- [ ] Role-based authorization (Citizen, Operator, Supervisor, Admin) + immutable audit logs
- [ ] Cloud Run microservices skeleton (`api`, `ai`, `aqi-env`, `routing-escalation`, `moderation`, `notifications`)

### Citizen Web PWA Reporting (5 Domains)
- [ ] Mobile-first camera/gallery capture + client-side Canvas/Wasm compression & EXIF stripping
- [ ] Browser Geolocation + editable Google Map pin + reverse geocoding + ward lookup
- [ ] Automated face & license-plate blurring (`moderation-service`) + safe-distance & emergency (112) banners
- [ ] Gemini Flash multimodal classification across Waste, Civic Sense Hotspots, AQI/Emissions, Environment/Climate & Infrastructure
- [ ] Structured AI result review card (visibly labeled, citizen-editable, manual fallback)
- [ ] Auto-attachment of local AQI / $\text{PM}_{2.5}$ / weather / active GRAP stage to reports
- [ ] Firestore report persistence, idempotent API writes, rate limiting & monitoring
- [ ] Report tracking timeline + Web Push (FCM) & email status notifications

### Live AQI Hub & Citizen Solutions MVP
- [ ] `aqi-env-service` with Google Maps Air Quality API + Weather API + H3 spatial caching + OpenAQ v3 fallback
- [ ] Citizen Home live NAQI card (0–500 + WHO 2021 multiplier + GRAP Stage I–IV banner)
- [ ] Interactive Map combining Google Air Quality heatmap tiles + clustered civic/environmental issues
- [ ] Citizen Solutions Hub MVP: Dynamic AQI "What To Do Now" playbooks + SWM Rules 2026 4-stream waste segregation guide + Civic Sense & Climate checklists
- [ ] Municipal Reporting Guide MVP: 4-tier escalation guide + pilot city verified `/municipalDirectories` (ULB, Swachhata-MoHUA, SPCB, CPCB SAMEER, CPGRAMS)

### Operator Web Console
- [ ] Operator triage queue (domain, severity, SLA countdown, GRAP emergency filter, ward)
- [ ] Command map (issue clusters + AQI heatmap + GVP markers)
- [ ] Case detail drawer (redacted evidence viewer, AI summary, environmental context, status transitions, assignment)

---

## P1 — Phase 1.5 Depth (Solutions, Escalation, Trust & Offline)

- [ ] Offline Web PWA draft queue (`Dexie.js` IndexedDB + Serwist Background Sync + iOS Safari opportunistic sync)
- [ ] Interactive **"Which Bin?" 4-Stream Waste Sorter** search tool + Home/RWA Composting & Adopt-a-Spot Cleanup Toolkit
- [ ] Guarded **AI Official Complaint / Escalation / RTI Letter Drafter** (English + Hindi, PDF/Copy export, verified portal handoff)
- [ ] Automatic SLA breach escalation prompts & external ticket ID linking (Swachhata / SAMEER / CPGRAMS)
- [ ] Geospatial + semantic duplicate detection + citizen "Confirm Still Present" upvote
- [ ] Recurring Garbage Vulnerable Point (GVP) hotspot tracker on operator map
- [ ] Authority resolution photo upload + Gemini Pro before/after verification + citizen confirmation loop
- [ ] Voice-note / speech-to-text reporting + full multilingual UI (English, Hindi, pilot regional language)
- [ ] Ward Cleanliness & AQI Scorecard (public anonymized analytics) + WCAG 2.2 AA accessibility audit
- [ ] Gold AI evaluation dataset & automated regression suite (including fog-vs-smoke & PII redaction tests)

---

## P2 — Phase 2 Dart / Flutter Native iOS & Android App + City Scale

### Dart / Flutter Native Expansion (`apps/mobile-flutter/`)
- [ ] Scaffold Flutter Clean Architecture app importing shared OpenAPI Dart client & Material 3 design tokens
- [ ] FlutterFire integration (Auth, App Check Play Integrity / App Attest, Storage, Native FCM Push)
- [ ] Native camera pipeline (`camera` / CameraX / AVFoundation) + optional on-device PII blur preview
- [ ] Encrypted `Drift` SQLite offline draft queue + true background uploads (`WorkManager` Android / `BGTaskScheduler` iOS)
- [ ] Native Google Maps + Air Quality heatmap tile layer
- [ ] Home Screen AQI & Quick-Report Widgets (Android App Widgets + iOS WidgetKit) & iOS Live Activities for GRAP alerts
- [ ] App Store & Google Play release with web-to-app deep-link parity

### Platform & Climate Intelligence Scale (Phase 2.5–3)
- [ ] NASA FIRMS satellite active-fire / stubble-burning correlation layer on operator & climate map
- [ ] Google Maps Pollen API & Solar API (RWA rooftop clean-energy guide) integrations
- [ ] Direct municipal work-order / Swachhata / SPCB API connectors
- [ ] WhatsApp & IVR voice-first citizen intake channels
- [ ] BigQuery ML predictive hotspots (chronic GVPs, seasonal smog corridors, monsoon flooding zones)
- [ ] Multi-city tenancy, Open Civic & Environmental Data API, and NGO/academic research portal
