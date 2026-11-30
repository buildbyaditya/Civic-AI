# CIVIC AI — Phase 2+ Dart / Flutter Native iOS & Android Expansion Blueprint

This document defines the exact architecture, shared-contract strategy, and engineering roadmap for expanding CIVIC AI in **Phase 2+** into a **single-codebase Dart / Flutter native iOS and Android application** (`apps/mobile-flutter/`)—with **zero backend rewrites** and 100% visual and behavioral parity with the Phase 1 Web PWA.

---

## 1. Strategic Trigger: When to Launch Phase 2 Flutter Native

Keep **Phase 0 & Phase 1 strictly Web PWA** until the core civic reporting, AQI Hub, and Solutions workflows are validated in real life. Trigger Phase 2 Flutter build once **any two** of these pilot milestones hit:
1. Pilot city citizens report > 1,000 verified issues/month and demand **reliable killed-app offline background uploads on iOS & Android** (especially in weak-signal peri-urban zones, basements, or field sanitation routes).
2. Active AQI citizens request **Home Screen AQI Widgets**, persistent **GRAP Stage III/IV Push Alerts**, and faster one-tap camera launch.
3. Municipal field inspectors / verified community stewards adopt CIVIC AI daily for before/after verification photos and need **native CameraX / AVFoundation low-light capture** and high-accuracy background GPS.

---

## 2. Capability Upgrade: Phase 1 Web PWA vs. Phase 2 Dart / Flutter Native

| Capability | Phase 1 Web PWA (`apps/web`) | Phase 2 Dart / Flutter (`apps/mobile-flutter`) |
|---|---|---|
| **Distribution** | Instant URL / QR code (zero download friction — remains active forever!) | Apple App Store & Google Play native binaries |
| **Rendering & Speed** | Browser DOM / React | Compiled native ARM machine code via **Impeller** (60/120fps maps & sheets) |
| **Camera Pipeline** | HTML5 `MediaDevices` / file input | Direct native **CameraX (Android)** & **AVFoundation (iOS)** via `camera` package; instant autofocus, low-light HDR, custom framing guides |
| **Offline Local Storage** | IndexedDB (`Dexie.js`, subject to browser eviction) | Encrypted native SQLite (**Drift** + `sqlcipher` / OS keychain), multi-GB capacity, zero eviction |
| **Offline Background Sync** | Chromium Background Sync + iOS Safari foreground-only opportunistic sync | **True Native Background Execution:** Android `WorkManager` + iOS `BGTaskScheduler` upload queued reports even if app is closed |
| **Push & Alerts** | FCM Web Push (requires installed PWA on iOS 16.4+) | Native **FCM + APNs** rich actionable notifications (critical GRAP/AQI spike alerts, SLA resolution prompts) |
| **Home Screen Surfaces** | Browser shortcut icon only | Native **Android App Widgets**, **iOS WidgetKit** (live hyperlocal AQI + 1-tap Report), and **iOS Live Activities** during active GRAP alerts |
| **On-Device Privacy Preview** | Server-side blur preview after upload | Optional fast **on-device Google ML Kit** face/text detection preview before bytes even leave the phone (still verified server-side!) |

*Important:* The **Web PWA is never retired**—it continues serving zero-download QR reporters, desktop citizens, NGOs, public ward scorecards, and the full Municipal Operator Console.

---

## 3. Zero-Backend-Rewrite Parity Architecture

Because Sprint 0 established strict shared packages, Flutter plugs directly into the live Phase 1 backend:

1. **Shared API Contract (`packages/shared-contracts/openapi.yaml`):**
   - Run `openapi-generator` (`dart-dio`) to generate strongly typed Dart DTOs (`Report`, `AqiSnapshot`, `ActionGuide`, `EscalationDraft`) and `Dio` REST clients with automatic Firebase ID Token, App Check token, and `Idempotency-Key` interceptors.
2. **Shared Material 3 Design Tokens (`packages/design-tokens/tokens.json`):**
   - Style Dictionary outputs `lib/core/theme/civic_tokens.g.dart` containing identical spacing, radius, typography, and **color-blind-safe NAQI color palettes** (`aqi-good` through `aqi-severe`) as Tailwind CSS on the Web.
3. **Shared Firebase Backend (FlutterFire):**
   - Same Firebase project (`firebase_core`, `firebase_auth`, `firebase_app_check` with Play Integrity + Apple App Attest, `firebase_messaging`, `firebase_crashlytics`, `firebase_analytics`).
4. **Universal Link / App Link URL Parity:**
   - Every Web PWA URL (`/cases/{id}`, `/solve/aqi`, `/solve/waste`, `/wards/{wardId}`, `/report`) opens directly inside the Flutter app via iOS Universal Links and Android App Links when installed, and seamlessly falls back to the Web PWA if not installed!

---

## 4. Flutter Clean Architecture Blueprint (`apps/mobile-flutter/`)

