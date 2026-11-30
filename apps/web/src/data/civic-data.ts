export type DomainId =
  | "water_drainage"
  | "waste_cleanliness"
  | "air_quality_emissions"
  | "environment_climate"
  | "civic_sense_hygiene"
  | "civic_infrastructure";

export type Severity = "low" | "medium" | "high" | "critical";

export type ReportStatus =
  | "submitted"
  | "ai_reviewed"
  | "routed"
  | "acknowledged"
  | "in_progress"
  | "resolved"
  | "verified_closed"
  | "escalated";

export type WasteStream = "wet" | "dry" | "sanitary" | "special_care";

export interface CityAqiProfile {
  id: string;
  city: string;
  ward: string;
  lat: number;
  lng: number;
  h3Index: string;
  naqi: number;
  category: "Good" | "Satisfactory" | "Moderate" | "Poor" | "Very Poor" | "Severe";
  grapStage: 0 | 1 | 2 | 3 | 4;
  dominantPollutant: string;
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  co: number;
  o3: number;
  nh3: number;
  tempC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDir: string;
  nearestCpcbStation: string;
  stationDistanceKm: number;
  bestVentilationWindow: string;
  hourlyForecast: { hour: string; aqi: number }[];
  municipalDirectory: {
    ulbName: string;
    wardOffice: string;
    helpline: string;
    swachhataPortal: string;
    spcbName: string;
    spcbPortal: string;
    sameerPortal: string;
    statePortal: string;
    cpgramsPortal: string;
    rtiPortal: string;
  };
}

export interface IssueCategorySpec {
  code: string;
  domain: DomainId;
  label: string;
  labelHi: string;
  defaultSeverity: Severity;
  slaHoursNormal: number;
  slaHoursGrap: number;
  authority: string;
  externalChannel: string;
  rootCauseFix: string;
}

export interface CivicReport {
  id: string;
  cityId: string;
  ward: string;
  domain: DomainId;
  category: string;
  categoryLabel: string;
  status: ReportStatus;
  severity: Severity;
  priorityScore: number;
  lat: number;
  lng: number;
  mapX: number; // percentage 8..92 for interactive spatial map
  mapY: number; // percentage 12..88
  address: string;
  landmark: string;
  nearSensitiveSite?: "school" | "hospital" | "park" | null;
  citizenDescription: string;
  aiSummary: string;
  aiConfidence: number;
  naqiAtCapture: number;
  grapStageAtCapture: number;
  authority: string;
  slaTargetHours: number;
  slaHoursRemaining: number;
  slaBreached: boolean;
  confirmations: number;
  isGvpHotspot: boolean;
  facesBlurred: number;
  platesBlurred: number;
  photoDataUrl?: string;
  resolutionPhotoUrl?: string;
  resolutionVerificationNote?: string;
  externalTicketRef?: string;
  createdAt: string;
  timeline: {
    step: string;
    timestamp: string;
    detail: string;
    done: boolean;
  }[];
}

export interface WasteSorterItem {
  item: string;
  keywords: string[];
  stream: WasteStream;
  rule: string;
  why: string;
}

export const DOMAIN_META: Record<
  DomainId,
  { label: string; labelHi: string; color: string; bg: string; summary: string }
> = {
  water_drainage: {
    label: "Water & Drainage",
    labelHi: "जल एवं जल निकासी",
    color: "#0F4C81",
    bg: "#EEF5FB",
    summary: "Drinking water pipeline leaks, dirty or contaminated tap water, choked drains, sewage overflow, street waterlogging, and recharge pits.",
  },
  waste_cleanliness: {
    label: "Waste & Cleanliness",
    labelHi: "कचरा और स्वच्छता",
    color: "#15803D",
    bg: "#ECF7F0",
    summary: "Overflowing bins, chronic GVPs, C&D rubble, mixed tippers, dirty public toilets, and hazardous waste dumps.",
  },
  air_quality_emissions: {
    label: "Air Quality & Smoke",
    labelHi: "वायु गुणवत्ता और धुआं",
    color: "#B91C1C",
    bg: "#FCEEEE",
    summary: "Open garbage or leaf burning, uncovered C&D dust, road dust, factory smoke, smoky DG sets.",
  },
  environment_climate: {
    label: "Environment & Climate",
    labelHi: "पर्यावरण और जलवायु",
    color: "#B45309",
    bg: "#FEF7EC",
    summary: "Illegal tree felling, concrete choking tree roots, urban heat zones, polluted lakes and wetland encroachment.",
  },
  civic_sense_hygiene: {
    label: "Civic Sense Hotspots",
    labelHi: "नागरिक स्वच्छता हॉटस्पॉट",
    color: "#44403C",
    bg: "#F4F2EC",
    summary: "Chronic littering spots, missing bins, open urination gaps, footpaths and public tap wastage (places only, never shaming individuals).",
  },
  civic_infrastructure: {
    label: "Civic Infrastructure",
    labelHi: "नागरिक बुनियादी ढांचा",
    color: "#141413",
    bg: "#EFECE4",
    summary: "Potholes, broken streetlights, damaged sidewalks, and public safety signage.",
  },
};

