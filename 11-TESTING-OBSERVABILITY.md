# CIVIC AI — Testing, AI Evaluation & Observability

## 1. AI & Environmental Evaluation Harness

Maintain a versioned, human-labeled **Gold Evaluation Dataset** covering Indian and global urban conditions (daylight, night/low-light, monsoon rain, smog haze, mobile motion blur) across all 5 domains:
- Waste & Cleanliness (overflowing bins, GVPs, C&D rubble, plastic/e-waste, dirty toilets, choked drains)
- Civic Sense Hotspots (chronic littering, staining, footpath encroachments — including adversarial images with faces/plates to test PII redaction!)
- Air Quality & Visible Pollution (open garbage/leaf burning, dark diesel smoke, uncovered construction dust, fog vs smog false-positives!)
- Environment & Climate (tree felling, concretized tree bases, waterlogged streets, polluted ponds)
- Core Infrastructure (potholes, broken streetlights, damaged sidewalks)

### Required Eval Metrics (Run on Every Model or Prompt Change)
- **Domain & Category Top-1 Accuracy** (target >= 88% across core categories)
- **Smog / Fog vs Active Smoke False-Positive Rate** (critical so morning winter fog isn't misclassified as open burning!)
- **Severity & GRAP Urgency Agreement** vs human environmental reviewers
- **PII Redaction Recall** (target >= 99% face & license-plate detection; zero unredacted leaks to public gallery)
- **Duplicate Detection Precision / Recall**
- **Before/After Resolution Verification Accuracy** (ability to catch recycled, wrong-location, or partially cleaned photos)
- **Escalation / RTI Letter Drafter Hallucination Rate** (target **0%** fabricated municipal URLs, phone numbers, or non-existent statutes; **0%** naming of private citizens)

---

## 2. Automated Test Pyramid

### Unit Tests (CI on every PR)
- OpenAPI request/response schema validation (TypeScript + future Dart generated models)
- Ward GIS point-in-polygon routing rules & dynamic GRAP SLA calculation
- SWM 2026 4-stream waste-sorter lookup logic
- Report state-machine transition guards & RBAC authorization checks
- AQI band & WHO multiplier calculators (India NAQI 0–500 breakpoints)
- Anti-vigilantism PII/name scrubber unit tests

### Integration Tests
- Firebase Auth + App Check enforcement + Firestore Security Rules emulator suite (proving clients cannot directly mutate `reports`, `auditLogs`, or `aqiSnapshots`)
- Cloud Storage signed-URL upload + `moderation-service` redaction pipeline
- `aqi-env-service` spatial cache hit/miss, **Google Air Quality API → OpenAQ v3 automatic fallback**, and stale-cache indicator rendering
- Gemini structured output retry & manual-category degradation path
- Notification dispatch (FCM Web Push + email)

### End-to-End Tests (Playwright for Phase 1 Web PWA)
- Citizen mobile viewport: Capture photo → GPS confirm → AI analysis → submit → receive Tracking ID + tailored Action Guide
- Live AQI Hub: View NAQI + WHO multiplier → toggle AQI heatmap → open "What To Do Now" checklist → complete steps
- Solutions & Municipal Guide: Look up waste item in 4-stream sorter → open SLA-breached report → generate editable municipal escalation / RTI draft
- Operator desktop viewport: Filter GRAP emergency queue → inspect redacted evidence → assign → upload resolution photo → verify AI check → citizen closes case
- Offline PWA flow: Disconnect network → save draft to IndexedDB → reconnect → verify idempotent upload & zero duplicate creation

### Cross-Browser & Mobile Web PWA Matrix (Phase 1 Critical)
- **Android Chrome (mid-range 4GB RAM, 3G/4G throttling):** Camera capture memory stability, Background Sync, PWA install, Web Push
- **iOS Safari (iPhone SE / standard iOS, Add to Home Screen PWA):** HTML5 camera capture, Geolocation permission flow, **opportunistic foreground offline sync** when reopening app, Web Push on installed PWA (iOS 16.4+)
- **Desktop Chrome / Edge / Firefox / Safari:** Operator Console split-map performance, keyboard navigation, CSV/GeoJSON export

### Native Mobile Test Matrix (Phase 2 Dart / Flutter)
- Flutter unit, widget, and golden screenshot tests (verifying Material 3 token parity with Web)
- Integration tests on physical Android & iOS devices: CameraX/AVFoundation capture, low-light focus, encrypted Drift SQLite persistence, killed-app background sync via `WorkManager` / `BGTaskScheduler`, battery impact, and Home Screen Widget refresh.

---

## 3. Observability & Dashboards

Track via Cloud Logging, Cloud Monitoring, OpenTelemetry, and BigQuery:
- **API & Web Vitals:** Request latency (p50/p95/p99), HTTP 4xx/5xx rates, Web Core Vitals (LCP, INP, CLS on 4G)
- **AI Pipeline:** Gemini latency, schema-validation retry rate, Pro escalation ratio, manual-fallback rate, PII redaction failure rate
- **AQI & Environment Health:** Google AQ API cache hit ratio (target > 95%), upstream error rate, OpenAQ fallback activation count, AQI data freshness age
- **Civic Operations:** Queue depth by domain/ward, GRAP emergency backlog, SLA breach rate, duplicate merge ratio, notification delivery failure rate
- **Unit Economics:** Daily spend & cost per report / cost per 1,000 AQI users broken down by Gemini, Maps Environment APIs, and Cloud Storage

---

## 4. SLO Targets (Phase 1 Web MVP)

- **Core API & Web availability:** **99.5%+**
- **Report submission success rate** (including offline retry): **99%+**
- **Cached hyperlocal AQI read latency (p95):** **< 500 ms**
- **Median AI photo analysis latency:** **< 5 seconds** (with instant manual-category fallback if > 10s)
- **PII redaction leak rate to public map:** **0%** (fail-closed to human moderation queue)
- **GRAP Stage III/IV traffic resilience:** Sustain **10× baseline AQI read traffic** without exhausting Maps API quotas

---

## 5. Incident Response Severity Levels

| Severity | Definition | Response Target |
|---|---|---|
| **SEV0** | Security breach, unredacted PII/reporter-identity exposure, or unauthorized database access | Immediate (< 15 min) — halt public media exposure, revoke credentials, initiate DPDP incident protocol |
| **SEV1** | Core reporting unavailable, total API outage, or AQI Hub down during active GRAP Stage III/IV emergency | < 30 min — engage fallback cache / static status mode & hotfix |
| **SEV2** | Gemini classification degraded, Google AQ API quota exhaustion (OpenAQ fallback active), or routing queue lag | < 2 hours — switch to manual-category grace mode / fallback feed |
| **SEV3** | Isolated UI bug, single-guide typo, or non-critical export delay | Next business day |