```text
apps/mobile-flutter/
  pubspec.yaml
  lib/
    main.dart                       # Bootstrap: FlutterFire, App Check, Drift DB, WorkManager, ProviderScope
    app.dart                        # MaterialApp.router + Shared M3 ThemeData + Localization delegates
    core/
      config/                       # Env flavors (dev / staging / prod)
      network/                      # Dio client + Firebase Auth & App Check interceptors + generated OpenAPI SDK
      storage/                      # Drift encrypted SQLite database (offline_drafts, cached_guides, cached_aqi)
      sync/                         # BackgroundSyncCoordinator (WorkManager Android / BGTaskScheduler iOS)
      theme/                        # Generated civic_tokens.g.dart (Material 3 + AQI ThemeExtension)
      l10n/                         # ARB localization files (en, hi, regional — synced with Web i18n keys)
      router/                       # GoRouter declarative routes matching Web PWA paths
    features/
      auth/                         # Phone OTP, Google Sign-In, Guest preview, DPDP consent
      aqi_hub/                      # Hyperlocal AQI Hero, 7-pollutant breakdown, 24h chart, GRAP banners
      map/                          # google_maps_flutter + Google Air Quality TileProvider + cluster markers
      report_capture/               # Native camera isolate, GPS lock, safe-distance banner, AI review sheet
      solutions_hub/                # Offline-cached AQI/Waste/Civic/Climate playbooks + 4-Stream Sorter
      municipal_escalation/         # 4-Tier Escalation Wizard + AI Complaint/RTI Drafter + native Share/PDF
      cases/                        # My Reports, offline pending queue UI, live timeline, resolution confirmation
    widgets_native/                 # home_widget bridge for Android App Widgets & iOS WidgetKit AQI Glance
  android/                          # Play Integrity, WorkManager config, App Widget XML, CameraX permissions
  ios/                              # App Attest, BGTaskScheduler identifiers, WidgetKit Swift extension, Info.plist
  test/                             # Unit, Riverpod provider, Widget, and Golden parity tests
  integration_test/                 # On-device E2E camera, offline sync & map tests
```

### Recommended Dart / Flutter Packages
- **State Management:** `flutter_riverpod` + `riverpod_annotation`
- **Routing:** `go_router`
- **Networking & Serialization:** `dio`, `freezed`, `json_serializable`
- **Local Encrypted DB:** `drift`, `sqlite3_flutter_libs`, `flutter_secure_storage`
- **Background Tasks:** `workmanager` (Android `WorkManager` + iOS `BGTaskScheduler`)
- **Camera & Media:** `camera`, `flutter_image_compress` (runs off UI thread in Dart Isolate), `image_picker`
- **Location & Maps:** `geolocator`, `google_maps_flutter` (custom `TileProvider` for Google Air Quality `heatmapTiles`)
- **Firebase:** `firebase_core`, `firebase_auth`, `firebase_app_check`, `firebase_messaging`, `firebase_crashlytics`
- **Native Home Widgets & Sharing:** `home_widget`, `share_plus`, `printing` (PDF export for AI municipal/RTI letters)
- **Accessibility:** Semantic widgets + `flutter_a11y` audit checks matching WCAG 2.2 AA

---

## 5. Deep-Dive Native Engineering Patterns

### 5.1 Isolate-Based Camera & Privacy Pipeline
1. Citizen taps **Report (+)** → native camera opens instantaneously (< 400ms).
2. Capture writes `XFile` → handed immediately to a background **Dart `Isolate`** using `flutter_image_compress` (<= 1280px WebP/JPEG, EXIF stripped) so the UI thread stays locked at 60/120fps.
3. Optional on-device ML Kit preview highlights detected faces/plates locally while `moderation-service` remains the authoritative server-side redaction gate.

### 5.2 True Offline-First Sync State Machine (Drift + WorkManager / BGTaskScheduler)
1. When offline (or on poor 2G/3G), report media + GPS + note are committed atomically to the Drift table `offline_drafts` (`status = queued`, `idempotencyKey = uuid_v7`).
2. `BackgroundSyncCoordinator` schedules a network-constrained native task (`NetworkType.connected`).
3. Even if the citizen locks their phone or swipes the app away:
   - Android `WorkManager` / iOS `BGTaskScheduler` wakes up when connectivity stabilizes.
   - Uploads compressed image via `/v1/uploads/signed-url` → submits `POST /v1/reports` with `Idempotency-Key` → deletes local draft media → fires local notification: *"Your CIVIC AI report #4821 was uploaded and routed to Ward 14!"*

### 5.3 Offline-First Solutions Hub & Home Screen AQI Widgets
- Sync curated `actionGuides` (AQI protection playbooks, SWM 2026 4-stream sorter, municipal contacts) into Drift SQLite on launch and weekly background refresh so citizens can check *"AQI 400+ emergency steps"* or *"Which bin?"* with **zero internet**.
- Use `home_widget` to push cached hyperlocal NAQI, dominant pollutant, and active GRAP badge to native **Android App Widgets** and **iOS WidgetKit** extensions (updated every 30–60 min via cached `/v1/aqi/current`), with a direct deep link button to **Report Pollution / View Steps**.

---

## 6. App Store & Google Play Compliance Checklist

- **Permission Just-in-Time Explanations:** Never request Camera, Location, or Notifications on cold launch; show clear civic-utility rationale sheets right before each action (e.g., *"Location pins the garbage/smoke spot to the right municipal ward"*).
- **Privacy Nutrition Labels & Google Play Data Safety:** Accurately disclose approximate/precise location (for issue pinning & local AQI), user-submitted photos (with automatic PII redaction & retention caps), and account deletion flow inside Settings (mandatory for both Apple App Store and India DPDP Act 2023).
- **App Attestation:** Enforce **Google Play Integrity** (Android) and **Apple App Attest** (iOS) via Firebase App Check before production release.
- **Anti-Vigilantism Content Moderation Compliance:** Both Apple and Google require explicit reporting/flagging mechanisms and moderation policies for user-generated content—satisfied by CIVIC AI's mandatory server-side PII redaction, zero public comment feeds, and moderation queue.
- **Phased Rollout:** Internal TestFlight / Play Internal Testing → Pilot Ward Beta (500 citizens & stewards) → 10% → 50% → 100% public launch alongside the existing Web PWA.
