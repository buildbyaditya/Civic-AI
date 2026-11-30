# CIVIC AI — UX / UI Specification

## 1. Design Direction

**Trustworthy civic & environmental utility — calm, empowering, and action-oriented.**
Not social media, not alarmist doom-scrolling, and never vigilante shaming.

Visual language:
- Clean, calm, high-contrast surfaces with generous breathing room
- Map- and evidence-centric layouts
- Clear environmental status hierarchy (color + icon + text label — never color alone)
- Action-forward cards: every problem or high AQI reading immediately answers **"What can I do right now?"**
- Minimal decorative motion (respects `prefers-reduced-motion`)

---

## 2. Responsive Navigation Architecture (Web-First PWA → Flutter Parity)

### Mobile Web PWA & Future Flutter Mobile (`< 768px`)
Bottom navigation bar (5 slots, centered primary action):
1. **Home** — Hyperlocal AQI hero card, quick environmental alerts, nearby issues, action shortcuts
2. **Map** — Live AQI heatmap + clustered civic/waste/burning/environment issues
3. **Report (+)** — Elevated primary FAB/tab for 30-second multimodal capture
4. **Solve** — Citizen Solutions Hub (AQI protection, 4-stream waste, civic sense, climate action, Municipal Reporting & Escalation Guide)
5. **My Cases** — Submitted reports, SLA timelines, escalation drafter, profile/language settings

### Desktop & Tablet Citizen Web (`>= 768px`)
- Clean top navigation bar mirroring the 5 primary areas + prominent **Report Issue** button + persistent compact **Local AQI pill** in the header.
- Two-column layouts for Maps + Case Drawer and Guides + Interactive Checklists.

### Municipal / Operator Web Console (`>= 1024px`)
- **Left collapsible sidebar:** Domain queues (All, GRAP/Air Emergency, Waste & GVPs, Civic Sense, Climate/Env, Infrastructure), Analytics, Municipal Directory, Admin.
- **Center workspace:** Split or toggleable Priority Queue table & Live Command Map (with AQI heatmap & GVP layer controls).
- **Right slide-over case drawer:** Evidence viewer, AI summary, environmental context, SLA timer, assignment, before/after verification, audit history.
- Tablet collapses sidebar to rail; mobile operator field view switches to single-column prioritized cards + quick resolution-photo upload.

---

## 3. Core Screen Specifications

### 3.1 Home & AQI Pulse Screen
1. **Hyperlocal AQI Banner Card:**
   - Large readable NAQI number + semantic category pill (e.g., `342 · Very Poor`) + WHO comparison subtitle (`11.6× WHO 24h PM2.5 guideline`).
   - If AQI >= 201 or GRAP active: crisp amber/red strip summarizing active restrictions + **"What To Do Now →"** CTA.
