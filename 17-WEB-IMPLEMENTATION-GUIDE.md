# CIVIC AI — Phase 1 Web Application (PWA) Implementation Guide

This document is the concrete engineering blueprint for building **Phase 0 & Phase 1 of CIVIC AI as a Web-First Progressive Web App (PWA)**—delivering mobile-browser citizen capture, live AQI & heatmaps, the Citizen Solutions & Municipal Escalation Hub, and the Municipal Operator Console from one unified Next.js deployment.

---

## 1. Confirmed Phase 1 Web Tech Stack

| Layer | Technology Choice | Rationale |
|---|---|---|
| **Framework** | **Next.js (App Router)** + React 19 + TypeScript | SSR/RSC for fast SEO & instant Guide/AQI loads; rich client interactivity for Maps/Camera/PWA |
| **Styling & Design System** | **Tailwind CSS** + `packages/design-tokens` (Material 3 `tokens.json`) | Exact visual parity with Phase 2 Flutter `ThemeData`; WCAG 2.2 AA accessible tokens |
| **PWA & Service Worker** | **Serwist** (modern Next.js Workbox successor) | App-shell precaching, offline Solutions Hub access, Chromium Background Sync |
| **Offline Local DB** | **Dexie.js** (IndexedDB wrapper) | Structured local draft queue storing compressed media blobs, GPS, and retry state |
| **Client Image Pipeline** | HTML5 `Canvas` / `browser-image-compression` + EXIF strip | Resizes phone photos from 8MB → ~120KB WebP before upload; strips camera metadata |
| **Maps & AQI Layer** | `@vis.gl/react-google-maps` + Google Air Quality `heatmapTiles` | Official React wrapper for Google Maps JS API, marker clustering, and live AQI overlay |
| **API Client & Validation** | `openapi-typescript` + `zod` + TanStack Query | Generated from `packages/shared-contracts/openapi.yaml` (shared with Phase 2 Flutter) |
| **Auth & Security** | Firebase Web SDK (Auth + App Check ReCAPTCHA Enterprise + FCM Web Push) | Seamless Phone OTP / Google login + bot protection |
| **i18n** | `next-intl` | Clean English, Hindi (Devanagari), and regional pilot language routing |
| **Hosting** | **Firebase App Hosting** or **Cloud Run** (in `asia-south1` / `asia-south2`) | Zero-ops SSR scaling with CDN edge caching for static guides & public maps |

---

## 2. Next.js Application Structure (`apps/web/`)

```text
apps/web/
  public/
    manifest.webmanifest            # PWA install manifest (standalone display, icons, shortcuts)
    icons/                          # Maskable & standard PWA icons (192, 512)
  src/
    app/
      [locale]/
        (citizen)/                  # Mobile-first Bottom-Nav Layout (Home, Map, Report, Solve, Cases)
          page.tsx                  # Home: Live AQI Hero Card + Quick Report + Nearby + Action Tip
          map/page.tsx              # Interactive Issue + Live AQI Heatmap + GVP Explorer
          report/page.tsx           # Camera-first 30s Multimodal Capture + AI Review Sheet
          solve/
            page.tsx                # Solutions Hub Landing (AQI, Waste, Civic Sense, Municipal)
            aqi/page.tsx            # Band-by-Band AQI Playbook + DIY Air Filter + GRAP Guide
            waste/page.tsx          # SWM 2026 4-Stream Interactive "Which Bin?" Sorter + Composting
            civic-climate/page.tsx  # Civic Sense, Tree Care, UHI & Cleanup Drive Toolkit
            municipal/page.tsx      # 4-Tier Escalation Guide + Verified City Directory + AI Drafter
          cases/
            page.tsx                # My Reports + Pending Offline Drafts Banner
            [id]/page.tsx           # Live Timeline + Before/After Verification + Escalation Trigger
        (operator)/                 # Desktop/Tablet Split-Layout Municipal & SPCB Console
          console/
            page.tsx                # Priority Queue + GRAP Emergency Mode + Command Map
            cases/[id]/page.tsx     # Full Case Drawer, Redacted Viewer, Merge, Verify Resolution
            analytics/page.tsx      # Ward Cleanliness, GVP Recurrence & AQI Trend Dashboards
            directory/page.tsx      # Admin CMS for Verified Municipal / SPCB / Portal Contacts
        (public)/
          wards/[wardId]/page.tsx   # Shareable Public Anonymized Ward Cleanliness & AQI Scorecard
      sw.ts                         # Serwist Service Worker (precaching + Background Sync + Web Push)
    features/
      capture/                      # Camera hook, Canvas compressor, Geolocation, Dexie draft queue
      aqi/                          # AQI Hero widget, Pollutant cards, AQ Heatmap Tile overlay
      solutions/                    # Interactive checklists, 4-stream waste search, Escalation Drafter
      operator/                     # Queue table, SLA timer, resolution verification UI
    lib/
      api-client.ts                 # Typed fetch wrapper attaching Firebase ID Token + App Check + Idempotency-Key
      firebase.ts                   # Firebase Auth, App Check, FCM Web Push initialization
      offline-db.ts                 # Dexie.js schema & opportunistic sync engine
      i18n.ts                       # Locale configuration & Noto Sans font loading
```