export const ISSUE_CATEGORIES: IssueCategorySpec[] = [
  // Water & Drainage Systems
  { code: "water_pipeline_leakage", domain: "water_drainage", label: "Clean Water Pipeline Leakage / Burst Main", labelHi: "पानी की पाइप लाइन लीकेज", defaultSeverity: "high", slaHoursNormal: 12, slaHoursGrap: 12, authority: "Water Supply Board (Jal Board)", externalChannel: "Jal Board / City 311", rootCauseFix: "Isolate valve, clamp or replace ruptured main to stop clean water loss" },
  { code: "dirty_water_contamination", domain: "water_drainage", label: "Dirty / Contaminated Drinking Water", labelHi: "गंदा या दूषित पीने का पानी", defaultSeverity: "critical", slaHoursNormal: 6, slaHoursGrap: 6, authority: "Jal Board Quality Lab + ULB Health", externalChannel: "Jal Board Emergency / City 311", rootCauseFix: "Inspect sewer-water cross-connection, flush main line, issue water quality test" },
  { code: "choked_overflowing_drain", domain: "water_drainage", label: "Blocked Drainage System / Choked Nallah", labelHi: "बंद या जाम नाली / नाला", defaultSeverity: "high", slaHoursNormal: 24, slaHoursGrap: 12, authority: "ULB Drainage Engineering", externalChannel: "City 311 / Storm Drain Desk", rootCauseFix: "Deploy jetting/desilting truck, clear plastic choke, haul away extracted silt" },
  { code: "sewage_overflow_leak", domain: "water_drainage", label: "Dirty Water / Open Sewage Overflow", labelHi: "गंदा सीवर / नाली का ओवरफ्लो", defaultSeverity: "critical", slaHoursNormal: 12, slaHoursGrap: 12, authority: "Sewerage Board / ULB Sanitation", externalChannel: "Jal Board Sewer Cell / Swachhata", rootCauseFix: "De-choke sewer manhole with super-sucker, disinfect lane, repair broken cover" },
  { code: "urban_flooding_waterlogging", domain: "water_drainage", label: "Street Waterlogging & Stormwater Flooding", labelHi: "सड़क पर जलभराव", defaultSeverity: "critical", slaHoursNormal: 12, slaHoursGrap: 12, authority: "ULB Stormwater / Flood Control", externalChannel: "City Flood Control", rootCauseFix: "Clear blocked road-gullies and deploy mobile dewatering pump" },
  { code: "rainwater_recharge_blocked", domain: "water_drainage", label: "Blocked Rainwater Harvesting / Recharge Pit", labelHi: "वर्षा जल संचयन गड्ढा जाम", defaultSeverity: "medium", slaHoursNormal: 72, slaHoursGrap: 72, authority: "ULB Water Conservation / Parks", externalChannel: "Jal Shakti / ULB 311", rootCauseFix: "Clean filter mesh and desilt recharge chamber before next rainfall" },

  // Waste & Cleanliness
  { code: "uncollected_garbage_gvp", domain: "waste_cleanliness", label: "Garbage Dump / Recurring GVP", labelHi: "कचरे का ढेर (GVP)", defaultSeverity: "high", slaHoursNormal: 24, slaHoursGrap: 12, authority: "ULB Solid Waste Management", externalChannel: "Swachhata-MoHUA / City 311", rootCauseFix: "Clear site, deploy dual bins, lock tipper pickup schedule" },
  { code: "overflowing_bin", domain: "waste_cleanliness", label: "Overflowing Public Dustbin", labelHi: "भरा हुआ कूड़ेदान", defaultSeverity: "medium", slaHoursNormal: 24, slaHoursGrap: 12, authority: "ULB Ward Sanitation", externalChannel: "Swachhata-MoHUA", rootCauseFix: "Increase collection frequency or add secondary dry/wet bin" },
  { code: "illegal_dumping_cd_waste", domain: "waste_cleanliness", label: "Illegal C&D / Rubble Dumping", labelHi: "अवैध निर्माण मलबा", defaultSeverity: "high", slaHoursNormal: 48, slaHoursGrap: 12, authority: "ULB C&D Enforcement Cell", externalChannel: "City 311 / SPCB", rootCauseFix: "Lift debris to C&D recycling plant and install barrier signage" },
  { code: "unsegregated_collection", domain: "waste_cleanliness", label: "Tipper Mixing Segregated Waste", labelHi: "कचरा मिलाकर ले जाना", defaultSeverity: "medium", slaHoursNormal: 48, slaHoursGrap: 48, authority: "ULB SWM Supervisor", externalChannel: "Swachhata / SWM 2026 Portal", rootCauseFix: "Enforce 4-stream partitioned tipper under SWM Rules 2026" },
  { code: "hazardous_ewaste_biomedical", domain: "waste_cleanliness", label: "Hazardous / Biomedical / E-Waste Dump", labelHi: "खतरनाक / ई-कचरा", defaultSeverity: "critical", slaHoursNormal: 12, slaHoursGrap: 6, authority: "ULB Health + SPCB", externalChannel: "SPCB / CPCB Portal", rootCauseFix: "Trained hazmat lift and authorized recycler routing" },
  { code: "dirty_public_toilet", domain: "waste_cleanliness", label: "Dirty / Unusable Public Toilet", labelHi: "गंदा सार्वजनिक शौचालय", defaultSeverity: "high", slaHoursNormal: 24, slaHoursGrap: 24, authority: "ULB SBM-U Toilet Operator", externalChannel: "Swachhata-MoHUA (CT/PT)", rootCauseFix: "Deep sanitize, restore water supply, audit caretaker log" },

  // Civic Sense Hotspots
  { code: "chronic_littering_hotspot", domain: "civic_sense_hygiene", label: "Chronic Littering Spot / Missing Bins", labelHi: "कूड़ा फेंकने का हॉटस्पॉट", defaultSeverity: "medium", slaHoursNormal: 48, slaHoursGrap: 48, authority: "ULB Sanitation & Planning", externalChannel: "Swachhata-MoHUA", rootCauseFix: "Clean immediately and install segregated public bins" },
  { code: "spitting_staining_zone", domain: "civic_sense_hygiene", label: "Spitting / Paan-Staining Hotspot", labelHi: "थूकने / गंदगी का स्थान", defaultSeverity: "low", slaHoursNormal: 72, slaHoursGrap: 72, authority: "ULB Market Sanitation", externalChannel: "City 311", rootCauseFix: "High-pressure wash, repaint public wall, add civic signage" },
  { code: "open_urination_defecation_spot", domain: "civic_sense_hygiene", label: "Open Urination / Missing Toilet Gap", labelHi: "शौचालय की कमी / गंदगी", defaultSeverity: "high", slaHoursNormal: 48, slaHoursGrap: 48, authority: "ULB SBM-U Toilet Cell", externalChannel: "Swachhata-MoHUA", rootCauseFix: "Sanitize wall and map urgent public toilet placement gap" },
  { code: "footpath_public_encroachment", domain: "civic_sense_hygiene", label: "Footpath / Public Space Encroachment", labelHi: "फुटपाथ पर अतिक्रमण", defaultSeverity: "medium", slaHoursNormal: 72, slaHoursGrap: 72, authority: "ULB Enforcement + Traffic", externalChannel: "City 311", rootCauseFix: "Restore safe pedestrian corridor and accessibility ramp" },
  { code: "public_water_wastage", domain: "civic_sense_hygiene", label: "Open / Broken Public Tap Wastage", labelHi: "सार्वजनिक नल से पानी की बर्बादी", defaultSeverity: "medium", slaHoursNormal: 24, slaHoursGrap: 24, authority: "Water Supply Board / ULB", externalChannel: "Jal Board / City 311", rootCauseFix: "Replace spring-loaded shutoff tap and stop street runoff" },

  // Air Quality & Emissions
  { code: "open_waste_burning", domain: "air_quality_emissions", label: "Open Garbage / Plastic Burning", labelHi: "खुले में कचरा जलाना", defaultSeverity: "critical", slaHoursNormal: 6, slaHoursGrap: 4, authority: "ULB Sanitation + SPCB Air Cell", externalChannel: "CPCB SAMEER + ULB 311", rootCauseFix: "Extinguish immediately, lift residue, enforce GRAP ban" },
  { code: "dry_leaf_biomass_burning", domain: "air_quality_emissions", label: "Dry Leaf / Biomass Burning", labelHi: "सूखे पत्ते जलाना", defaultSeverity: "high", slaHoursNormal: 12, slaHoursGrap: 4, authority: "ULB Parks & Sanitation", externalChannel: "CPCB SAMEER", rootCauseFix: "Stop fire and route garden trimmings to ward leaf-compost pit" },
  { code: "uncovered_construction_dust", domain: "air_quality_emissions", label: "Uncovered C&D Site / Dust Violation", labelHi: "खुली निर्माण धूल", defaultSeverity: "high", slaHoursNormal: 24, slaHoursGrap: 6, authority: "ULB C&D Cell + SPCB", externalChannel: "CPCB SAMEER / GRAP Control", rootCauseFix: "Mandate green dust nets, water sprinkling, covered sand piles" },
  { code: "unpaved_road_dust", domain: "air_quality_emissions", label: "Severe Road Dust / Missing Sprinkling", labelHi: "सड़क की भारी धूल", defaultSeverity: "medium", slaHoursNormal: 48, slaHoursGrap: 12, authority: "PWD / ULB Roads", externalChannel: "City 311 / NCAP Desk", rootCauseFix: "Deploy mechanical road sweeper and reclaimed-water sprinkling" },
  { code: "industrial_black_smoke", domain: "air_quality_emissions", label: "Factory / Chimney Black Smoke", labelHi: "फैक्ट्री का काला धुआं", defaultSeverity: "critical", slaHoursNormal: 12, slaHoursGrap: 4, authority: "SPCB Air Division", externalChannel: "SPCB / CPCB SAMEER", rootCauseFix: "Inspect Air Act 1981 Consent to Operate and scrubber compliance" },
  { code: "polluting_dg_set_vehicle", domain: "air_quality_emissions", label: "Smoky DG Set / Polluting Vehicle Hub", labelHi: "धुआं छोड़ता डीजी सेट", defaultSeverity: "high", slaHoursNormal: 24, slaHoursGrap: 6, authority: "SPCB + Transport Dept", externalChannel: "CPCB SAMEER / GRAP Cell", rootCauseFix: "Enforce GRAP II DG ban and emission compliance check" },

  // Environment & Climate
  { code: "illegal_tree_felling", domain: "environment_climate", label: "Illegal Tree Cutting", labelHi: "अवैध पेड़ कटाई", defaultSeverity: "critical", slaHoursNormal: 12, slaHoursGrap: 12, authority: "Municipal Tree Officer / Forest Dept", externalChannel: "Tree Helpline / Forest Dept", rootCauseFix: "Immediate inspection, halt unauthorized felling, log compensation" },
  { code: "tree_root_concretization", domain: "environment_climate", label: "Concrete Choking Tree Base", labelHi: "पेड़ की जड़ों पर कंक्रीट", defaultSeverity: "medium", slaHoursNormal: 168, slaHoursGrap: 168, authority: "ULB Horticulture / Engineering", externalChannel: "Tree Officer / NGT Order", rootCauseFix: "De-concretize 6x6 ft permeable soil pit around trunk" },
  { code: "polluted_waterbody", domain: "environment_climate", label: "Waste / Sewage in Lake or Wetland", labelHi: "झील / तालाब में प्रदूषण", defaultSeverity: "critical", slaHoursNormal: 72, slaHoursGrap: 48, authority: "ULB + SPCB + Lake Authority", externalChannel: "SPCB / NGT", rootCauseFix: "Install floating trash trap and divert untreated sewage inflow" },
  { code: "urban_heat_bare_zone", domain: "environment_climate", label: "Urban Heat / Shade-Deficit Request", labelHi: "पेड़ लगाने का स्थान", defaultSeverity: "low", slaHoursNormal: 720, slaHoursGrap: 720, authority: "ULB Urban Forestry / Parks", externalChannel: "Ward Sabha / Plantation Drive", rootCauseFix: "Map native shade tree plantation for pre-monsoon schedule" },

  // Civic Infrastructure
  { code: "pothole_road_damage", domain: "civic_infrastructure", label: "Pothole / Damaged Road", labelHi: "गड्ढा / टूटी सड़क", defaultSeverity: "high", slaHoursNormal: 48, slaHoursGrap: 48, authority: "ULB Roads / PWD", externalChannel: "City 311", rootCauseFix: "Patch road surface and eliminate dust/water accumulation" },
  { code: "broken_streetlight", domain: "civic_infrastructure", label: "Broken Streetlight / Dark Zone", labelHi: "खराब स्ट्रीट लाइट", defaultSeverity: "high", slaHoursNormal: 48, slaHoursGrap: 48, authority: "ULB Electrical / DISCOM", externalChannel: "City 311", rootCauseFix: "Replace LED fixture to restore pedestrian and night safety" },
  { code: "damaged_sidewalk_accessibility", domain: "civic_infrastructure", label: "Broken Footpath / Accessibility Barrier", labelHi: "टूटा फुटपाथ", defaultSeverity: "medium", slaHoursNormal: 72, slaHoursGrap: 72, authority: "ULB Engineering", externalChannel: "City 311", rootCauseFix: "Repair tactile paving and wheelchair-accessible curb ramp" },
];