2. **Primary Action Strip:** Full-width **Report a Problem** CTA + 1-tap quick chips (*Garbage / Dump*, *Open Burning*, *Road / C&D Dust*, *Dirty Toilet / Hygiene*, *Road / Drain*, *Tree / Water*).
3. **Contextual Action Card:** Dynamic recommendation from the Solutions Hub (e.g., today's air protection checklist or SWM 4-stream sorting quick lookup).
4. **Nearby Open Reports & Active Cases:** Compact cards with distance, status badge, and **"Confirm Still Present"** button.

### 3.2 Report Capture Screen (Zero-Form First Impression)
- **Step 1 — Capture:** Immediate camera viewfinder (or instant mobile camera trigger + gallery/video/voice buttons). Subtle safety pill: *"Shoot from a safe distance. Faces & plates are blurred automatically."*
- **Step 2 — AI Review & Confirm (Single scrollable sheet):**
  - Captured photo preview with **Privacy Blur Preview** toggle/badge (`1 face auto-blurred`).
  - Editable **Location Chip** (street/ward + mini map preview + optional landmark).
  - **Auto-attached AQI/Weather badge** (for air/environment/waste issues).
  - **AI-Detected Domain & Category** (clearly badged `AI Suggested · 94%`, 1-tap override picker).
  - Editable concise description + severity chip.
  - **Possible Duplicate Alert** (if a nearby open case exists: *"Join existing case #4821 instead?"*).
  - **Privacy indicator** (*Your name is hidden publicly*) + single high-contrast **Submit Report** button.
- **Step 3 — Post-Submit Empowerment Card:**
  - Confirmation + Tracking ID + routed authority name (plain language).
  - Immediate tailored **"How You Can Help / Protect Yourself Now"** action steps (e.g., mask/ventilation steps for smoke, or 1-tap forward guide to Swachhata/SAMEER if city isn't auto-integrated).

### 3.3 Solutions & Municipal Guide Hub (`Solve` Tab)
Designed for **scannability and real-world action**, never walls of text:
- **Search & Quick Filter:** *"What bin does X go in?"*, *"AQI > 300 what to do"*, *"Municipality didn't clean garbage"*.
- **4 Core Pillars (Card Grid):**
  1. **Air Quality & AQI Playbooks** (auto-highlighted to user's live AQI band!)
  2. **Waste Segregation & Zero-Waste** (interactive 4-stream visual sorter + composting steps)
  3. **Civic Sense & Climate Action** (daily checklists, RWA cleanup toolkit, tree/water care)
  4. **Report & Escalate to Municipalities** (interactive 4-tier escalation stepper + **AI Complaint / RTI Letter Drafter**)
- **Interactive Checklists:** Citizens can check off practical steps (saved locally or to profile) with estimated impact explanations.
- **AI Letter Drafter UI:** Select an existing report (or enter details) → pick channel (*Ward Office / ULB*, *SPCB / CPCB Air Complaint*, *CPGRAMS Appeal*, *RTI Application*) → pick language → preview editable draft with explicit disclaimer (*"Draft for your review — verify before sending"*) → Copy / Download PDF / Open Official Portal.

### 3.4 Report Detail & Escalation Timeline
```text
Submitted (Photo + GPS + AQI 338 Snapshot)
   ↓
AI Reviewed (Open Waste Burning · Critical · PII Redacted)
   ↓
Routed to Authority (Ward 14 Sanitation + SPCB Air Cell)
   ↓
Acknowledged (SLA: 4 hours)
   ↓
In Progress (Field crew dispatched)
   ↓
Resolved (Before/After AI Verification: Confirmed)
   ↓
Citizen Verified & Closed
```
*If SLA breaches at any stage:* A calm, actionable **"SLA Exceeded — View Escalation Steps & Draft Follow-Up"** banner appears directly in the timeline.

---

## 4. AQI & Environmental Color System (Accessible & Color-Blind Safe)

Always pair background tint + high-contrast text + numeric range + distinct icon/pattern:

| India NAQI Band | Range | Semantic Token | Pair With |
|---|---|---|---|
| Good | 0–50 | `aqi-good` (Deep Forest Green `#15803D`) | Check-leaf icon + "Good" |
| Satisfactory | 51–100 | `aqi-satisfactory` (Olive/Sage `#4D7C0F`) | Wind-ok icon + "Satisfactory" |
| Moderate | 101–200 | `aqi-moderate` (Warm Amber `#B45309`) | Info-cloud icon + "Moderate" |
| Poor | 201–300 | `aqi-poor` (Burnt Orange `#C2410C`) | Mask-alert icon + "Poor · GRAP I" |
| Very Poor | 301–400 | `aqi-very-poor` (Crimson `#B91C1C`) | Shield-warn icon + "Very Poor · GRAP II" |
| Severe | 401–500+ | `aqi-severe` (Deep Maroon `#7F1D1D`) | Emergency-octagon + "Severe · GRAP III/IV" |

---

## 5. Accessibility (WCAG 2.2 AA Target)

- Minimum interactive touch/click target: **48×48 CSS px / 48dp**
- Contrast ratio >= **4.5:1** for body text, >= **3:1** for large text and UI controls
- Full keyboard navigation, focus rings, semantic landmarks, and ARIA live regions for AI analysis & AQI alerts
- Voice-assisted description input (Web Speech API where supported + voice note fallback)
- Multilingual RTL/Indic script typography support (Noto Sans + Noto Sans Devanagari / regional scripts)
- **Low-bandwidth mode:** toggleable lite map & compressed WebP thumbnails for 2G/3G networks

---

## 6. Shared Design Token Bridge (Web Tailwind ↔ Future Flutter Material 3)

Single source of truth in `packages/design-tokens/tokens.json` compiled via Style Dictionary into:
- **Phase 1 Web:** CSS custom properties + Tailwind CSS theme extension (`apps/web`)
- **Phase 2 Flutter:** Dart `ThemeData` / `ColorScheme` / `ThemeExtension` constants (`apps/mobile-flutter`)

Core token scales:
- **Spacing:** `4 / 8 / 12 / 16 / 24 / 32 / 48`
- **Border Radius:** `8 / 12 / 16 / 24`
- **Typography:** Material 3 type scale (`display`, `headline`, `title`, `body`, `label`)
- **Elevation:** Flat bordered cards on light/dark surfaces + subtle elevation only for bottom sheets & map drawers

---

## 7. Golden UX Principle

Citizens should **never** need to memorize:
- government department acronyms (ULB vs SPCB vs PWD vs Jal Board)
- internal municipal ward numbers or complaint codes
- environmental chemistry jargon or legal section numbers

CIVIC AI translates plain human observation (a photo, a voice note, or *"air feels smoky today"*) into **structured civic routing, clear health/action steps, and legally grounded municipal accountability**.
