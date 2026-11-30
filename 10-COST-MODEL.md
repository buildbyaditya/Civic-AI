# CIVIC AI — Cost Model & Unit Economics

## 1. Planning Disclaimer

These figures are architecture planning estimates based on **2026 published Google Cloud, Firebase, Google Maps Platform, and Gemini API pricing models**. Always re-verify current regional rate cards and quotas before launch:
- Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing/
- Google Maps Platform Environment APIs pricing: https://developers.google.com/maps/billing-and-pricing/pricing
- Cloud Run pricing: https://cloud.google.com/run/pricing

---

## 2. Build Cost Advantage: Web-First PWA Now → Dart/Flutter Later

| Phase | Scope | Lean Team Estimate (3–4 mo) | Why It Saves Money |
|---|---|---|---|
| **Phase 1: Web App (PWA) MVP** | Citizen Mobile/Desktop PWA + Live AQI Hub + Solutions/Municipal Guides + Operator Console + Cloud Run/Gemini Backend | Solo/Tiny team: **$12k–$30k eq.**<br>Small pro team: **$35k–$75k**<br>Agency: **$80k–$180k** | **~30–40% leaner** than building native Android + Web simultaneously in Phase 1; one TypeScript codebase covers mobile citizens and desktop operators. |
| **Phase 2: Dart / Flutter Native iOS + Android** | Native iOS & Android apps + WorkManager/BGTaskScheduler + Home Widgets (0% backend rewrite) | Small extension: **$20k–$45k** | **~45% leaner** than separate Kotlin + Swift codebases; reuses 100% of OpenAPI contracts, Firebase Auth/Storage, and M3 design tokens. |

*(Excludes municipal procurement legal work and large-scale field marketing.)*

---

## 3. Google Maps Platform Environment APIs (2026 Per-SKU Free Tiers)

Google Maps Platform retired the legacy flat $200 credit in favor of **per-SKU monthly free usage caps**, which works strongly in CIVIC AI's favor when paired with **server-side spatial caching**:

| API SKU | Free Monthly Cap | First Paid Tier (per 1,000 req) | CIVIC AI Cost Optimization Strategy |
|---|---|---|---|
| **Air Quality API** (`currentConditions`, `forecast`, `history`, `heatmapTiles`) | **10,000 req/mo** | $5.00 (10k–100k)<br>$4.00 (100k–500k) | **H3 Res-8 spatial caching (20–30 min TTL):** 1 city of 500 active grid cells refreshed every 30 min during peak hours = ~8k–15k calls/mo serving **hundreds of thousands** of citizen reads! |
| **Weather API** | **10,000 req/mo** | $0.15 (10k–100k) | Cached alongside H3 AQI cells; near-zero cost. |
| **Pollen API** (Phase 1.5+) | **5,000 req/mo** | $10.00 (5k–100k) | Daily city/zone-level cache (pollen changes slowly) — stays 100% inside free tier for early cities. |
| **Solar API: Building Insights** (Phase 2/3) | **10,000 req/mo** | $10.00 (10k–100k) | On-demand only inside RWA Solar Guide; cached permanently per building. |
| **Maps JS / Geocoding / Places** | Per-SKU Essentials free caps | Standard GMP tiers | Cache reverse-geocoded ward/street strings by geohash; restrict Places autocomplete to explicit search clicks. |

*Alternative at scale:* Google Maps Platform Monthly Subscription Plans (e.g., Essentials ~$275/mo for 100k bundled calls) can cap Environment API spend predictably during city expansion.
*Zero-cost fallback/cross-check:* **OpenAQ v3** (open CPCB station data) and **NASA FIRMS** (satellite fire points) incur $0 API fees when synced respectfully via Cloud Scheduler.

---

## 4. Gemini AI Workload Economics (Example: 10,000 Reports / Month)

