# CIVIC AI — Security, Privacy, Anti-Vigilantism & Safety

## 1. Expanded Threat Model

Expanding CIVIC AI into **civic sense, waste dumping, open burning, industrial pollution, and municipal escalation** introduces real-world physical, legal, and privacy risks alongside classic cyber threats:

### Technical & Abuse Threats
- Fake/AI-generated or recycled photos submitted to inflate ward stats or harass businesses
- Spam, bot flooding, and Gemini/Maps API billing-drain attacks
- Prompt injection embedded inside images (e.g., text signs) or descriptions trying to manipulate AI routing or letter drafting
- Account takeover, operator credential compromise, and authority impersonation
- Cross-tenant data leakage across cities/ULBs

### Civic-Sense, Environmental & Human Safety Threats
- **Vigilantism & Doxxing:** Users attempting to photograph and publicly shame private citizens spitting, littering, or urinating, or targeting specific neighbors/vendors out of personal disputes.
- **Physical Retaliation Against Reporters:** Citizens confronting illegal dumpers, open-waste burners, construction contractors, or factory staff and putting themselves in physical danger, or having their identity leaked to violators.
- **Location Privacy Leaks:** Exposing a citizen's home address or regular walking route through exact GPS pins or EXIF camera metadata.
- **AQI Misinformation / Panic:** Maliciously misrepresenting unverified visual smoke reports as official AQI readings.
- **AI Legal Hallucination:** Complaint/RTI drafts inventing non-existent legal sections, wrong municipal contact emails, or defamatory accusations against named individuals.

---

## 2. Anti-Vigilantism & Hotspot-Centric Policy (Non-Negotiable)

Civic sense cannot be built through online mob shaming. Every civic-sense feature follows four hard rules:
1. **Report places and systemic gaps, never private individuals:** Categories frame *chronic littering hotspots, missing dustbins, dirty/missing public toilets, staining zones, and encroachment locations*—not "catch this person."
2. **Mandatory automated PII redaction BEFORE public display:** Every uploaded image passes through automated face, vehicle license plate, and identifiable shop/house-number blurring before entering `evidence-redacted/`. If redaction confidence is uncertain, the image is **held from public map display** and routed to human review.
3. **Zero naming of private individuals in public text:** The Moderation Agent strips personal names, phone numbers, and defamatory allegations from public descriptions and AI-drafted letters.
4. **No public comment wars or user-to-user feeds:** Citizens can tap **"Confirm Still Present"** on an issue, not post free-text public comments or social arguments.

---

## 3. Citizen Physical Safety Protocol

- **Safe-Distance Capture Banner:** Shown automatically when capturing open burning, industrial smoke, C&D sites, or civic-sense violations: *"Capture from a safe public distance. Never confront violators or trespass on private/industrial property."*
- **Emergency Redirect Gate:** If the Intake/Moderation Agent detects active structural fire, chemical leak, medical emergency, or violence, the UI immediately surfaces official emergency contacts (**India 112 / Fire 101 / Ambulance 108 / Police 100**) and clarifies that CIVIC AI is **not** an emergency dispatch service.
- **Reporter Anonymity Separation:** Reporter `userId`, phone number, and email are stored in an isolated profile record, never embedded in public map payloads, exported CSVs, or forwarded to non-authorized third parties.

---

## 4. Privacy-by-Design & Data Minimization

- **Strict Data Separation:**
  - *Citizen Identity* (`/users`) — private, encrypted, minimal fields
  - *Public Civic/Environmental State* (`/map/issues`) — redacted media only, optional 50–100m coordinate fuzzing when a report sits inside a residential lane
  - *Restricted Original Evidence* (`evidence-raw/`) — accessible only via audited, time-limited signed URLs for verified municipal investigators where legally necessary, with automatic lifecycle deletion (e.g., 30–90 days post-closure unless under legal hold)