export const CITY_AQI_PROFILES: CityAqiProfile[] = [
  {
    id: "delhi-south",
    city: "New Delhi",
    ward: "South Zone, Ward 42 (R K Puram / Ring Rd)",
    lat: 28.5672,
    lng: 77.2100,
    h3Index: "883da1152bfffff",
    naqi: 342,
    category: "Very Poor",
    grapStage: 2,
    dominantPollutant: "PM2.5",
    pm25: 174.2,
    pm10: 308.5,
    no2: 61.4,
    so2: 14.8,
    co: 1.7,
    o3: 34.2,
    nh3: 28.6,
    tempC: 19.4,
    humidityPct: 62,
    windSpeedKmh: 6.1,
    windDir: "NW",
    nearestCpcbStation: "R K Puram CAAQMS (CPCB)",
    stationDistanceKm: 1.8,
    bestVentilationWindow: "2:00 PM to 4:00 PM",
    hourlyForecast: [
      { hour: "6 AM", aqi: 382 },
      { hour: "9 AM", aqi: 356 },
      { hour: "12 PM", aqi: 318 },
      { hour: "3 PM", aqi: 274 },
      { hour: "6 PM", aqi: 329 },
      { hour: "9 PM", aqi: 368 },
      { hour: "12 AM", aqi: 391 },
    ],
    municipalDirectory: {
      ulbName: "Municipal Corporation of Delhi (MCD)",
      wardOffice: "South Zone Ward 42 Sanitation Office",
      helpline: "MCD 311 / 155305",
      swachhataPortal: "https://swachhata.mohua.gov.in",
      spcbName: "Delhi Pollution Control Committee (DPCC)",
      spcbPortal: "https://dpcc.delhigovt.nic.in",
      sameerPortal: "https://cpcb.nic.in",
      statePortal: "https://greendelhi.delhi.gov.in",
      cpgramsPortal: "https://pgportal.gov.in",
      rtiPortal: "https://rtionline.delhi.gov.in",
    },
  },
  {
    id: "bengaluru-east",
    city: "Bengaluru",
    ward: "East Zone, Ward 80 (Indiranagar / Domlur)",
    lat: 12.9716,
    lng: 77.6412,
    h3Index: "88618925a1fffff",
    naqi: 118,
    category: "Moderate",
    grapStage: 0,
    dominantPollutant: "PM10",
    pm25: 44.6,
    pm10: 126.0,
    no2: 38.2,
    so2: 9.1,
    co: 0.9,
    o3: 41.0,
    nh3: 14.3,
    tempC: 25.1,
    humidityPct: 58,
    windSpeedKmh: 11.4,
    windDir: "E",
    nearestCpcbStation: "BTM Layout CAAQMS (KSPCB)",
    stationDistanceKm: 3.4,
    bestVentilationWindow: "11:00 AM to 4:30 PM",
    hourlyForecast: [
      { hour: "6 AM", aqi: 124 },
      { hour: "9 AM", aqi: 136 },
      { hour: "12 PM", aqi: 108 },
      { hour: "3 PM", aqi: 96 },
      { hour: "6 PM", aqi: 128 },
      { hour: "9 PM", aqi: 132 },
      { hour: "12 AM", aqi: 119 },
    ],
    municipalDirectory: {
      ulbName: "Bruhat Bengaluru Mahanagara Palike (BBMP)",
      wardOffice: "East Zone Ward 80 Health & SWM Office",
      helpline: "BBMP Sahaaya 1533",
      swachhataPortal: "https://swachhata.mohua.gov.in",
      spcbName: "Karnataka State Pollution Control Board (KSPCB)",
      spcbPortal: "https://kspcb.karnataka.gov.in",
      sameerPortal: "https://cpcb.nic.in",
      statePortal: "https://ipgrs.karnataka.gov.in",
      cpgramsPortal: "https://pgportal.gov.in",
      rtiPortal: "https://rtionline.karnataka.gov.in",
    },
  },
  {
    id: "mumbai-west",
    city: "Mumbai",
    ward: "H-West Ward (Bandra / Khar)",
    lat: 19.0596,
    lng: 72.8295,
    h3Index: "88608b1a33fffff",
    naqi: 214,
    category: "Poor",
    grapStage: 1,
    dominantPollutant: "PM10",
    pm25: 94.8,
    pm10: 218.0,
    no2: 47.5,
    so2: 12.6,
    co: 1.2,
    o3: 39.4,
    nh3: 19.0,
    tempC: 28.6,
    humidityPct: 71,
    windSpeedKmh: 9.8,
    windDir: "W",
    nearestCpcbStation: "Bandra Kurla Complex (MPCB)",
    stationDistanceKm: 2.3,
    bestVentilationWindow: "1:00 PM to 5:00 PM",
    hourlyForecast: [
      { hour: "6 AM", aqi: 238 },
      { hour: "9 AM", aqi: 226 },
      { hour: "12 PM", aqi: 198 },
      { hour: "3 PM", aqi: 184 },
      { hour: "6 PM", aqi: 212 },
      { hour: "9 PM", aqi: 234 },
      { hour: "12 AM", aqi: 241 },
    ],
    municipalDirectory: {
      ulbName: "Brihanmumbai Municipal Corporation (BMC)",
      wardOffice: "H-West Ward Solid Waste & Maintenance Office",
      helpline: "BMC 1916",
      swachhataPortal: "https://swachhata.mohua.gov.in",
      spcbName: "Maharashtra Pollution Control Board (MPCB)",
      spcbPortal: "https://mpcb.gov.in",
      sameerPortal: "https://cpcb.nic.in",
      statePortal: "https://grievances.maharashtra.gov.in",
      cpgramsPortal: "https://pgportal.gov.in",
      rtiPortal: "https://rtionline.maharashtra.gov.in",
    },
  },
  {
    id: "pune-central",
    city: "Pune",
    ward: "Shivajinagar Ward 14",
    lat: 18.5308,
    lng: 73.8475,
    h3Index: "88608a4c25fffff",
    naqi: 164,
    category: "Moderate",
    grapStage: 0,
    dominantPollutant: "PM2.5",
    pm25: 79.3,
    pm10: 158.4,
    no2: 41.0,
    so2: 11.2,
    co: 1.1,
    o3: 37.5,
    nh3: 16.8,
    tempC: 24.3,
    humidityPct: 54,
    windSpeedKmh: 8.5,
    windDir: "NW",
    nearestCpcbStation: "Shivajinagar CAAQMS (IITM/MPCB)",
    stationDistanceKm: 1.4,
    bestVentilationWindow: "12:00 PM to 4:00 PM",
    hourlyForecast: [
      { hour: "6 AM", aqi: 188 },
      { hour: "9 AM", aqi: 176 },
      { hour: "12 PM", aqi: 152 },
      { hour: "3 PM", aqi: 141 },
      { hour: "6 PM", aqi: 169 },
      { hour: "9 PM", aqi: 182 },
      { hour: "12 AM", aqi: 179 },
    ],
    municipalDirectory: {
      ulbName: "Pune Municipal Corporation (PMC)",
      wardOffice: "Shivajinagar-Ghole Road Ward Office",
      helpline: "PMC Care 1800-1030-222",
      swachhataPortal: "https://swachhata.mohua.gov.in",
      spcbName: "Maharashtra Pollution Control Board (MPCB)",
      spcbPortal: "https://mpcb.gov.in",
      sameerPortal: "https://cpcb.nic.in",
      statePortal: "https://grievances.maharashtra.gov.in",
      cpgramsPortal: "https://pgportal.gov.in",
      rtiPortal: "https://rtionline.maharashtra.gov.in",
    },
  },
];

