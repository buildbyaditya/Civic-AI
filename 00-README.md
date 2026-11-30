# CIVIC AI — Product, Research & Engineering Blueprint

## Executive decision

- **Phase 0 & Phase 1 (Now): Web-First Progressive Web App (PWA)** — responsive, mobile-first web application serving citizens (reporting, live AQI & environment hub, citizen action/solution guides, municipal escalation wizard) alongside municipal operators, NGOs, and researchers from a single unified web deployment.
- **Phase 2+ (Next): Dart / Flutter Native iOS & Android App** — a single Dart codebase compiling to native iOS and Android binaries, sharing 100% of the OpenAPI backend contracts, Firebase Auth/Firestore/Storage services, and Material 3 design tokens, unlocking true background offline uploads (`WorkManager` / `BGTaskScheduler`), native camera pipelines, push alerts, and home-screen AQI widgets.

**Why Web-first now, Dart/Flutter native later:**
1. **Zero install friction for civic adoption:** Citizens can scan a QR code on a municipal bin, ward noticeboard, or social link and file a geotagged report or check local AQI in under 30 seconds via mobile browser without downloading an app.
2. **Faster, leaner MVP delivery:** Shipping one TypeScript/Next.js PWA codebase serves mobile browsers, desktop citizens, and municipal operator dashboards simultaneously while proving product-market fit and municipal routing loops.
3. **Clean path to native iOS + Android:** Rather than building Android-only Kotlin and rewriting later for iOS, standardizing on **Dart/Flutter** for Phase 2 delivers both iOS and Android natively with identical UX tokens and zero backend changes.

---

## Product thesis

CIVIC AI is an AI-powered **civic cleanliness, waste management, air quality (AQI), environmental resilience, and citizen action platform**.

> **See a civic or environmental problem → capture it in seconds → AI classifies it & enriches live AQI/location context → routes to the right municipal or pollution authority → guides citizens on how to protect themselves & solve root causes → tracks SLA & escalation → verifies clean resolution.**

Unlike passive complaint apps, CIVIC AI combines **two reinforcing engines**:
1. **Civic & Environmental Issue Reporting + Accountability:** Fast multimodal reporting, AI triage, duplicate clustering, municipal/pollution-board routing, guided multi-tier escalation (ULB → SPCB/CPCB → CPGRAMS → RTI/NGT), and photo-verified closure.
2. **Live AQI, Environment Intelligence & Citizen Solutions Hub:** Real-time hyperlocal AQI (500m × 500m grid aligned with India CPCB NAQI & WHO 2021 guidelines), GRAP emergency alerts, and step-by-step **"What To Do / How We Can Solve This"** playbooks for air pollution, 4-stream waste segregation (SWM Rules 2026), civic sense, urban climate action, and navigating municipal reporting.

---

## Five core issue domains

1. **Waste Management & Cleanliness** — uncollected garbage, Garbage Vulnerable Points (GVPs), overflowing bins, illegal dumping, construction & demolition (C&D) waste, unsegregated waste, plastic/e-waste/biomedical dumping, dead animals, filthy public toilets, choked drains, polluted lakes/nullahs.
2. **Civic Sense & Public Hygiene (Hotspot-Centric)** — chronic public littering spots, spitting/staining zones, open urination/defecation gaps (missing bins/toilets), footpath encroachments, public defacement, water wastage, noise hotspots — strictly privacy-preserving and anti-vigilante (targets public infrastructure & sanitation gaps, never doxxes individuals).
3. **Air Quality (AQI) & Visible Pollution** — open garbage/leaf/crop burning, unpaved road dust, uncovered C&D dust violations, industrial black smoke, smoky commercial vehicles/DG sets, biomass burning; paired with live hyperlocal AQI ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{SO}_2$, $\text{CO}$, $\text{O}_3$, $\text{NH}_3$) and GRAP Stage I–IV compliance tracking.
4. **Environment & Climate Change** — illegal tree felling/root concretization, urban heat island (UHI) bare zones, wetland/waterbody encroachment, urban flooding/waterlogging, green-cover deficit requests, groundwater/rainwater-harvesting gaps.
5. **Core Civic Infrastructure** — potholes/road damage, broken streetlights, damaged sidewalks/accessibility barriers, leaking water mains, damaged public signage.

---

## Core Google & Open-Data stack

- **Gemini API / Vertex AI:** Multimodal classification, severity/routing extraction, multilingual translation, before/after verification, and guarded Citizen Complaint/RTI Letter Drafting.
- **Google Maps Platform + Environment APIs:** Maps JS, Geocoding/Reverse Geocoding, Places, **Air Quality API** (`currentConditions`, `forecast`, `history`, `heatmapTiles`), **Weather API**, **Pollen API**, and **Solar API** (urban heat/clean-energy insights).
- **Open Environmental Data Feeds:** CPCB CAAQMS / **OpenAQ v3** (open air-quality verification & fallback) and **NASA FIRMS** (satellite MODIS/VIIRS thermal anomaly & fire-burning correlation).
- **Firebase & Google Cloud:** Firebase Auth, App Check, Firestore, Cloud Storage, Firebase App Hosting / Cloud Run, Cloud Scheduler, Pub/Sub, Cloud Tasks, BigQuery, FCM (Web Push now; native iOS/Android Push via FlutterFire in Phase 2), Secret Manager, Cloud Logging/Monitoring, Cloud Armor.