---

## 3. Critical PWA Implementation Patterns

### 3.1 Mobile-Web Camera Capture, Compression & EXIF Stripping
- Support both live `<video>` viewfinder via `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })` AND instant native camera fallback `<input type="file" accept="image/*" capture="environment">` (especially reliable on older Android phones and iOS Safari).
- Immediately run client-side Canvas re-encoding (`maxDimension: 1280px`, `image/webp` or `image/jpeg` at `0.82` quality):
  1. Drops typical 6–12 MB smartphone photos down to **~90–160 KB** (fast on 3G/4G & saves Gemini/Storage costs).
  2. Automatically strips raw EXIF device/camera metadata before the image ever leaves the browser (verified GPS is sent separately as structured JSON fields).
- Display the persistent safety bar during capture: *"Shoot from a safe distance. Do not confront violators. Faces & plates are auto-blurred."*

### 3.2 Offline Draft Queue (Solving the iOS Safari Background Sync Caveat)
Because **Chromium/Android supports Background Sync API** while **iOS Safari does not**, implement a **dual-mode sync engine** using `Dexie.js`:

```typescript
// IndexedDB schema (apps/web/src/lib/offline-db.ts)
interface OfflineReportDraft {
  clientDraftId: string;        // Used as Idempotency-Key on POST /v1/reports
  imageBlob: Blob;              // Pre-compressed <= 160 KB WebP
  lat: number;
  lng: number;
  landmark?: string;
  citizenNote?: string;
  manualCategoryFallback?: string;
  capturedAtIso: string;
  syncStatus: 'pending' | 'uploading' | 'failed';
  retryCount: number;
}
```

- **Online:** Uploads directly via signed URL → calls `/v1/reports/analyze` → citizen confirms → `POST /v1/reports`.
- **Offline (Android Chrome / Desktop):** Saves `OfflineReportDraft` to Dexie → registers `registration.sync.register('civic-report-sync')` in Serwist Service Worker.
- **Offline (iOS Safari / Fallback):** Saves `OfflineReportDraft` to Dexie → displays a prominent **"1 report saved offline — will sync automatically when online"** badge → attaches `window.addEventListener('online', flushDrafts)` and `document.addEventListener('visibilitychange', flushDrafts)` plus a manual **"Sync Now"** button.
- Every upload sends `Idempotency-Key: clientDraftId` so interrupted retries **never** create duplicate municipal tickets.

### 3.3 Live Google Maps Air Quality Heatmap Tile Overlay
- Mount `@vis.gl/react-google-maps` `<Map>` component with a toggleable **Air Quality Heatmap** layer using Google Maps `ImageMapType` fetching tiles from `https://airquality.googleapis.com/v1/mapTypes/UAQI_RED_GREEN/heatmapTiles/{z}/{x}/{y}` (proxied or key-restricted through `/v1/aqi/heatmap-config` with strict referrer/quota protection).
- Combine with `MarkerClusterer` for reported issues (color-coded & icon-coded by the 5 domains) + semi-transparent polygon outlines for recurring **Garbage Vulnerable Points (GVPs)**.
- Provide a **"Lite Map / Low-Bandwidth Mode"** toggle that hides heatmap tiles and renders a fast list + static mini-map on slow 2G/3G connections.