export const SWM_2026_ITEMS: WasteSorterItem[] = [
  { item: "Vegetable & Fruit Peels", keywords: ["peel", "kitchen", "sabzi", "onion", "banana", "food"], stream: "wet", rule: "Place directly into an unlined or newspaper-lined Green bin.", why: "Clean wet waste converts into rich compost or biogas in 45 days instead of producing landfill methane." },
  { item: "Tea Leaves & Coffee Grounds", keywords: ["chai", "tea", "coffee", "filter"], stream: "wet", rule: "Drain excess liquid and put into the Green Wet bin (remove staple pin from teabags).", why: "Nitrogen-rich organics speed up home and municipal composting." },
  { item: "Garden Trimmings & Dry Leaves", keywords: ["leaf", "leaves", "garden", "flower", "garland", "branch"], stream: "wet", rule: "Never burn dry leaves. Mulch around trees or place in Green / community leaf-compost mesh bins.", why: "Burning dry leaves generates intense hyperlocal PM2.5 smoke right at breathing height." },
  { item: "Greasy Pizza Box", keywords: ["pizza", "oily", "cardboard", "box"], stream: "wet", rule: "Tear apart: clean dry lid goes to Blue Dry bin; oil-soaked base goes to Green Wet bin.", why: "Grease ruins paper recycling pulp, whereas clean cardboard is easily recovered." },
  { item: "Rinsed Milk Pouch / Plastic Bottle", keywords: ["milk", "packet", "pouch", "bottle", "pet", "plastic", "shampoo"], stream: "dry", rule: "Quickly rinse, shake dry, and drop into the Blue Dry bin.", why: "Even one spoon of curdled milk spoils an entire sack of recyclable dry waste." },
  { item: "Tetra Pak / Juice Carton", keywords: ["tetra", "juice", "carton", "frooti", "milk carton"], stream: "dry", rule: "Rinse with water, flatten flat, keep cap attached, place in Blue Dry bin.", why: "Material Recovery Facilities separate the paperboard, polymer, and aluminum layers." },
  { item: "Chips Wrapper & Multi-Layer Plastic", keywords: ["chips", "wrapper", "kurkure", "biscuit", "mlp", "foil"], stream: "dry", rule: "Shake crumbs out, keep clean and dry in the Blue Dry bin.", why: "Clean multi-layer plastics go to co-processing or road-bitumen recovery instead of choking drains." },
  { item: "Clean Paper, Newspaper & Cardboard", keywords: ["paper", "newspaper", "cardboard", "amazon", "courier", "notebook"], stream: "dry", rule: "Keep flat, dry, and away from kitchen liquids in the Blue Dry bin.", why: "Clean fiber has high value for recyclers and informal waste workers." },
  { item: "Broken Glass & Ceramic", keywords: ["glass", "broken", "mug", "plate", "jar", "mirror"], stream: "dry", rule: "Wrap tightly in thick newspaper, write 'BROKEN GLASS' clearly, and hand separately to the Dry collector.", why: "Protects SafaiMitras (sanitation workers) from severe hand cuts during sorting." },
  { item: "Baby Diapers & Sanitary Pads", keywords: ["diaper", "pad", "sanitary", "tampon", "pampers"], stream: "sanitary", rule: "Wrap tightly in newspaper or paper pouch, mark with a clear red dot/cross, and place in the Red Sanitary stream.", why: "Mandatory separate stream under SWM Rules 2026 to protect worker hygiene and avoid contaminating recyclables." },
  { item: "Bandages, Cotton Swabs & Masks", keywords: ["bandage", "cotton", "mask", "n95", "dressing", "tissue"], stream: "sanitary", rule: "Seal in a marked newspaper wrap in the Red Sanitary stream.", why: "Prevents biological contamination across municipal sorting belts." },
  { item: "AA / Lithium Batteries & Power Banks", keywords: ["battery", "cell", "lithium", "power bank"], stream: "special_care", rule: "Tape battery terminals, store in a dry container, and deposit in Special Care / authorized e-waste drop-off.", why: "Crushed lithium batteries spark spontaneous garbage truck and landfill fires." },
  { item: "CFL Bulbs & Tube Lights", keywords: ["cfl", "bulb", "led", "tubelight", "lamp"], stream: "special_care", rule: "Keep unbroken inside its cardboard sleeve and hand to Special Care / hazardous collection.", why: "CFLs contain toxic mercury vapor that contaminates soil and groundwater if shattered." },
  { item: "Expired Medicines & Syringes", keywords: ["medicine", "tablet", "syrup", "expired", "syringe", "needle"], stream: "special_care", rule: "Keep strips sealed in Special Care box; seal needles in a rigid puncture-proof bottle labeled 'SHARPS'.", why: "Flushing or dumping medicines causes antimicrobial resistance in urban waterbodies." },
  { item: "Phone Chargers, Cables & Old Electronics", keywords: ["charger", "cable", "earphone", "phone", "laptop", "ewaste", "e-waste"], stream: "special_care", rule: "Store separately for authorized e-waste drives or PRO drop-off bins.", why: "Prevents toxic lead/cadmium burning and recovers valuable copper and rare metals." },
  { item: "Paint Cans, Insecticide Sprays & Solvents", keywords: ["paint", "hit", "spray", "aerosol", "bleach", "acid", "phenyl", "chemical"], stream: "special_care", rule: "Keep capped upright in Special Care domestic hazardous stream; never pour into stormwater drains.", why: "Pressurized cans explode in compactors and solvents poison urban lakes." },
  { item: "Thermocol / Polystyrene Packaging", keywords: ["thermocol", "foam", "styrofoam", "packaging"], stream: "dry", rule: "Keep clean, bagged securely so beads do not blow away, and hand to Dry waste / MRF.", why: "Loose thermocol breaks into permanent microplastics that clog street drains." },
  { item: "Coconut Shells & Hard Bones", keywords: ["coconut", "nariyal", "bone", "shell"], stream: "wet", rule: "Place in Green Wet bin (if home-composting in a small flat, dry coconut shells separately for municipal green collection).", why: "Biodegradable organics that break down cleanly in municipal windrow or shredder plants." },
];