---

## Document bundle index (19 documents)

### Core Product, UX & Strategy
| # | File | Purpose |
|---|---|---|
| 00 | `00-README.md` | Master blueprint overview, platform strategy, and repository map |
| 01 | `01-PRD.md` | Product Requirements Document (5 civic/env domains + AQI + Citizen Solutions Hub) |
| 02 | `02-GOALS-ROADMAP.md` | 12-month phased roadmap (Web PWA MVP → Pilot + Dart/Flutter Native → Multi-City Platform) |
| 03 | `03-FEATURES.md` | Detailed feature specs (Citizen Web App, AQI Hub, Solutions & Municipal Guides, Operator Console) |
| 04 | `04-UX-DESIGN.md` | Mobile-first Web PWA UX, AQI visual language, Solutions Hub flows, shared M3 token bridge |

### Architecture, Stack, Data & Trust
| # | File | Purpose |
|---|---|---|
| 05 | `05-ARCHITECTURE.md` | Modular serverless architecture, AQI ingestion layer, Web PWA offline sync & Flutter readiness |
| 06 | `06-GOOGLE-STACK.md` | Google Cloud, Gemini, Maps Environment APIs, OpenAQ/FIRMS, and 8-agent orchestration map |
| 07 | `07-DATA-API.md` | Firestore collections, enriched civic/env/AQI schemas, OpenAPI-first REST v1 contract |
| 08 | `08-SECURITY-PRIVACY.md` | Threat model, anti-vigilantism/PII redaction, citizen physical safety, DPDP Act 2023 compliance |

### Delivery, Economics, Quality & Decisions
| # | File | Purpose |
|---|---|---|
| 09 | `09-IMPLEMENTATION.md` | Web-first Sprint 0–8 execution plan + Phase 2 Dart/Flutter Sprint 9–12 expansion plan |
| 10 | `10-COST-MODEL.md` | 2026 Google Maps per-SKU pricing, Air Quality spatial caching, Gemini & build-cost model |
| 11 | `11-TESTING-OBSERVABILITY.md` | AI gold datasets, PWA cross-browser/iOS offline QA, AQI fallback tests, SLOs & observability |
| 12 | `12-MVP-BACKLOG.md` | Prioritized P0 (Web PWA), P1 (Solutions/Escalation/AQI Depth), P2 (Flutter Native & Scale) |
| 13 | `13-DECISIONS.md` | Architecture Decision Records (ADR-001 through ADR-009) |

### New Research & Implementation Deep-Dives
| # | File | Purpose |
|---|---|---|
| 14 | `14-RESEARCH-FOUNDATION.md` | Evidence synthesis: WHO 2021 vs India NAQI/GRAP, SWM Rules 2026, behavioral science, civic-tech benchmark |
| 15 | `15-TAXONOMY-AQI-CLIMATE.md` | Complete 5-domain issue taxonomy, SLAs, authority routing matrix, Gemini schemas, AQI/climate pipeline |
| 16 | `16-CITIZEN-SOLUTIONS-MUNICIPAL-GUIDE.md` | Full playbooks: AQI protection & reduction, 4-stream waste, civic sense, climate action & 4-tier municipal escalation |
| 17 | `17-WEB-IMPLEMENTATION-GUIDE.md` | Concrete Phase 1 Web PWA architecture (Next.js, Serwist, Dexie, Maps AQ tiles, Cloud Run services) |
| 18 | `18-FLUTTER-MOBILE-EXPANSION.md` | Concrete Phase 2+ Dart/Flutter native iOS & Android blueprint (Clean Arch, Riverpod, Drift, WorkManager, FlutterFire) |

---

## Repository structure

```text
civic-ai/
  docs/                         # This 19-document specification & research bundle
  packages/
    shared-contracts/           # OpenAPI 3.1 specs, JSON schemas (generates TS & Dart clients)
    design-tokens/              # Material 3 tokens.json (generates Tailwind CSS & Flutter ThemeData)
  apps/
    web/                        # Phase 0–1: Next.js App Router PWA (Citizen App + AQI/Solutions + Operator Console)
    mobile-flutter/             # Phase 2+: Dart / Flutter Native iOS & Android app
  services/
    api/                        # Core REST API gateway & report lifecycle service (Cloud Run)
    ai/                         # Gemini multimodal triage, verification & complaint-drafting service
    aqi-env/                    # Google Air Quality + Weather + OpenAQ v3 + NASA FIRMS aggregation & spatial cache
    routing-escalation/         # Ward/ULB/SPCB/CPCB routing rules, SLA monitor & escalation engine
    notifications/              # Web Push (FCM), email, WhatsApp/SMS dispatch & GRAP alert broadcaster
    moderation/                 # PII/face/plate blurring, abuse detection & anti-vigilantism checks
    integrations/               # Municipal 311, Swachhata-MoHUA, SPCB/CPCB, CPGRAMS export & connectors
  infra/                        # Terraform / IaC, Firestore rules & indexes, Cloud Scheduler jobs
  tests/                        # AI eval harness, E2E Playwright (Web), contract tests, load tests
```
