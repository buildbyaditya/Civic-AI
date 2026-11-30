# CIVIC AI — Goals & Roadmap

## 12-Month Objective

Launch an **India-first Web App (PWA)** pilot in one target city—proving that CIVIC AI cuts reporting friction across **waste management, cleanliness, civic sense, AQI/air pollution, and civic infrastructure**, empowers citizens with actionable **environment/AQI solution & municipal escalation guides**, and accelerates verified municipal resolution—then expand with a **Dart/Flutter native iOS & Android app** and multi-city authority integrations.

---

## Phase 0 — Web Prototype (Weeks 1–3)

**Goal:** Prove the core multimodal reporting + AQI context + citizen guidance loop end-to-end on the web.

**Deliver:**
- Responsive mobile-first Web PWA shell (Next.js + TypeScript)
- Web camera capture + GPS pin confirmation + Cloud Storage upload
- Gemini multimodal classification across core waste, cleanliness, air-pollution, and road-damage categories
- Live hyperlocal AQI card (Google Maps Air Quality API + NAQI/WHO display)
- Firestore report persistence + basic operator web queue
- Initial static Action Guides (AQI Protection, 4-Stream Waste Segregation, Municipal Reporting Basics)

**Success criteria:**
- End-to-end mobile web report created in **under 45 seconds**
- AI classifies core waste/cleanliness/smoke/road test set at **>= 85% top-1 accuracy**
- Live AQI card loads in **< 1.5 seconds** using spatial caching

---

## Phase 1 — Production Web App / PWA MVP (Weeks 4–12)

**Goal:** Production-ready Web Application (no native app yet) serving citizens, RWAs, and civic operators with full environmental, waste, civic-sense, and citizen-guidance depth.

**Deliver:**
- **Citizen Web PWA:**
  - Full 5-domain reporting (Infrastructure, Waste & Cleanliness, Civic Sense Hotspots, AQI/Visible Pollution, Environment & Climate)
  - Offline draft capture (IndexedDB + Service Worker sync + iOS Safari opportunistic sync)
  - Automated face/license-plate blurring & anti-vigilantism safety pipeline
  - Duplicate detection & nearby-issue confirmation ("Me Too / Still There")
  - Live **AQI & Environment Hub** (500m heatmap overlay, 7 pollutants, 24h forecast, GRAP Stage I–IV alerts, OpenAQ fallback)
  - Full **Citizen Solutions Hub** (interactive checklists for AQI protection/reduction, SWM Rules 2026 4-stream waste, home/RWA composting, civic-sense habits, climate action)
  - **Municipal Reporting & 4-Tier Escalation Guide** + AI Grievance/Escalation/RTI Letter Drafter
  - Multilingual foundation (English + Hindi + 1 regional pilot language)
  - Web Push (FCM) & email notifications + report tracking timeline
- **Operator & Municipal Web Console:**
  - Priority queue, SLA timers, GRAP alert filter, ward/zone clustering, GVP hotspot tracker, before/after resolution verification, duplicate merge, role-based access, audit logs, and export
- **Platform Foundation:**
  - OpenAPI 3.1 shared contracts (`packages/shared-contracts`) and shared Material 3 design tokens (`packages/design-tokens`) engineered specifically so Phase 2 Flutter plugs in cleanly
  - Security baseline (Firebase Auth, App Check, rate limiting, DPDP-aligned privacy controls) & BigQuery analytics

**Success criteria:**
- Median report creation time **< 30 seconds** on mid-range mobile browsers (4G)
- 99.5% API availability; < 5s median AI analysis latency
- Verified resolution workflow working end-to-end with pilot NGO/ward partners

---

## Phase 2 — City Pilot + Dart/Flutter Native iOS & Android Expansion (Months 4–6)

**Goal:** Validate real municipal/pollution-board operations in a pilot city while launching the **Dart/Flutter native iOS and Android apps** for power users, field inspectors, and daily AQI monitoring.

**Deliver:**
- **Dart / Flutter Native iOS & Android App (`apps/mobile-flutter/`):**
  - Shared OpenAPI Dart client + FlutterFire (Auth, Firestore, Storage, FCM, App Check) + shared M3 design tokens
  - Native camera pipeline (`camera` / CameraX / AVFoundation) with low-light capture & optional on-device PII blur preview
  - Encrypted local SQLite (`Drift`) offline queue + true OS background uploads (`WorkManager` on Android, `BGTaskScheduler` on iOS)
  - Native push notifications for GRAP/AQI spikes and SLA updates
  - Home-screen AQI & "Quick Report" widgets (Android App Widgets + iOS WidgetKit)
  - App Store & Google Play release
- **City Pilot & Institutional Operations:**
  - Direct integration / structured dispatch with 1 pilot Urban Local Body (ULB) and/or SPCB workflow
  - Configurable ward-level SLA policies & automated escalation ladders (including Swachhata-MoHUA / SAMEER / CPGRAMS handoff kits)
  - NASA FIRMS satellite fire/burning correlation layer in operator map
  - RWA / Community Cleanup Drive organizer & ward cleanliness leaderboards (opt-in, constructive)
  - Operator copilot summaries & citizen satisfaction / verification loops

**Success criteria:**
- Measurable reduction in median resolution time for waste/burning complaints in pilot wards
- >= 70% citizen resolution-verification agreement on closed cases
- >= 98% offline-to-online sync success across iOS & Android Flutter clients

---

## Phase 3 — Multi-City Civic & Climate Intelligence Platform (Months 7–12)

**Goal:** Scale from single-city pilot to a reusable civic, sanitation, and clean-air intelligence network across multiple cities.

**Deliver:**
- Multi-city tenancy with configurable issue taxonomies, ward GIS polygons, municipal directories, and regional languages
- Direct API connectors for municipal work-order systems, Swachhata/SBM-U 2.0 GFC tracking, and PRANA/NCAP clean-air reporting
- **Ward Cleanliness & Climate Scorecards:** Open, anonymized public dashboards tracking GVP elimination, $\text{PM}_{2.5}$ exposure trends, urban heat risk, and estimated $\text{CO}_2\text{e}$ / $\text{PM}_{2.5}$ avoided
- Predictive hotspot modeling (forecasting recurring garbage dumps, seasonal burning corridors, and monsoon waterlogging zones in BigQuery ML)
- WhatsApp & voice-first citizen intake channels for low-literacy and low-bandwidth communities
- NGO, academic, and journalism Open Data API & research portal

---

## Long-Term Vision

CIVIC AI evolves from a complaint intake web app into a **real-time urban environmental nervous system**—uniting ground-truth citizen observations, satellite/sensor AQI feeds, behavioral citizen solutions, and municipal execution.

## Strategic Moat

1. **Multimodal labeled civic & environmental dataset** (waste types, open burning, C&D dust, before/after cleanups across Indian & global urban contexts)
2. **Hyperlocal issue-to-AQI correlation graph** linking micro-level human sources (burning, dust, dumps) to real-time air quality spikes
3. **Localized authority & municipal escalation routing graph** (ward boundaries, ULB/SPCB contacts, statutory escalation templates)
4. **Verified resolution outcome data** proving which interventions permanently eliminate GVPs and dust/burning hotspots
5. **High citizen trust** built on privacy-first, non-vigilante design and genuinely helpful everyday AQI/waste/climate action guides
6. **Continuous AI evaluation suite** tuned specifically for real-world street imagery and Indian/multilingual civic language