export const SEEDED_REPORTS: CivicReport[] = [
  {
    id: "CIV-4826",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    domain: "water_drainage",
    category: "water_pipeline_leakage",
    categoryLabel: "Clean Water Pipeline Leakage / Burst Main",
    status: "routed",
    severity: "high",
    priorityScore: 88,
    lat: 28.5692,
    lng: 77.2116,
    mapX: 54,
    mapY: 28,
    address: "Sector 9 Inner Circle, Near Overhead Tank",
    landmark: "Opposite Community Dispensary",
    nearSensitiveSite: "hospital",
    citizenDescription: "Pressurized clean drinking water gushing out from an exposed roadside distribution joint since morning, wasting thousands of litres and flooding the footpath.",
    aiSummary: "Active clean water main rupture next to a public dispensary; high daily potable water loss and road-base erosion risk.",
    aiConfidence: 0.95,
    naqiAtCapture: 342,
    grapStageAtCapture: 2,
    authority: "Delhi Jal Board — South Zone Maintenance",
    slaTargetHours: 12,
    slaHoursRemaining: 6.5,
    slaBreached: false,
    confirmations: 7,
    isGvpHotspot: false,
    facesBlurred: 0,
    platesBlurred: 1,
    createdAt: "2026-11-30T09:10:00+05:30",
    timeline: [
      { step: "Submitted", timestamp: "09:10 AM", detail: "GPS locked, 1 vehicle plate auto-blurred, camera metadata removed", done: true },
      { step: "Civic AI Triage", timestamp: "09:10 AM", detail: "Water Pipeline Leakage (95% match) · Near dispensary priority boost (88/100)", done: true },
      { step: "Routed", timestamp: "09:11 AM", detail: "Assigned to Delhi Jal Board South Zone Maintenance (12h SLA)", done: true },
    ],
  },
  {
    id: "CIV-4824",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    domain: "water_drainage",
    category: "sewage_overflow_leak",
    categoryLabel: "Dirty Water / Open Sewage Overflow",
    status: "routed",
    severity: "critical",
    priorityScore: 91,
    lat: 28.5664,
    lng: 77.2072,
    mapX: 34,
    mapY: 54,
    address: "Block B Residential Lane 4, R K Puram",
    landmark: "Beside Primary School Back Gate",
    nearSensitiveSite: "school",
    citizenDescription: "Choked sewer manhole overflowing dark foul-smelling dirty water across the street and mixing close to the roadside drinking water line.",
    aiSummary: "Critical open sewage discharge beside a school corridor with acute waterborne contamination and drainage blockage risk.",
    aiConfidence: 0.94,
    naqiAtCapture: 342,
    grapStageAtCapture: 2,
    authority: "Delhi Jal Board Sewer Cell + MCD Drainage",
    slaTargetHours: 12,
    slaHoursRemaining: 4.2,
    slaBreached: false,
    confirmations: 8,
    isGvpHotspot: false,
    facesBlurred: 1,
    platesBlurred: 0,
    createdAt: "2026-11-30T08:45:00+05:30",
    timeline: [
      { step: "Submitted", timestamp: "08:45 AM", detail: "GPS locked, 1 bystander face auto-blurred", done: true },
      { step: "Civic AI Triage", timestamp: "08:45 AM", detail: "Dirty Water / Sewage Overflow (94% match) · Priority 91/100", done: true },
      { step: "Routed", timestamp: "08:46 AM", detail: "Dispatched to Sewer Super-Sucker & Drainage Desk (12h SLA)", done: true },
    ],
  },
  {
    id: "CIV-4821",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    domain: "air_quality_emissions",
    category: "open_waste_burning",
    categoryLabel: "Open Garbage / Plastic Burning",
    status: "in_progress",
    severity: "critical",
    priorityScore: 94,
    lat: 28.5681,
    lng: 77.2089,
    mapX: 29,
    mapY: 32,
    address: "Ring Road Service Lane, Sector 12",
    landmark: "Opposite Govt Girls School Gate 2",
    nearSensitiveSite: "school",
    citizenDescription: "Large pile of mixed plastic bags and dry leaves burning next to the school boundary wall, pushing heavy smoke across the sidewalk.",
    aiSummary: "Active open burning of mixed municipal waste generating dense smoke within 200m of a school during GRAP Stage II (NAQI 342).",
    aiConfidence: 0.94,
    naqiAtCapture: 342,
    grapStageAtCapture: 2,
    authority: "MCD Ward 42 Sanitation + DPCC Air Cell",
    slaTargetHours: 4,
    slaHoursRemaining: 1.6,
    slaBreached: false,
    confirmations: 6,
    isGvpHotspot: true,
    facesBlurred: 1,
    platesBlurred: 0,
    createdAt: "2026-11-30T08:15:00+05:30",
    timeline: [
      { step: "Submitted", timestamp: "08:15 AM", detail: "Compressed 118 KB WebP + GPS locked, 1 face auto-blurred", done: true },
      { step: "AI Triage", timestamp: "08:15 AM", detail: "Open Waste Burning (94% conf.) · GRAP II priority boost (94/100)", done: true },
      { step: "Routed", timestamp: "08:16 AM", detail: "Dispatched to Ward 42 Sanitation & DPCC Air Cell (4h SLA)", done: true },
      { step: "Acknowledged", timestamp: "08:38 AM", detail: "Field supervisor assigned sanitation tanker unit", done: true },
      { step: "In Progress", timestamp: "09:05 AM", detail: "Crew en route to extinguish & lift uncollected pile", done: true },
      { step: "Resolution Verified", timestamp: "Pending", detail: "Awaiting after-photo for Civic AI verification", done: false },
    ],
  },
  {
    id: "CIV-4819",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    domain: "air_quality_emissions",
    category: "uncovered_construction_dust",
    categoryLabel: "Uncovered C&D Site / Dust Violation",
    status: "routed",
    severity: "high",
    priorityScore: 86,
    lat: 28.5658,
    lng: 77.2134,
    mapX: 61,
    mapY: 46,
    address: "Commercial Plot 18, Sector 12 Market",
    landmark: "Next to Bus Stop #14",
    nearSensitiveSite: null,
    citizenDescription: "Open sand and cement debris unloaded directly onto road with no green dust net or water sprinkling despite GRAP II curbs.",
    aiSummary: "Uncovered construction material causing visible fugitive dust plume on active traffic corridor during GRAP Stage II.",
    aiConfidence: 0.91,
    naqiAtCapture: 342,
    grapStageAtCapture: 2,
    authority: "MCD C&D Enforcement Cell + DPCC",
    slaTargetHours: 6,
    slaHoursRemaining: 0,
    slaBreached: true,
    confirmations: 4,
    isGvpHotspot: false,
    facesBlurred: 2,
    platesBlurred: 1,
    createdAt: "2026-11-30T06:20:00+05:30",
    timeline: [
      { step: "Submitted", timestamp: "06:20 AM", detail: "2 faces & 1 plate auto-blurred, EXIF stripped", done: true },
      { step: "AI Triage", timestamp: "06:20 AM", detail: "Uncovered C&D Dust (91% conf.) · Priority 86/100", done: true },
      { step: "Routed", timestamp: "06:21 AM", detail: "Routed to C&D Enforcement Cell (6h GRAP SLA)", done: true },
      { step: "SLA Breached", timestamp: "12:21 PM", detail: "6h SLA exceeded — Tier 2 SPCB / SAMEER escalation unlocked", done: true },
    ],
  },
  {
    id: "CIV-4814",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    domain: "waste_cleanliness",
    category: "uncollected_garbage_gvp",
    categoryLabel: "Garbage Dump / Recurring GVP",
    status: "resolved",
    severity: "high",
    priorityScore: 82,
    lat: 28.5641,
    lng: 77.2062,
    mapX: 24,
    mapY: 68,
    address: "Subzi Mandi Corner, Block C",
    landmark: "Near Transformer Gate",
    nearSensitiveSite: null,
    citizenDescription: "Chronic Garbage Vulnerable Point where unsegregated vegetable and plastic waste piles up every 48 hours due to missing community bin.",
    aiSummary: "Recurring GVP (#GVP-42-07) with mixed organic/plastic accumulation; requires clearance plus dual-bin placement.",
    aiConfidence: 0.96,
    naqiAtCapture: 334,
    grapStageAtCapture: 2,
    authority: "MCD Solid Waste Management",
    slaTargetHours: 12,
    slaHoursRemaining: 0,
    slaBreached: false,
    confirmations: 9,
    isGvpHotspot: true,
    facesBlurred: 0,
    platesBlurred: 1,
    resolutionVerificationNote: "Civic AI Verification (96% confidence): Street corner landmarks match original frame; mixed waste heap fully lifted and road swept clean.",
    createdAt: "2026-11-29T18:10:00+05:30",
    timeline: [
      { step: "Submitted", timestamp: "Yesterday 06:10 PM", detail: "Linked to recurring hotspot GVP-42-07", done: true },
      { step: "Civic AI Triage", timestamp: "Yesterday 06:10 PM", detail: "Chronic GVP (96% conf.) · 9 community confirms", done: true },
      { step: "Routed", timestamp: "Yesterday 06:12 PM", detail: "Assigned to Ward 42 Tipper Route #3", done: true },
      { step: "Resolved", timestamp: "Today 07:40 AM", detail: "Sanitation crew uploaded cleanup proof photo", done: true },
      { step: "Civic AI Verified", timestamp: "Today 07:41 AM", detail: "Civic AI confirmed cleanup (96%); ready for citizen sign-off", done: true },
    ],
  },
  {
    id: "CIV-4809",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    domain: "civic_sense_hygiene",
    category: "open_urination_defecation_spot",
    categoryLabel: "Open Urination / Missing Toilet Gap",
    status: "acknowledged",
    severity: "high",
    priorityScore: 74,
    lat: 28.5630,
    lng: 77.2155,
    mapX: 74,
    mapY: 71,
    address: "Auto Stand Perimeter Wall, Metro Exit 3",
    landmark: "Beside Metro Exit 3",
    nearSensitiveSite: null,
    citizenDescription: "Strong odor and unsanitary corner behind auto stand; nearest functional public toilet is over 900m away.",
    aiSummary: "Hotspot sanitation & infrastructure gap (no individuals targeted). Recommends high-pressure wash and SBM-U modular toilet survey.",
    aiConfidence: 0.89,
    naqiAtCapture: 329,
    grapStageAtCapture: 2,
    authority: "MCD SBM-U Public Toilet Cell",
    slaTargetHours: 48,
    slaHoursRemaining: 29.5,
    slaBreached: false,
    confirmations: 5,
    isGvpHotspot: false,
    facesBlurred: 3,
    platesBlurred: 2,
    createdAt: "2026-11-29T19:45:00+05:30",
    timeline: [
      { step: "Submitted", timestamp: "Yesterday 07:45 PM", detail: "3 faces & 2 plates auto-blurred (anti-vigilante hotspot mode)", done: true },
      { step: "AI Triage", timestamp: "Yesterday 07:45 PM", detail: "Sanitation Infrastructure Gap (89% conf.)", done: true },
      { step: "Acknowledged", timestamp: "Today 09:15 AM", detail: "Ward SBM-U cell scheduled deep sanitization + site audit", done: true },
    ],
  },
  {
    id: "CIV-4798",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    domain: "environment_climate",
    category: "tree_root_concretization",
    categoryLabel: "Concrete Choking Tree Base",
    status: "routed",
    severity: "medium",
    priorityScore: 54,
    lat: 28.5702,
    lng: 77.2121,
    mapX: 52,
    mapY: 22,
    address: "Green Avenue Footpath, Sector 12",
    landmark: "Opposite Community Park North Gate",
    nearSensitiveSite: "park",
    citizenDescription: "Fresh interlocking tiles laid tightly right up to 7 mature Neem tree trunks with zero soil breathing pit.",
    aiSummary: "Tree-base concretization violating NGT 6x6 ft permeable soil pit directive; accelerates urban tree death and storm runoff.",
    aiConfidence: 0.92,
    naqiAtCapture: 318,
    grapStageAtCapture: 2,
    authority: "MCD Horticulture & Tree Officer",
    slaTargetHours: 168,
    slaHoursRemaining: 140,
    slaBreached: false,
    confirmations: 3,
    isGvpHotspot: false,
    facesBlurred: 0,
    platesBlurred: 0,
    createdAt: "2026-11-29T11:00:00+05:30",
    timeline: [
      { step: "Submitted", timestamp: "Yesterday 11:00 AM", detail: "Geotagged evidence uploaded", done: true },
      { step: "AI Triage", timestamp: "Yesterday 11:00 AM", detail: "Tree Root Concretization (92% conf.)", done: true },
      { step: "Routed", timestamp: "Yesterday 11:02 AM", detail: "Assigned to Municipal Tree Officer", done: true },
    ],
  },
];

