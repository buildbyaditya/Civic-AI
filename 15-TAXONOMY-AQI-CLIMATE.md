# CIVIC AI — Master Issue Taxonomy, AQI Pipeline & Climate Framework

## 1. Five-Domain Standardized Issue Taxonomy (32 Categories)

Every citizen report maps to a strict `domain → category` taxonomy used by Gemini, routing rules, SLA timers, operator queues, and BigQuery scorecards.

### Domain 1: `waste_cleanliness` — Waste Management, Dirtiness & Sanitation
| Category Code | Citizen-Friendly Label | Default Severity | Target SLA | Primary Authority | External Escalation Channel |
|---|---|---|---|---|---|
| `overflowing_bin` | Overflowing Public Dustbin | Medium | 12–24h | ULB Ward Sanitation | Swachhata-MoHUA / City 311 |
| `uncollected_garbage_gvp` | Garbage Dump / Recurring GVP | High | 12–24h | ULB Solid Waste Mgmt | Swachhata-MoHUA / City 311 |
| `illegal_dumping_cd_waste` | Illegal C&D / Rubble Dumping | High | 24–48h | ULB C&D Enforcement Cell | City 311 / SPCB |
| `unsegregated_collection` | Garbage Tipper Mixing Segregated Waste | Medium | 48h | ULB SWM Supervisor | Swachhata / SWM 2026 Portal |
| `hazardous_ewaste_biomedical` | Biomedical / Chemical / E-Waste Dumping | **Critical** | 4–12h | ULB Health + SPCB | SPCB / CPCB Portal |
| `dead_animal_carcass` | Dead Animal Carcass | High | 6–12h | ULB Veterinary / Sanitation | Swachhata-MoHUA / City 311 |
| `dirty_public_toilet` | Dirty / Non-Functional Public Toilet | High | 12–24h | ULB SBM / Toilet Operator | Swachhata-MoHUA (CT/PT) |
| `unswept_filthy_street` | Unswept Street / Drain Silt Left Behind | Medium | 24h | ULB Ward Sanitary Inspector | Swachhata-MoHUA / City 311 |
| `choked_overflowing_drain` | Choked / Overflowing Sewage or Storm Drain | High | 12–24h | ULB Drainage / Water Board | City 311 / Jal Board |
| `polluted_waterbody` | Garbage / Sewage in Lake, Pond or Nullah | **Critical** | 48–72h | ULB + SPCB + Lake Auth | SPCB / State Wetlands / NGT |

### Domain 2: `civic_sense_hygiene` — Civic Sense & Public Hygiene (Hotspot-Centric)
*Policy rule: Reports target locations, recurring hotspots, and missing infrastructure—never private individuals.*

| Category Code | Citizen-Friendly Label | Default Severity | Target SLA | Primary Authority | Root-Cause Infrastructure Fix |
|---|---|---|---|---|---|
| `chronic_littering_hotspot` | Chronic Public Littering Zone / Missing Bins | Medium | 48–72h | ULB Sanitation & Planning | Clean + install dual bins + signage |
| `spitting_staining_zone` | Public Spitting / Paan-Stain Hotspot | Low–Med | 72h | ULB Market Sanitation | High-pressure wash + behavioral signage |
| `open_urination_defecation_spot` | Open Urination / Defecation Hotspot | High | 24–72h | ULB SBM-U Toilet Cell | Sanitize + flag public toilet gap |
| `footpath_public_encroachment` | Footpath / Public Space Encroachment | Medium | 72h | ULB Enforcement + Traffic | Clear pedestrian access |
| `public_defacement_posters` | Illegal Posters / Defacement of Public Walls | Low | 7d | ULB Enforcement | Remove + restore public signage |
| `public_water_wastage` | Open / Broken Public Tap Wastage | Medium | 24h | Water Board / ULB | Repair valve / stop runoff |
| `noise_pollution_hotspot` | Chronic Loudspeakers / Unmuffled DG Noise | Medium | 12–24h | Police + SPCB Noise Cell | Acoustic/time compliance check |

### Domain 3: `air_quality_emissions` — Air Quality (AQI) & Visible Pollution
*Dynamic GRAP Boost: During GRAP Stages I–IV (AQI >= 201), all categories in this domain automatically elevate by +1 severity tier and tighten SLAs.*