| AI Workflow | Trigger Frequency (per 10k reports) | Recommended Tier | Cost Driver Control |
|---|---|---|---|
| Multimodal Intake Classification + Extraction | 10,000 calls (100%) | **Gemini Flash** | Client compresses images to max 1280px WebP (~80–150 KB) before inference |
| Ambiguous / Complex Multi-Issue Escalation | ~1,200 calls (12%) | **Gemini Pro** | Only triggered if Flash confidence < 0.75 or critical hazard |
| Resolution Before/After Verification | ~7,000 calls (70% resolved) | **Gemini Flash / Pro** | Flash first; escalate to Pro only on low confidence or disputed closure |
| AI Citizen Escalation / RTI Letter Draft | ~1,500 calls (15%) | **Gemini Flash** | Strict rate limit (max 3 drafts/report) + template context caching |
| Multilingual UI & Guide Translation | Batch / On-Publish | **Gemini Flash** | Pre-translate `actionGuides` once on publish and cache in Firestore — **never re-translate per page view** |

By keeping ~85%+ of volume on Flash-class models and caching guides/AQI spatially, **AI + Environment API spend stays very low relative to engineering and operations.**

---

## 5. Monthly Cloud & API Budget Tiers

| Stage | Monthly Volume | Estimated Cloud + AI + Maps Spend | Key Drivers |
|---|---|---|---|
| **Phase 0 Prototype** | < 1,000 reports, 1 test zone | **$0 – $150 / mo** | Mostly inside Cloud Run, Firebase, Maps per-SKU free tiers |
| **Phase 1–2 City Pilot** | 5,000 – 15,000 reports, 50k AQI lookups | **$200 – $1,200 / mo** | Spatial AQI cache keeps Air Quality API near free tier; Gemini Flash + Storage/Maps JS modest |
| **Multi-City Growth** | 100,000 reports/mo, 1M AQI lookups | **$1,500 – $8,000 / mo** | Heatmap tile views, high-res evidence storage/egress, Pro verifications, BigQuery queries |
| **National Scale** | 1M+ reports/mo | **Enterprise negotiated** | Dedicated Vertex AI provisioned throughput, Maps Enterprise volume tiers, CDN tile caching |

---

## 6. Mandatory Cost Controls (Built In From Sprint 0)

1. **Spatial AQI Caching First:** Never proxy raw citizen AQI views directly to Google Air Quality API—always hit Firestore/Redis H3 cache (`20–30 min TTL`).
2. **Client-Side Media Compression:** Resize photos to <= 1280px WebP in the browser (Canvas/Wasm) before upload—cuts Storage, bandwidth, and Gemini multimodal input costs simultaneously.
3. **Flash-First AI Routing:** Route routine classification, guide matching, and draft generation to Gemini Flash; reserve Pro strictly for ambiguous/disputed cases.
4. **Pre-Translated Static/Cached Guides:** Solutions Hub guides are translated once on editorial publish and served from CDN/Firestore.
5. **Storage Lifecycle Policies:** Auto-delete raw unredacted uploads after 30–90 days (unless legally held); serve public thumbnails via CDN.
6. **Hard Per-User Quotas:** Cap `/reports/analyze` and `/escalations/draft` per user/day behind App Check + Cloud Armor.
7. **Cloud Billing Budgets & Kill Switches:** Automated alerts at 50%, 80%, and 100% monthly spend; automatic graceful fallback from Google AQ API to OpenAQ v3 if emergency quota threshold is hit.

---

## 7. Unit-Economics Telemetry Rule

Every Gemini and Google Maps Environment API call **must** emit a structured log entry to BigQuery containing:
- `service`, `featureName`, `provider` (`gemini` / `google_aqi` / `google_weather` / `openaq`)
- `model` (if AI), `inputTokens`, `outputTokens`, `cacheHit` (boolean)
- `latencyMs`, `estimatedCostUsd`
- `cityId`, `reportId` (if applicable)

This yields exact **cost per verified resolved issue** and **cost per 1,000 active AQI citizens**.