export function getNaqiBandMeta(naqi: number) {
  if (naqi <= 50)
    return {
      label: "Good",
      color: "#15803D",
      bg: "#ECF7F0",
      border: "#BBF7D0",
      summary: "Clean air. Safe for outdoor activity and cross-ventilation.",
      actions: [
        "Open windows for natural indoor air exchange.",
        "Keep zero leaf-burning and 4-stream waste sorting steady.",
        "Report early road dust or garbage piles before they turn into dumps.",
      ],
    };
  if (naqi <= 100)
    return {
      label: "Satisfactory",
      color: "#4D7C0F",
      bg: "#F3F8E8",
      border: "#D9F99D",
      summary: "Acceptable air; mild discomfort possible for very sensitive lungs.",
      actions: [
        "Cross-ventilate indoors during breezy midday hours.",
        "Keep vehicle PUC current and check tire pressure.",
        "Check your colony's 4-stream waste segregation compliance.",
      ],
    };
  if (naqi <= 200)
    return {
      label: "Moderate",
      color: "#B45309",
      bg: "#FEF7EC",
      border: "#FDE68A",
      summary: "PM2.5 is often 3 to 6x the WHO 2021 safe guideline. Sensitive groups should pace outdoor workouts.",
      actions: [
        "Asthma, elderly, and children carry a snug N95 along heavy traffic corridors.",
        "Report uncovered construction sand or unpaved road dust early.",
        "Avoid burning garden trimmings; compost dry leaves instead.",
      ],
    };
  if (naqi <= 300)
    return {
      label: "Poor",
      color: "#C2410C",
      bg: "#FFF3EB",
      border: "#FDBA74",
      summary: "GRAP Stage I threshold. Breathing discomfort on prolonged exposure for most people.",
      actions: [
        "Wear a properly sealed N95 / FFP2 mask outdoors (cloth and surgical masks leak PM2.5).",
        "Keep windows shut during 6–10 AM and evening smog; ventilate briefly around 1–4 PM.",
        "Report any open garbage burning or uncovered construction site immediately (GRAP I ban).",
      ],
    };
  if (naqi <= 400)
    return {
      label: "Very Poor",
      color: "#B91C1C",
      bg: "#FCEEEE",
      border: "#FCA5A5",
      summary: "GRAP Stage II active. Prolonged exposure drives respiratory illness; protect indoor air actively.",
      actions: [
        "Run a HEPA purifier or ₹2,500–₹4,000 DIY Corsi-Rosenthal box in bedrooms; wet-mop instead of dry sweeping.",
        "Skip outdoor jogging and keep children/elderly indoors with a tight N95 for essential commutes.",
        "Report open burning, non-essential DG sets, and un-watered C&D sites (2–6h priority SLA).",
      ],
    };
  return {
    label: "Severe",
    color: "#7F1D1D",
    bg: "#FBE8E8",
    border: "#F87171",
    summary: "GRAP Stage III / IV public health emergency. Affects healthy adults and seriously impacts vulnerable groups.",
    actions: [
      "Create one sealed 'Clean Air Room' with continuous HEPA / Corsi-Rosenthal filtration.",
      "Zero outdoor exertion; use tight N95/N99 only for unavoidable travel and follow school/WFH advisories.",
      "Report banned C&D work and open fires immediately; donate spare N95s to colony guards and SafaiMitras.",
    ],
  };
}

