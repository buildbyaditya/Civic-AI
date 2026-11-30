# CIVIC AI

Civic AI is an anti-slop, mobile-first Next.js 15 web platform (PWA) for Indian cities that turns photo and live voice/camera citizen reports on water leakage, drainage, dirty water, waste management, air quality (AQI), and civic infrastructure into auto-filled, geotagged municipal tickets — paired with **Civic AI Sarthi** and a 6-step Municipal Waste & E-Waste Recycling Desk.

- **Citizen Workspace (`/`, `/report`, `/map`, `/solve`, `/cases`):** Live 500m NAQI telemetry, 1-tap photo or Civic AI Live auto-filled reporting with Google Maps coordinates, water/drainage & SWM Rules 2026 guides, and RTI/CPGRAMS letter drafting.
- **Municipality Workspace (`/municipality`):** **Civic AI Sarthi** daily briefing, live voice dispatch, per-report summaries/CTAs, and the 6-Step Waste & E-Waste Recycling Process (`1. Pick Up -> 2. Receiving -> 3. Sortation -> 4. Hazard Removal -> 5. Processing -> 6. Settlement and Reporting`).
- **Admin & Privacy Settings (`/admin`, `/settings`, `/login`):** Role-based workspaces, configurable SLA rules, audit trail, and private browser IndexedDB API key storage (no `.env` file required).

---

## Run Locally

```bash
cd apps/web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Optional API keys can be saved privately inside your browser's IndexedDB at `/settings` (or in a local ignored `.env.local` based on `apps/web/.env.example`).

---

## Deploy on Cloudflare Workers (OpenNext)

This repository is pre-configured for **Cloudflare Workers** via `@opennextjs/cloudflare` (`apps/web/wrangler.jsonc` & `apps/web/open-next.config.ts`).

### Option 1: Cloudflare Dashboard (Git Integration — Recommended)
1. In **Cloudflare Dashboard -> Workers & Pages -> Create -> Import a repository**, select `buildbyaditya/Civic-AI`.
2. Configure the build settings:
   - **Root directory:** `apps/web`
   - **Build command:** `npm run cf:build`
   - **Deploy command:** `npx wrangler deploy`
3. *(Optional)* Add server-side runtime secrets under **Settings -> Variables and Secrets** (`GEMINI_API_KEY`, `GOOGLE_MAPS_SERVER_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAPS_JS_KEY`), or leave empty and let users configure keys locally in browser IndexedDB via `/settings`.

### Option 2: CLI Deploy via Wrangler
```bash
cd apps/web
npm install
npx wrangler login
npm run deploy
```

---

## Documentation Blueprint (19 Documents)

### Product, Roadmap & UX
| File | Description |
|---|---|
| [00-README.md](./00-README.md) | Master blueprint index, platform strategy, and repository structure |
| [01-PRD.md](./01-PRD.md) | Product Requirements Document covering all 5 civic/environmental domains and Citizen Solutions Hub |
| [02-GOALS-ROADMAP.md](./02-GOALS-ROADMAP.md) | 12-month phased roadmap from Web PWA MVP to City Pilot, Flutter Native, and Multi-City scale |
| [03-FEATURES.md](./03-FEATURES.md) | Detailed feature specs for Citizen Web PWA, Live AQI Hub, Solutions Hub, and Operator Console |
| [04-UX-DESIGN.md](./04-UX-DESIGN.md) | Mobile-first UX/UI, color-blind-safe NAQI tokens, WCAG 2.2 AA accessibility, and Web-to-Flutter token bridge |

### Architecture, Stack, Data & Security
| File | Description |
|---|---|
| [05-ARCHITECTURE.md](./05-ARCHITECTURE.md) | Modular Cloud Run architecture, H3 spatial AQI cache, PWA offline sync, and Flutter readiness |
| [06-GOOGLE-STACK.md](./06-GOOGLE-STACK.md) | Gemini Enterprise/Vertex AI, Google Maps Environment APIs, OpenAQ v3, NASA FIRMS, and 8-agent design |
| [07-DATA-API.md](./07-DATA-API.md) | Firestore collections, enriched schemas, and OpenAPI-first REST v1 contracts |
| [08-SECURITY-PRIVACY.md](./08-SECURITY-PRIVACY.md) | Threat model, anti-vigilantism, automated PII redaction, physical safety protocol, and DPDP Act 2023 compliance |

### Delivery, Economics, QA & Decisions
| File | Description |
|---|---|
| [09-IMPLEMENTATION.md](./09-IMPLEMENTATION.md) | Lean Web-first Sprint 0–8 plan and Phase 2 Dart/Flutter Sprint 9–12 expansion plan |
| [10-COST-MODEL.md](./10-COST-MODEL.md) | 2026 Google Maps per-SKU free tiers, spatial cache savings, Gemini Flash economics, and unit-cost telemetry |
| [11-TESTING-OBSERVABILITY.md](./11-TESTING-OBSERVABILITY.md) | Gold AI eval dataset (including fog-vs-smoke and PII recall), PWA Chrome/iOS QA matrix, and SLOs |
| [12-MVP-BACKLOG.md](./12-MVP-BACKLOG.md) | Prioritized P0 (Web PWA), P1 (Solutions/Escalation/Offline), and P2 (Flutter Native & Scale) checklist |
| [13-DECISIONS.md](./13-DECISIONS.md) | Architecture Decision Records (ADR-001 through ADR-009) |

### Research & Engineering Deep-Dives
| File | Description |
|---|---|
| [14-RESEARCH-FOUNDATION.md](./14-RESEARCH-FOUNDATION.md) | WHO 2021 vs India NAQI/GRAP/NCAP, SWM Rules 2026 & SBM-U 2.0, behavioral science, and civic-tech benchmarks |
| [15-TAXONOMY-AQI-CLIMATE.md](./15-TAXONOMY-AQI-CLIMATE.md) | Full 5-domain / 32-category taxonomy, priority scoring, SLAs, Gemini prompt rules, and AQI fusion pipeline |
| [16-CITIZEN-SOLUTIONS-MUNICIPAL-GUIDE.md](./16-CITIZEN-SOLUTIONS-MUNICIPAL-GUIDE.md) | AQI 0–500 health playbooks, SWM 2026 4-stream waste sorting, composting, civic-sense guides, and 4-tier municipal escalation / RTI guide |
| [17-WEB-IMPLEMENTATION-GUIDE.md](./17-WEB-IMPLEMENTATION-GUIDE.md) | Concrete Phase 1 Next.js Web PWA engineering guide (Serwist, Dexie, iOS opportunistic sync, Maps AQ tiles, Cloud Run) |
| [18-FLUTTER-MOBILE-EXPANSION.md](./18-FLUTTER-MOBILE-EXPANSION.md) | Concrete Phase 2+ Dart/Flutter native iOS & Android blueprint (Clean Architecture, Riverpod, Drift, WorkManager/BGTaskScheduler) |

---

## Security & Privacy Note

No `.env` files, API keys, service account JSONs, or private credentials are stored in this repository. All runtime secrets are managed exclusively via Google Cloud Secret Manager and local ignored environment files.