| Category Code | Citizen-Friendly Label | Default Severity | SLA (Normal / GRAP) | Primary Authority | External Escalation Channel |
|---|---|---|---|---|---|
| `open_waste_burning` | Open Garbage / Plastic Burning | **Critical** | 6h / **2–4h** | ULB Fire/Sanitation + SPCB | CPCB SAMEER + ULB 311 |
| `dry_leaf_biomass_burning` | Dry Leaf / Garden / Coal Burning | High | 12h / **4h** | ULB Parks/Sanitation | CPCB SAMEER + Ward Office |
| `uncovered_construction_dust` | Uncovered C&D Site / No Green Net or Watering | High | 24h / **6h** | ULB C&D Cell + SPCB | CPCB SAMEER / GRAP Control |
| `unpaved_road_dust` | Severe Road Dust / Missing Water Sprinkling | Medium | 48h / **12h** | PWD / ULB Roads | City 311 / NCAP Ward Desk |
| `industrial_black_smoke` | Factory / Brick-Kiln / Chimney Black Smoke | **Critical** | 12h / **4h** | SPCB Air Division | SPCB / CPCB SAMEER |
| `polluting_dg_set_vehicle` | Heavy-Smoke DG Set or Commercial Vehicle Hub | High | 24h / **6h** | SPCB + Transport/Traffic | CPCB SAMEER / RTO / Parivahan |
| `stubble_crop_fire_smoke` | Peri-Urban Crop / Stubble Fire Plume | **Critical** | 6h / **4h** | District Admin + SPCB | CPCB / CAQM Control Room |

### Domain 4: `environment_climate` — Environment, Urban Nature & Climate Resilience
| Category Code | Citizen-Friendly Label | Default Severity | Target SLA | Primary Authority | External Escalation Channel |
|---|---|---|---|---|---|
| `illegal_tree_felling` | Illegal Tree Cutting / Heavy Pruning | **Critical** | 6–12h | Municipal Tree Officer / Forest Dept | Tree Helpline / Forest Dept |
| `tree_root_concretization` | Concrete Choking Tree Base (NGT Violation) | Medium | 7d | ULB Horticulture / Engineering | Tree Officer / NGT order ref |
| `urban_heat_bare_zone` | Urban Heat Island / Shade-Deficit Request | Low | 30d (Plan) | ULB Parks / Urban Forestry | Ward Sabhas / Plantation Drives |
| `urban_flooding_waterlogging` | Severe Street Waterlogging / Flood Hotspot | **Critical** | 4–12h | ULB Stormwater / Disaster Cell | City Flood Control Room |
| `wetland_greenbelt_encroachment` | Wetland / Park / Floodplain Encroachment | High | 72h | Forest / Development Auth / SPCB | SPCB / Wetland Authority |

### Domain 5: `civic_infrastructure` — Core Public Infrastructure
| Category Code | Citizen-Friendly Label | Default Severity | Target SLA | Primary Authority |
|---|---|---|---|---|
| `pothole_road_damage` | Pothole / Damaged Road Surface | Medium–High | 48–72h | ULB Roads / PWD |
| `broken_streetlight` | Non-Functional Streetlight / Dark Safety Zone | High | 24–48h | ULB Electrical / DISCOM |
| `damaged_sidewalk_accessibility` | Broken Footpath / Wheelchair Barrier | Medium | 72h | ULB Engineering |
| `water_pipeline_leakage` | Leaking Water Supply Pipe | High | 12–24h | Water Supply Board |
| `damaged_public_signage` | Broken / Obstructed Traffic or Civic Sign | Medium | 72h | Traffic Police / ULB |

---

## 2. Dynamic Severity & Priority Scoring Algorithm

To ensure municipal teams always tackle the highest health-impact hazards first, `routing-escalation-service` computes a deterministic `priorityScore` (0–100):

```text
priorityScore =
  baseSeverityWeight (Low=20, Medium=45, High=70, Critical=85)
  + grapAirBoost (+15 if domain == air_quality_emissions AND active GRAP >= Stage I)
  + sensitiveSiteBoost (+10 if within 200m of school, hospital, or elder-care via Places/GIS)
  + recurringHotspotBoost (+8 if linked to an existing chronic GVP / pollution hotspot)
  + communityConfirmationBoost (min(+10, confirmationsCount * 2))
  (capped at 100)
```

---

## 3. Gemini Multimodal Classification Rules & Edge-Case Handling