// ---------------------------------------------------------------------------
// 6-STAGE MUNICIPAL WASTE & E-WASTE RECYCLING PROCESS
// (1. Pick Up -> 2. Receiving -> 3. Sortation -> 4. Hazard Removal -> 5. Processing -> 6. Settlement and Reporting)
// ---------------------------------------------------------------------------

export type WasteStageNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface WasteStageSpec {
  step: WasteStageNumber;
  key:
    | "pick_up"
    | "receiving"
    | "sortation"
    | "hazard_removal"
    | "processing"
    | "settlement_reporting";
  title: string;
  shortTitle: string;
  subtitle: string;
  checklist: string[];
  actionLabel: string;
}

export const WASTE_RECYCLING_STAGES: WasteStageSpec[] = [
  {
    step: 1,
    key: "pick_up",
    title: "Pick Up",
    shortTitle: "Pick Up",
    subtitle: "GPS-tracked tipper or e-waste van collects from ward site, office, or GVP.",
    checklist: [
      "Confirm GPS coordinates and vehicle ID dispatched to pickup point",
      "Load sealed e-waste / 4-stream segregated waste without mixing",
      "Issue digital pickup manifest and capture departure photo",
    ],
    actionLabel: "Confirm pickup & move to Receiving",
  },
  {
    step: 2,
    key: "receiving",
    title: "Receiving",
    shortTitle: "Receiving",
    subtitle: "Weighbridge intake and batch inspection at the Ward MRF or Authorized Recycling Center.",
    checklist: [
      "Record gross intake weight (kg) on calibrated facility weighbridge",
      "Verify pickup manifest against source ward and linked citizen case",
      "Assign QR batch tag and bay slot inside receiving warehouse",
    ],
    actionLabel: "Log receiving weight & move to Sortation",
  },
  {
    step: 3,
    key: "sortation",
    title: "Sortation",
    shortTitle: "Sortation",
    subtitle: "Separate SWM 2026 streams and e-waste asset classes (IT hardware, plastics, metals, organic).",
    checklist: [
      "Segregate wet organic, dry recyclables, e-waste electronics, and special-care streams",
      "Log sorted stream weights (kg) to prevent contamination of recoverable material",
      "Tag reusable electronics and clean recyclable bales separately",
    ],
    actionLabel: "Verify sortation & move to Hazard Removal",
  },
  {
    step: 4,
    key: "hazard_removal",
    title: "Hazard Removal",
    shortTitle: "Hazard Removal",
    subtitle: "Safe depollution and isolation of toxic components before shredding or processing.",
    checklist: [
      "Extract lithium-ion batteries, lead-acid UPS cells, mercury CFLs, and toxic capacitors",
      "Isolate biomedical/sanitary waste and sharp glass in sealed safety drums",
      "Verify SafaiMitra PPE gear and zero open-burning or acid-leaching compliance",
    ],
    actionLabel: "Sign off hazard removal & start Processing",
  },
  {
    step: 5,
    key: "processing",
    title: "Processing",
    shortTitle: "Processing",
    subtitle: "Certified dismantling, mechanical shredding, dry baling, and wet-waste composting.",
    checklist: [
      "Run conveyor dismantling / controlled shredding for metals, copper, and clean polymers",
      "Transfer wet organic stream to ward compost pits or bio-CNG digester",
      "Record net recovered material percentage and zero-landfill residue tally",
    ],
    actionLabel: "Complete processing & generate Settlement Report",
  },
  {
    step: 6,
    key: "settlement_reporting",
    title: "Settlement and Reporting",
    shortTitle: "Settlement & Report",
    subtitle: "Issue recycling certificate, EPR / municipal ledger settlement in INR, and CPCB compliance report.",
    checklist: [
      "Calculate material recovery settlement value (INR) and CO2e emissions avoided",
      "Generate CPCB / E-Waste Rules 2022 & SWM 2026 compliance certificate",
      "Close linked citizen report with verified diversion proof",
    ],
    actionLabel: "Cycle complete — Download Settlement Report",
  },
];