### 3.4 Offline-Available Solutions Hub & Interactive Escalation Drafter
- Precache core **AQI Protection Playbooks**, the **SWM 2026 4-Stream Sorter JSON index**, and **Emergency / Municipal Escalation checklists** inside the Serwist Service Worker cache so citizens can read *"What to do during AQI 400+"* or *"Which bin?"* even offline.
- The **AI Complaint / Escalation / RTI Drafter** calls `POST /v1/escalations/draft` (rate-limited, App-Check-protected), renders the output inside an editable textarea with the mandatory *"AI-Assisted Citizen Draft — Verify Before Sending"* banner, and offers client-side **Copy**, **Print/Save as PDF**, and verified external portal buttons (`Swachhata`, `CPCB SAMEER`, `CPGRAMS`, `RTI Online`).

---

## 4. Backend Service Implementation Blueprint (Cloud Run)

Each Cloud Run service (`services/*`) is a lightweight containerized **TypeScript (Node.js / Fastify)** or **Python (FastAPI for `ai-service` / `moderation-service`)** service:

1. **Auth & Policy Middleware (Shared across all services):**
   - Verifies Firebase Auth Bearer token + `X-Firebase-AppCheck` header.
   - Extracts `uid`, `role`, `organizationId`, `wardIds` from verified custom claims.
   - Enforces Redis/Cloud Armor rate limits & validates request bodies against OpenAPI/Zod schemas.
2. **Evidence Upload & Redaction Pipeline:**
   - Client requests `POST /v1/uploads/signed-url` → uploads directly to private `evidence-raw/` bucket (max 5MB image / 20MB 15s video).
   - `moderation-service` pulls object, runs face & license-plate detection + Gaussian pixelation blur, strips residual EXIF, writes clean derivative to `evidence-redacted/`, and returns signed preview URL.
3. **AQI Spatial Cache (`aqi-env-service`):**
   - Converts `(lat, lng)` → H3 Res-8 cell via `h3-js`.
   - Reads `/aqiSnapshots/{h3Index}`; on miss, fetches Google Air Quality API + Weather API, normalizes India NAQI + WHO multiplier + active GRAP stage from `/cityConfig/{cityId}`, caches for 20–30 min, and gracefully falls back to **OpenAQ v3** on any upstream error.

---

## 5. Firestore Security Rules Baseline (Zero Direct Client Writes)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Operational collections are mutated ONLY by Cloud Run services via Admin SDK
    match /reports/{reportId}/{document=**} {
      allow read: if false; // Served through policy-filtered, redacted REST API
      allow write: if false;
    }
    match /aqiSnapshots/{cellId} {
      allow read: if false; // Served via /v1/aqi/* with HTTP CDN cache headers
      allow write: if false;
    }
    match /actionGuides/{guideId} {
      allow read: if true;  // Public read-only verified citizen playbooks
      allow write: if false;
    }
    match /users/{userId}/actionProgress/{guideId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /auditLogs/{auditId} {
      allow read, write: if false;
    }
  }
}
```

---

## 6. Performance, Security Headers & Deployment

- **Security Headers (`next.config.ts`):** Strict `Content-Security-Policy` (whitelisting Google Maps, Firebase, Cloud Storage signed domains), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` scoping `camera=(self)` and `geolocation=(self)`.
- **Core Web Vitals Budget (Mid-Range Android 4G):**
  - First Load Citizen Home LCP **< 2.2s**
  - Initial JS bundle on Home **< 160 KB gzipped** (lazy-load Google Maps JS & Chart components only on Map/Analytics routes)
- **CI/CD Pipeline:**
  1. PR check: TypeScript lint/typecheck, OpenAPI contract diff, Style Dictionary token build, Vitest unit tests, Playwright mobile+desktop E2E, Firestore rules emulator tests.
  2. Merge to `main`: Build Docker images for `services/*` → deploy to Cloud Run (`asia-south1`) → deploy `apps/web` to Firebase App Hosting → run smoke test against staging `/v1/aqi/current` and `/v1/guides`.