- **EXIF Stripping:** Client-side (Web PWA Canvas/Wasm) and server-side re-encoding strips device model, serial numbers, and raw EXIF tags from all media files.
- **Zero-PII Offline Storage:** Web PWA IndexedDB drafts store only compressed image blobs and draft form fields (auto-purged immediately after confirmed upload; user can clear drafts anytime). Phase 2 Flutter uses OS-keychain-encrypted Drift SQLite.

---

## 5. AI Safety & Legal-Draft Guardrails

- **Untrusted Data Isolation:** All photos, OCR text inside photos, voice transcripts, and user notes are treated strictly as untrusted data wrapped in delimited prompt blocks—never executable instructions.
- **Deterministic Policy Engine:** Gemini cannot choose arbitrary routing endpoints, trigger mass alerts, or alter severity thresholds outside configured bounds.
- **Escalation & RTI Drafter Safeguards:**
  - Only cites curated, human-verified laws/rules (SWM Rules 2026, Air Act 1981, Water Act 1974, RTI Act 2005, GRAP orders) and verified portal URLs from `/municipalDirectories`.
  - Refuses to name private individuals as accused perpetrators; frames grievances factually around *observed public conditions, GPS coordinates, timestamps, and municipal duty*.
  - Displays a mandatory non-dismissible badge: **"AI-Assisted Citizen Draft — Review and verify all facts before submitting. Not formal legal advice."**
- **Data Provenance Labeling:** Official sensor AQI readings (`Google Air Quality API` / `CPCB / OpenAQ`) are visually separated from crowdsourced citizen visual reports so users never confuse official ambient measurements with individual reports.

---

## 6. Human-in-the-Loop Review Gates

Mandatory operator/moderator review before external dispatch or public visibility when any of the following trigger:
- Critical health/environmental hazard (toxic chemical spill, severe industrial discharge)
- Any report flagging identifiable people or sensitive allegations
- Low AI classification confidence (< 0.70) or conflicting signals
- Repeat reporter flagged by anomaly/abuse heuristics
- Requests for Tier 3/4 public spotlight or media export

---

## 7. Abuse Prevention & Security Baseline

- **Abuse Controls:** Per-user & per-IP rate limits (stricter for `/analyze` and `/escalations/draft`), Firebase App Check (ReCAPTCHA Enterprise on Web; Play Integrity & App Attest on Phase 2 Flutter), perceptual image hashing (pHash) to block duplicate/recycled photo spam, timestamp/GPS sanity checks, and suspicious-activity review queues.
- **Cloud & Application Security Baseline:**
  - Least-privilege Cloud IAM per microservice; zero long-lived static API keys in client code (only domain-restricted Google Maps JS key on Web)
  - Secret Manager for Gemini, Maps server, OpenAQ, and FIRMS credentials
  - Cloud Armor WAF rules, strict CSP/HSTS/CORS headers on Next.js Web App
  - Automated dependency scanning, SAST, DAST, container vulnerability scanning in CI/CD
  - Encrypted backups, immutable audit trails, and SEV0–SEV3 incident response playbook

---

## 8. Regulatory & Compliance Readiness

Before pilot and production launch, complete jurisdiction-specific legal review covering:
- **India Digital Personal Data Protection (DPDP) Act, 2023:** Explicit, plain-language multilingual consent notices, purpose limitation, citizen right to data erasure/withdrawal, breach notification readiness, and data fiduciary obligations.
- **Public Records & Evidence Chain-of-Custody:** Requirements for municipal/SPCB acceptance of geotagged photographic evidence and RTI/NGT compliance.
- **Retention & Child Safety:** Automatic media retention caps, zero collection of minors' biometric data, and strict moderation of any imagery near schools.
- **Accessibility & Cross-Border Data Residency:** Selecting India GCP regions (`asia-south1` Mumbai / `asia-south2` Delhi) for Firestore, Cloud Storage, Cloud Run, and BigQuery to minimize latency and align with Indian data residency expectations.