export interface WasteStageLog {
  stage: WasteStageNumber;
  title: string;
  timestamp: string;
  operator: string;
  note: string;
  completed: boolean;
}

export interface WasteBatch {
  batchId: string;
  cityId: string;
  ward: string;
  linkedReportId?: string;
  title: string;
  wasteType: "e_waste" | "municipal_solid" | "hazardous_special" | "cd_rubble";
  sourceLocation: string;
  vehicleId: string;
  facilityName: string;
  currentStage: WasteStageNumber;
  weightKg: number;
  sortedBreakdown: {
    wetKg: number;
    dryKg: number;
    eWasteKg: number;
    hazardousKg: number;
  };
  hazardsIsolated: string[];
  recoveryRatePct: number;
  settlementValueInr: number;
  co2SavedKg: number;
  createdAt: string;
  stageLogs: WasteStageLog[];
}

export const SEEDED_WASTE_BATCHES: WasteBatch[] = [
  {
    batchId: "EW-42-089",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    title: "Sector 12 Market & Office E-Waste Collection",
    wasteType: "e_waste",
    sourceLocation: "Commercial Complex & RWA Office Hub, Sector 12",
    vehicleId: "DL-1G-EW-402 (GPS Electric Van)",
    facilityName: "Okhla Authorized E-Waste & MRF Facility",
    currentStage: 3,
    weightKg: 420,
    sortedBreakdown: {
      wetKg: 0,
      dryKg: 95,
      eWasteKg: 298,
      hazardousKg: 27,
    },
    hazardsIsolated: [
      "Lithium-ion laptop & UPS batteries (18 units)",
      "Mercury CFL & fluorescent tubes (14 units)",
      "CRT monitor leaded glass & toner cartridges (6 units)",
    ],
    recoveryRatePct: 91,
    settlementValueInr: 24600,
    co2SavedKg: 615,
    createdAt: "2026-11-30T07:30:00+05:30",
    stageLogs: [
      {
        stage: 1,
        title: "Pick Up",
        timestamp: "07:35 AM",
        operator: "Ramesh Kumar (Driver)",
        note: "Collected sealed e-waste pallets from Sector 12 offices & RWA drop-off bay.",
        completed: true,
      },
      {
        stage: 2,
        title: "Receiving",
        timestamp: "08:20 AM",
        operator: "Okhla MRF Weighbridge",
        note: "Logged 420 kg gross intake weight; QR batch tag EW-42-089 issued.",
        completed: true,
      },
      {
        stage: 3,
        title: "Sortation",
        timestamp: "09:10 AM",
        operator: "Sortation Bay 2",
        note: "Segregated 298 kg IT/electronics, 95 kg clean packaging, and 27 kg flagged hazardous units.",
        completed: false,
      },
    ],
  },
  {
    batchId: "WM-42-104",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    linkedReportId: "CIV-4814",
    title: "Subzi Mandi Corner GVP Clearance Batch",
    wasteType: "municipal_solid",
    sourceLocation: "Subzi Mandi Corner, Block C (GVP-42-07)",
    vehicleId: "DL-1M-SW-118 (4-Stream Partitioned Tipper)",
    facilityName: "South Zone Ward 42 MRF & Compost Hub",
    currentStage: 1,
    weightKg: 680,
    sortedBreakdown: {
      wetKg: 390,
      dryKg: 215,
      eWasteKg: 35,
      hazardousKg: 40,
    },
    hazardsIsolated: [
      "Broken glass & sanitary waste bundles (24 kg)",
      "Discarded household dry cells & aerosol cans (16 kg)",
    ],
    recoveryRatePct: 84,
    settlementValueInr: 6850,
    co2SavedKg: 410,
    createdAt: "2026-11-30T09:05:00+05:30",
    stageLogs: [
      {
        stage: 1,
        title: "Pick Up",
        timestamp: "09:05 AM",
        operator: "Meera Deshmukh",
        note: "Dispatched 4-stream tipper DL-1M-SW-118 to Subzi Mandi Corner GVP.",
        completed: false,
      },
    ],
  },
  {
    batchId: "EW-42-084",
    cityId: "delhi-south",
    ward: "South Zone, Ward 42",
    title: "Ward 42 Electronics & Battery Drive Batch",
    wasteType: "e_waste",
    sourceLocation: "R K Puram Ward Office & School E-Waste Drive",
    vehicleId: "DL-1G-EW-402 (GPS Electric Van)",
    facilityName: "Okhla Authorized E-Waste & MRF Facility",
    currentStage: 6,
    weightKg: 315,
    sortedBreakdown: {
      wetKg: 0,
      dryKg: 58,
      eWasteKg: 238,
      hazardousKg: 19,
    },
    hazardsIsolated: [
      "Swollen lithium battery packs (11 units) sealed in fire-safe drum",
      "Leaded PCB solder capacitors & mercury switches (8 kg)",
    ],
    recoveryRatePct: 94,
    settlementValueInr: 18450,
    co2SavedKg: 492,
    createdAt: "2026-11-29T10:15:00+05:30",
    stageLogs: [
      { stage: 1, title: "Pick Up", timestamp: "Yesterday 10:15 AM", operator: "Ramesh Kumar", note: "Collected from Ward 42 School & RWA drop-off center.", completed: true },
      { stage: 2, title: "Receiving", timestamp: "Yesterday 11:05 AM", operator: "Okhla MRF Desk", note: "Verified 315 kg gross intake at receiving dock.", completed: true },
      { stage: 3, title: "Sortation", timestamp: "Yesterday 12:30 PM", operator: "Sortation Bay 1", note: "Separated 238 kg electronics, 58 kg dry recyclables, 19 kg hazmat.", completed: true },
      { stage: 4, title: "Hazard Removal", timestamp: "Yesterday 02:15 PM", operator: "Depollution Unit", note: "Extracted all 11 lithium packs & mercury switches with PPE clearance.", completed: true },
      { stage: 5, title: "Processing", timestamp: "Yesterday 04:40 PM", operator: "Recovery Line A", note: "Dismantled copper, aluminium & ABS plastics at 94% recovery.", completed: true },
      { stage: 6, title: "Settlement and Reporting", timestamp: "Today 08:00 AM", operator: "Meera Deshmukh", note: "EPR settlement ₹18,450 logged; CPCB Form-6 compliance report ready.", completed: true },
    ],
  },
];