### Prompt Engineering Guardrails (`ai-service`)
1. **Strict Structured Output:** Enforce `responseSchema` matching `AnalyzeReportResponse` in `packages/shared-contracts/openapi.yaml`.
2. **Fog vs. Smoke Disambiguation:** Explicitly instruct Gemini to evaluate plume origin, localized edge density, visible flames/ash/chimneys, and ground contrast—paired with backend weather humidity/visibility—so normal morning winter fog is **never** misclassified as `open_waste_burning`.
3. **Multi-Issue Images:** If a photo shows *both* a garbage heap and active fire, select the **higher acute health hazard** (`open_waste_burning`) as primary `category` and log `uncollected_garbage_gvp` in `secondaryCategories`.
4. **Civic-Sense Privacy Framing:** Instruct Gemini to describe *observed physical environmental state* (e.g., *"Scattered single-use plastic cups along market lane with no visible bin"*) and **never** describe personal physical traits, attire, or demographics of bystanders.
5. **Life-Safety Emergency Detection:** Return `emergencySafetyFlag: true` for raging building/vehicle fires, downed live power lines, hazardous chemical tanker spills, or severe flooding trapping people → UI immediately displays India emergency numbers (`112 / 101 / 108`).

---

## 4. Hyperlocal AQI & Environmental Data Fusion Pipeline (`aqi-env-service`)

### 4.1 Spatial Grid & Caching Strategy
- Convert requested `(lat, lng)` to **Uber H3 Resolution-8 index** (~0.74 km² hexagon, aligning closely with Google Air Quality API's 500m × 500m grid).
- Lookup `/aqiSnapshots/{h3Index}` in Firestore:
  - **Cache HIT (`now < expiresAt`, TTL = 20 min during GRAP / 30 min normal):** Return immediately (< 100ms, $0 upstream cost).
  - **Cache MISS:** Fetch in parallel:
    1. **Google Maps Air Quality API (`currentConditions`)** with `universalAqi: true`, `extraComputations: ["LOCAL_AQI", "POLLUTANT_CONCENTRATION", "HEALTH_RECOMMENDATIONS", "DOMINANT_POLLUTANT_CONCENTRATION"]`, requesting `IND_CPCB` NAQI where available.
    2. **Google Maps Weather API** (`tempC`, `humidityPct`, `windSpeedKmh`, `windDirectionDeg`).
  - Write normalized `AqiSnapshot` to Firestore and return.
- **Pre-warming:** Cloud Scheduler refreshes high-population pilot city H3 cells every 30 minutes so citizen home screens nearly always achieve instant cache hits.

### 4.2 OpenAQ v3 Verification & Automatic Fallback
- Cloud Scheduler syncs nearest official CPCB CAAQMS station readings via **OpenAQ v3** every 30 minutes per pilot city.
- Displayed transparently as *"Cross-checked with nearest CPCB station: R K Puram (2.1 km)"*.
- If Google Air Quality API returns an error or approaches configured monthly budget guardrails, `aqi-env-service` automatically falls back to **OpenAQ v3 + local NAQI breakpoint computation**, flagging `source: "openaq_fallback"` in the API payload.

### 4.3 Satellite Thermal Anomaly & Fire Layer (Phase 2)
- Cloud Scheduler fetches **NASA FIRMS** VIIRS/MODIS active fire CSV/JSON feeds every 3 hours for a 250 km buffer around active pilot cities.
- Operator & Climate Maps overlay upwind fire clusters alongside wind-direction vectors from the Weather API—helping citizens and authorities distinguish **local urban waste burning** (fixable by ULB today) from **regional crop-stubble smoke transport**.

---

## 5. Ward Cleanliness, AQI Scorecard & Climate Impact Estimation

BigQuery computes weekly & monthly public anonymized **Ward Scorecards** containing:
1. **Cleanliness Execution Index:** Median resolution hours for waste/GVP complaints, verified-closure accuracy rate, and number of chronic GVPs permanently cleared (> 30 days without recurrence).
2. **Air & Dust Compliance Index:** Monthly mean/peak $\text{PM}_{2.5}$ vs WHO 2021 & NAAQS, count of open-burning & C&D-dust reports resolved within GRAP SLA.
3. **Citizen Stewardship Activity:** Aggregate (anonymized) count of households completing 4-stream waste segregation & clean-air action guides.
4. **Transparent Climate Impact Estimates (Clearly Labeled as Estimates):**
   - *Methodology rule:* Never invent inflated carbon-offset claims. Where an open-burning incident or GVP dump is verified extinguished/cleared and waste mass is conservatively categorized (`Small < 25 kg`, `Medium 25–150 kg`, `Large > 150 kg`), apply published emission factor ranges (IPCC / CPCB municipal waste open-burning $\text{PM}_{2.5}$ & black-carbon ranges) and display **conservative range estimates** with a clickable *"How we estimate this"* methodology card.
