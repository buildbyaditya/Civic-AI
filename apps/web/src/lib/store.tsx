"use client";

import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import Dexie, { type Table } from "dexie";
import {
  CITY_AQI_PROFILES,
  SEEDED_REPORTS,
  SEEDED_WASTE_BATCHES,
  WASTE_RECYCLING_STAGES,
  type CityAqiProfile,
  type CivicReport,
  type ReportStatus,
  type WasteBatch,
  type WasteStageNumber,
} from "@/data/civic-data";

export type UserRole = "citizen" | "municipality" | "admin";

export interface AuthSession {
  role: UserRole;
  name: string;
  title: string;
  identifier: string;
  wardScope: string;
  signedInAt: string;
}

export interface GovernancePolicy {
  burningGrapSlaHours: number;
  wasteGvpSlaHours: number;
  potholeSlaHours: number;
  waterDrainageSlaHours: number;
  aiAutoApproveConfidence: number;
  enforcePiiRedaction: boolean;
  antiVigilantismMode: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  action: string;
  target: string;
}

export interface OfflineDraft {
  clientDraftId: string;
  cityId: string;
  domain: CivicReport["domain"];
  category: string;
  categoryLabel: string;
  severity: CivicReport["severity"];
  lat: number;
  lng: number;
  address: string;
  landmark: string;
  citizenDescription: string;
  photoDataUrl?: string;
  capturedAt: string;
  syncStatus: "pending" | "syncing" | "failed";
  retryCount: number;
}

export interface ActionChecklistRecord {
  id: string;
  completed: boolean;
  updatedAt: string;
}

export interface BrowserApiKeySettings {
  id: "default";
  civicAiApiKey: string;
  googleMapsJsKey: string;
  googleMapsServerKey: string;
  googleMapsMapId: string;
  updatedAt: string;
}

const EMPTY_API_KEYS: BrowserApiKeySettings = {
  id: "default",
  civicAiApiKey: "",
  googleMapsJsKey: "",
  googleMapsServerKey: "",
  googleMapsMapId: "DEMO_MAP_ID",
  updatedAt: "",
};

const POLICY_FIELD_LABELS: Record<keyof GovernancePolicy, string> = {
  burningGrapSlaHours: "Open burning SLA",
  wasteGvpSlaHours: "Waste & GVP SLA",
  potholeSlaHours: "Road repair SLA",
  waterDrainageSlaHours: "Water & drainage SLA",
  aiAutoApproveConfidence: "Human review threshold",
  enforcePiiRedaction: "Face & plate blur policy",
  antiVigilantismMode: "Anti-vigilantism safeguard",
};

class CivicAIDB extends Dexie {
  reports!: Table<CivicReport, string>;
  offlineDrafts!: Table<OfflineDraft, string>;
  actionProgress!: Table<ActionChecklistRecord, string>;
  apiKeys!: Table<BrowserApiKeySettings, string>;
  wasteBatches!: Table<WasteBatch, string>;

  constructor() {
    super("CivicAIPwaDB_v2");
    this.version(1).stores({
      reports: "id, cityId, domain, status, severity, createdAt",
      offlineDrafts: "clientDraftId, syncStatus, capturedAt",
      actionProgress: "id",
    });
    this.version(2).stores({
      reports: "id, cityId, domain, status, severity, createdAt",
      offlineDrafts: "clientDraftId, syncStatus, capturedAt",
      actionProgress: "id",
      apiKeys: "id",
    });
    this.version(3).stores({
      reports: "id, cityId, domain, status, severity, createdAt",
      offlineDrafts: "clientDraftId, syncStatus, capturedAt",
      actionProgress: "id",
      apiKeys: "id",
      wasteBatches: "batchId, cityId, currentStage, createdAt",
    });
  }
}

let dbInstance: CivicAIDB | null = null;
function getDb(): CivicAIDB | null {
  if (typeof window === "undefined") return null;
  if (!dbInstance) dbInstance = new CivicAIDB();
  return dbInstance;
}

const DEFAULT_POLICY: GovernancePolicy = {
  burningGrapSlaHours: 4,
  wasteGvpSlaHours: 12,
  potholeSlaHours: 48,
  waterDrainageSlaHours: 12,
  aiAutoApproveConfidence: 0.75,
  enforcePiiRedaction: true,
  antiVigilantismMode: true,
};

const INITIAL_AUDIT: AuditEntry[] = [
  {
    id: "AUD-901",
    timestamp: "09:05 AM",
    actor: "Meera Deshmukh",
    role: "municipality",
    action: "Dispatched Ward 42 sanitation tanker to CIV-4821",
    target: "CIV-4821",
  },
  {
    id: "AUD-900",
    timestamp: "08:15 AM",
    actor: "Privacy Moderation Service",
    role: "admin",
    action: "Auto-blurred 1 bystander face and stripped camera metadata",
    target: "CIV-4821",
  },
  {
    id: "AUD-899",
    timestamp: "07:41 AM",
    actor: "Civic AI Verifier",
    role: "municipality",
    action: "Confirmed before/after cleanup match (96% confidence)",
    target: "CIV-4814",
  },
];

export const DEMO_PROFILES: Record<UserRole, Omit<AuthSession, "signedInAt">> = {
  citizen: {
    role: "citizen",
    name: "Aarav Sharma",
    title: "Verified Resident",
    identifier: "+91 98XXX-XX412",
    wardScope: "South Zone, Ward 42",
  },
  municipality: {
    role: "municipality",
    name: "Meera Deshmukh",
    title: "Ward Sanitation, Water & Clean-Air Officer (MCD)",
    identifier: "MCD-W42-OFF-108",
    wardScope: "South Zone, Ward 42",
  },
  admin: {
    role: "admin",
    name: "Aditya Verma",
    title: "State Civic Platform Administrator",
    identifier: "ADMIN-DEL-001",
    wardScope: "All Pilot Cities (4 ULBs)",
  },
};

interface CivicContextValue {
  session: AuthSession | null;
  signInAsRole: (role: UserRole, customName?: string, customIdentifier?: string) => void;
  signOut: () => void;
  locale: "en" | "hi";
  setLocale: (l: "en" | "hi") => void;
  selectedCity: CityAqiProfile;
  setSelectedCityId: (id: string) => void;
  cities: CityAqiProfile[];
  reports: CivicReport[];
  wasteBatches: WasteBatch[];
  offlineDrafts: OfflineDraft[];
  completedActions: Record<string, boolean>;
  policy: GovernancePolicy;
  updatePolicy: (patch: Partial<GovernancePolicy>) => void;
  auditLogs: AuditEntry[];
  apiKeys: BrowserApiKeySettings;
  apiKeysLoaded: boolean;
  saveApiKeys: (patch: Partial<Omit<BrowserApiKeySettings, "id" | "updatedAt">>) => Promise<void>;
  clearApiKeys: () => Promise<void>;
  getAuthHeaders: () => Record<string, string>;
  isOnline: boolean;
  simulateOffline: boolean;
  setSimulateOffline: (v: boolean) => void;
  addReport: (report: CivicReport) => Promise<void>;
  saveOfflineDraft: (draft: OfflineDraft) => Promise<void>;
  syncOfflineDrafts: () => Promise<number>;
  confirmReport: (id: string) => Promise<void>;
  updateReportStatus: (
    id: string,
    status: ReportStatus,
    note: string,
    resolutionNote?: string
  ) => Promise<void>;
  toggleActionItem: (actionId: string) => Promise<void>;
  advanceWasteBatchStage: (batchId: string, operatorNote?: string) => Promise<void>;
  createWasteBatchFromReport: (report: CivicReport) => Promise<WasteBatch>;
  createNewWastePickup: (input: {
    title: string;
    wasteType: WasteBatch["wasteType"];
    sourceLocation: string;
    weightKg: number;
    vehicleId: string;
  }) => Promise<WasteBatch>;
}

const CivicContext = createContext<CivicContextValue | null>(null);
const SESSION_KEY = "civic_ai_role_session_v1";

export function CivicProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [locale, setLocale] = useState<"en" | "hi">("en");
  const [selectedCityId, setSelectedCityId] = useState<string>(CITY_AQI_PROFILES[0].id);
  const [reports, setReports] = useState<CivicReport[]>(SEEDED_REPORTS);
  const [wasteBatches, setWasteBatches] = useState<WasteBatch[]>(SEEDED_WASTE_BATCHES);
  const [offlineDrafts, setOfflineDrafts] = useState<OfflineDraft[]>([]);
  const [completedActions, setCompletedActions] = useState<Record<string, boolean>>({});
  const [policy, setPolicy] = useState<GovernancePolicy>(DEFAULT_POLICY);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>(INITIAL_AUDIT);
  const [apiKeys, setApiKeys] = useState<BrowserApiKeySettings>(EMPTY_API_KEYS);
  const [apiKeysLoaded, setApiKeysLoaded] = useState(false);
  const [navigatorOnline, setNavigatorOnline] = useState<boolean>(true);
  const [simulateOffline, setSimulateOffline] = useState<boolean>(false);

  const isOnline = navigatorOnline && !simulateOffline;

  const selectedCity = useMemo(
    () => CITY_AQI_PROFILES.find((c) => c.id === selectedCityId) ?? CITY_AQI_PROFILES[0],
    [selectedCityId]
  );

  const appendAudit = useCallback((actor: string, role: UserRole, action: string, target: string) => {
    const entry: AuditEntry = {
      id: `AUD-${Math.floor(910 + Math.random() * 900)}`,
      timestamp: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      actor,
      role,
      action,
      target,
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 40));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(SESSION_KEY);
      if (saved) {
        setSession(JSON.parse(saved) as AuthSession);
      } else {
        setSession({
          ...DEMO_PROFILES.citizen,
          signedInAt: new Date().toISOString(),
        });
      }
    } catch {
      setSession({
        ...DEMO_PROFILES.citizen,
        signedInAt: new Date().toISOString(),
      });
    }
  }, []);

  const signInAsRole = useCallback(
    (role: UserRole, customName?: string, customIdentifier?: string) => {
      const base = DEMO_PROFILES[role];
      const next: AuthSession = {
        ...base,
        name: customName?.trim() || base.name,
        identifier: customIdentifier?.trim() || base.identifier,
        signedInAt: new Date().toISOString(),
      };
      setSession(next);
      try {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      appendAudit(next.name, role, `Signed into ${role} workspace`, next.wardScope);
    },
    [appendAudit]
  );

  const signOut = useCallback(() => {
    setSession(null);
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const updatePolicy = useCallback(
    (patch: Partial<GovernancePolicy>) => {
      setPolicy((prev) => ({ ...prev, ...patch }));
      const humanLabels = (Object.keys(patch) as (keyof GovernancePolicy)[]).map(
        (k) => POLICY_FIELD_LABELS[k] ?? "Policy setting"
      );
      appendAudit(
        session?.name ?? "Admin",
        "admin",
        `Updated ${humanLabels.join(", ")}`,
        "City SLA Policy"
      );
    },
    [appendAudit, session?.name]
  );

  // Hydrate reports, drafts, checklists, AND browser-saved API keys from Dexie IndexedDB
  useEffect(() => {
    const db = getDb();
    if (!db) return;
    let cancelled = false;
    (async () => {
      try {
        // Ensure new water & drainage seeded reports are available alongside existing ones
        for (const seed of SEEDED_REPORTS) {
          const exists = await db.reports.get(seed.id).catch(() => undefined);
          if (!exists) {
            await db.reports.put(seed).catch(() => undefined);
          }
        }
        for (const wb of SEEDED_WASTE_BATCHES) {
          const exists = await db.wasteBatches.get(wb.batchId).catch(() => undefined);
          if (!exists) {
            await db.wasteBatches.put(wb).catch(() => undefined);
          }
        }
        const [allReports, allDrafts, allActions, savedKeys, allBatches] = await Promise.all([
          db.reports.orderBy("createdAt").reverse().toArray(),
          db.offlineDrafts.orderBy("capturedAt").reverse().toArray(),
          db.actionProgress.toArray(),
          db.apiKeys.get("default").catch(() => undefined),
          db.wasteBatches.orderBy("createdAt").reverse().toArray().catch(() => SEEDED_WASTE_BATCHES),
        ]);
        if (!cancelled) {
          setReports(allReports.length ? allReports : SEEDED_REPORTS);
          setWasteBatches(allBatches.length ? allBatches : SEEDED_WASTE_BATCHES);
          setOfflineDrafts(allDrafts);
          const map: Record<string, boolean> = {};
          allActions.forEach((a) => {
            map[a.id] = a.completed;
          });
          setCompletedActions(map);
          if (savedKeys) {
            setApiKeys({
              ...EMPTY_API_KEYS,
              ...savedKeys,
            });
          }
          setApiKeysLoaded(true);
        }
      } catch {
        if (!cancelled) setApiKeysLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveApiKeys = useCallback(
    async (patch: Partial<Omit<BrowserApiKeySettings, "id" | "updatedAt">>) => {
      const next: BrowserApiKeySettings = {
        ...apiKeys,
        ...patch,
        id: "default",
        civicAiApiKey: (patch.civicAiApiKey ?? apiKeys.civicAiApiKey).trim(),
        googleMapsJsKey: (patch.googleMapsJsKey ?? apiKeys.googleMapsJsKey).trim(),
        googleMapsServerKey: (patch.googleMapsServerKey ?? apiKeys.googleMapsServerKey).trim(),
        googleMapsMapId: (patch.googleMapsMapId ?? apiKeys.googleMapsMapId).trim() || "DEMO_MAP_ID",
        updatedAt: new Date().toISOString(),
      };
      setApiKeys(next);
      const db = getDb();
      if (db) {
        await db.apiKeys.put(next).catch(() => undefined);
      }
      appendAudit(
        session?.name ?? "User",
        session?.role ?? "citizen",
        "Saved API keys locally in browser storage",
        "Settings"
      );
    },
    [apiKeys, appendAudit, session]
  );

  const clearApiKeys = useCallback(async () => {
    setApiKeys(EMPTY_API_KEYS);
    const db = getDb();
    if (db) {
      await db.apiKeys.delete("default").catch(() => undefined);
    }
    appendAudit(
      session?.name ?? "User",
      session?.role ?? "citizen",
      "Cleared saved API keys from browser storage",
      "Settings"
    );
  }, [appendAudit, session]);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (apiKeys.civicAiApiKey) {
      headers["x-civic-ai-key"] = apiKeys.civicAiApiKey;
    }
    const mapsKey = apiKeys.googleMapsServerKey || apiKeys.googleMapsJsKey;
    if (mapsKey) {
      headers["x-civic-maps-key"] = mapsKey;
    }
    return headers;
  }, [apiKeys.civicAiApiKey, apiKeys.googleMapsJsKey, apiKeys.googleMapsServerKey]);

  const addReport = useCallback(
    async (report: CivicReport) => {
      setReports((prev) => [report, ...prev]);
      const db = getDb();
      if (db) await db.reports.put(report).catch(() => undefined);
      appendAudit(
        session?.name ?? "Citizen",
        session?.role ?? "citizen",
        `Submitted report (${report.categoryLabel})`,
        report.id
      );
    },
    [appendAudit, session]
  );

  const saveOfflineDraft = useCallback(async (draft: OfflineDraft) => {
    setOfflineDrafts((prev) => [draft, ...prev]);
    const db = getDb();
    if (db) await db.offlineDrafts.put(draft).catch(() => undefined);
  }, []);

  const syncOfflineDrafts = useCallback(async () => {
    const db = getDb();
    const pending = offlineDrafts.filter((d) => d.syncStatus !== "syncing");
    if (pending.length === 0) return 0;

    let synced = 0;
    for (const draft of pending) {
      const city = CITY_AQI_PROFILES.find((c) => c.id === draft.cityId) ?? CITY_AQI_PROFILES[0];
      const newReport: CivicReport = {
        id: `CIV-${Math.floor(4900 + Math.random() * 900)}`,
        cityId: draft.cityId,
        ward: city.ward,
        domain: draft.domain,
        category: draft.category,
        categoryLabel: draft.categoryLabel,
        status: "routed",
        severity: draft.severity,
        priorityScore: draft.severity === "critical" ? 91 : draft.severity === "high" ? 78 : 58,
        lat: draft.lat,
        lng: draft.lng,
        mapX: Math.round(18 + Math.random() * 64),
        mapY: Math.round(20 + Math.random() * 58),
        address: draft.address || city.ward,
        landmark: draft.landmark || "Offline field capture",
        citizenDescription: draft.citizenDescription,
        aiSummary: `Synced from offline queue. ${draft.citizenDescription}`,
        aiConfidence: 0.92,
        naqiAtCapture: city.naqi,
        grapStageAtCapture: city.grapStage,
        authority: `${city.municipalDirectory.ulbName} / Ward Cell`,
        slaTargetHours:
          draft.domain === "air_quality_emissions" && city.grapStage > 0
            ? policy.burningGrapSlaHours
            : draft.domain === "water_drainage"
            ? policy.waterDrainageSlaHours
            : policy.wasteGvpSlaHours,
        slaHoursRemaining:
          draft.domain === "air_quality_emissions" && city.grapStage > 0
            ? policy.burningGrapSlaHours
            : draft.domain === "water_drainage"
            ? policy.waterDrainageSlaHours
            : policy.wasteGvpSlaHours,
        slaBreached: false,
        confirmations: 1,
        isGvpHotspot: draft.category === "uncollected_garbage_gvp",
        facesBlurred: 1,
        platesBlurred: 0,
        photoDataUrl: draft.photoDataUrl,
        createdAt: new Date().toISOString(),
        timeline: [
          { step: "Captured Offline", timestamp: "Offline Queue", detail: "Saved locally on device with camera metadata removed", done: true },
          { step: "Synced Online", timestamp: "Just now", detail: "Uploaded safely to municipal queue", done: true },
          { step: "Routed", timestamp: "Just now", detail: `Assigned to ${city.municipalDirectory.wardOffice}`, done: true },
        ],
      };

      await addReport(newReport);
      if (db) await db.offlineDrafts.delete(draft.clientDraftId).catch(() => undefined);
      synced += 1;
    }
    setOfflineDrafts([]);
    return synced;
  }, [offlineDrafts, addReport, policy]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setNavigatorOnline(navigator.onLine);
    const onOnline = () => setNavigatorOnline(true);
    const onOffline = () => setNavigatorOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const confirmReport = useCallback(async (id: string) => {
    setReports((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, confirmations: r.confirmations + 1, priorityScore: Math.min(100, r.priorityScore + 2) }
          : r
      )
    );
    const db = getDb();
    if (db) {
      const found = await db.reports.get(id).catch(() => undefined);
      if (found) {
        await db.reports
          .put({ ...found, confirmations: found.confirmations + 1, priorityScore: Math.min(100, found.priorityScore + 2) })
          .catch(() => undefined);
      }
    }
  }, []);

  const updateReportStatus = useCallback(
    async (id: string, status: ReportStatus, note: string, resolutionNote?: string) => {
      const nowStr = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      const labelMap: Record<ReportStatus, string> = {
        submitted: "Submitted",
        ai_reviewed: "Civic AI Reviewed",
        routed: "Routed",
        acknowledged: "Acknowledged",
        in_progress: "Crew Dispatched",
        resolved: "Resolved",
        verified_closed: "Verified & Closed",
        escalated: "Escalated",
      };

      setReports((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          const updated: CivicReport = {
            ...r,
            status,
            resolutionVerificationNote: resolutionNote ?? r.resolutionVerificationNote,
            slaBreached: status === "resolved" || status === "verified_closed" ? false : r.slaBreached,
            timeline: [...r.timeline, { step: labelMap[status], timestamp: nowStr, detail: note, done: true }],
          };
          const db = getDb();
          if (db) db.reports.put(updated).catch(() => undefined);
          return updated;
        })
      );

      appendAudit(
        session?.name ?? "Officer",
        session?.role ?? "municipality",
        `${labelMap[status]}: ${note}`,
        id
      );
    },
    [appendAudit, session]
  );

  const toggleActionItem = useCallback(async (actionId: string) => {
    setCompletedActions((prev) => {
      const nextVal = !prev[actionId];
      const db = getDb();
      if (db) {
        db.actionProgress
          .put({ id: actionId, completed: nextVal, updatedAt: new Date().toISOString() })
          .catch(() => undefined);
      }
      return { ...prev, [actionId]: nextVal };
    });
  }, []);

  const advanceWasteBatchStage = useCallback(
    async (batchId: string, operatorNote?: string) => {
      const nowStr = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      const actor = session?.name ?? "Ward Officer";

      setWasteBatches((prev) =>
        prev.map((b) => {
          if (b.batchId !== batchId) return b;
          const curSpec = WASTE_RECYCLING_STAGES.find((s) => s.step === b.currentStage);
          const completedLogs = b.stageLogs.map((l) =>
            l.stage === b.currentStage
              ? {
                  ...l,
                  completed: true,
                  timestamp: nowStr,
                  operator: actor,
                  note: operatorNote?.trim() || l.note,
                }
              : l
          );

          if (b.currentStage >= 6) {
            const finalized: WasteBatch = { ...b, stageLogs: completedLogs };
            const db = getDb();
            if (db) db.wasteBatches.put(finalized).catch(() => undefined);
            return finalized;
          }

          const nextStage = (b.currentStage + 1) as WasteStageNumber;
          const nextSpec = WASTE_RECYCLING_STAGES.find((s) => s.step === nextStage);
          const updated: WasteBatch = {
            ...b,
            currentStage: nextStage,
            stageLogs: [
              ...completedLogs,
              {
                stage: nextStage,
                title: nextSpec?.title ?? `Stage ${nextStage}`,
                timestamp: nowStr,
                operator: actor,
                note:
                  operatorNote?.trim() ||
                  (nextStage === 6
                    ? `Completed recycling & settlement (₹${b.settlementValueInr.toLocaleString("en-IN")}; ${b.recoveryRatePct}% recovered).`
                    : `Advanced from ${curSpec?.title ?? `Stage ${b.currentStage}`} to ${nextSpec?.title ?? `Stage ${nextStage}`}.`),
                completed: nextStage === 6,
              },
            ],
          };

          const db = getDb();
          if (db) db.wasteBatches.put(updated).catch(() => undefined);
          return updated;
        })
      );

      appendAudit(
        actor,
        session?.role ?? "municipality",
        `Advanced recycling batch ${batchId} to next lifecycle stage`,
        batchId
      );
    },
    [appendAudit, session]
  );

  const createWasteBatchFromReport = useCallback(
    async (report: CivicReport): Promise<WasteBatch> => {
      const existing = wasteBatches.find((b) => b.linkedReportId === report.id);
      if (existing) return existing;

      const isEwaste = report.category === "hazardous_ewaste_biomedical";
      const prefix = isEwaste ? "EW" : "WM";
      const batchId = `${prefix}-42-${Math.floor(110 + Math.random() * 880)}`;
      const nowStr = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      const weightKg = isEwaste ? 240 : 480;

      const created: WasteBatch = {
        batchId,
        cityId: report.cityId,
        ward: report.ward,
        linkedReportId: report.id,
        title: `${report.categoryLabel} — ${report.address}`,
        wasteType: isEwaste ? "e_waste" : "municipal_solid",
        sourceLocation: `${report.address} (${report.landmark})`,
        vehicleId: isEwaste ? "DL-1G-EW-402 (GPS Electric Van)" : "DL-1M-SW-118 (4-Stream Tipper)",
        facilityName: isEwaste
          ? "Okhla Authorized E-Waste & MRF Facility"
          : `${selectedCity.city} Ward MRF & Compost Hub`,
        currentStage: 1,
        weightKg,
        sortedBreakdown: isEwaste
          ? { wetKg: 0, dryKg: 45, eWasteKg: 175, hazardousKg: 20 }
          : { wetKg: 260, dryKg: 165, eWasteKg: 25, hazardousKg: 30 },
        hazardsIsolated: isEwaste
          ? ["Lithium-ion batteries & power packs", "Mercury bulbs & toxic capacitors"]
          : ["Broken glass & sanitary waste bundles", "Household dry batteries & chemical bottles"],
        recoveryRatePct: isEwaste ? 92 : 85,
        settlementValueInr: isEwaste ? 14200 : 5400,
        co2SavedKg: isEwaste ? 360 : 295,
        createdAt: new Date().toISOString(),
        stageLogs: [
          {
            stage: 1,
            title: "Pick Up",
            timestamp: nowStr,
            operator: session?.name ?? "Ward Officer",
            note: `Initiated 6-step recycling pickup from citizen case ${report.id}.`,
            completed: false,
          },
        ],
      };

      setWasteBatches((prev) => [created, ...prev]);
      const db = getDb();
      if (db) await db.wasteBatches.put(created).catch(() => undefined);
      appendAudit(
        session?.name ?? "Officer",
        session?.role ?? "municipality",
        `Created 6-step waste pickup batch ${batchId} for ${report.id}`,
        batchId
      );
      return created;
    },
    [appendAudit, selectedCity.city, session, wasteBatches]
  );

  const createNewWastePickup = useCallback(
    async (input: {
      title: string;
      wasteType: WasteBatch["wasteType"];
      sourceLocation: string;
      weightKg: number;
      vehicleId: string;
    }): Promise<WasteBatch> => {
      const isEwaste = input.wasteType === "e_waste" || input.wasteType === "hazardous_special";
      const batchId = `${isEwaste ? "EW" : "WM"}-42-${Math.floor(110 + Math.random() * 880)}`;
      const nowStr = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
      const w = Math.max(20, input.weightKg);

      const created: WasteBatch = {
        batchId,
        cityId: selectedCity.id,
        ward: selectedCity.ward,
        title: input.title.trim() || "Scheduled Ward E-Waste & Waste Pickup",
        wasteType: input.wasteType,
        sourceLocation: input.sourceLocation.trim() || selectedCity.ward,
        vehicleId: input.vehicleId.trim() || "DL-1G-EW-402 (GPS Van)",
        facilityName: isEwaste
          ? `${selectedCity.city} Authorized E-Waste & MRF Facility`
          : `${selectedCity.city} Ward MRF & Compost Hub`,
        currentStage: 1,
        weightKg: w,
        sortedBreakdown: isEwaste
          ? {
              wetKg: 0,
              dryKg: Math.round(w * 0.2),
              eWasteKg: Math.round(w * 0.72),
              hazardousKg: Math.max(1, Math.round(w * 0.08)),
            }
          : {
              wetKg: Math.round(w * 0.54),
              dryKg: Math.round(w * 0.34),
              eWasteKg: Math.round(w * 0.06),
              hazardousKg: Math.max(1, Math.round(w * 0.06)),
            },
        hazardsIsolated: isEwaste
          ? ["Lithium-ion & lead-acid batteries", "Mercury lamps & circuit capacitors"]
          : ["Sanitary & sharps sealed pack", "Dry cells & paint/chemical containers"],
        recoveryRatePct: isEwaste ? 92 : 86,
        settlementValueInr: Math.round(w * (isEwaste ? 56 : 11)),
        co2SavedKg: Math.round(w * (isEwaste ? 1.45 : 0.65)),
        createdAt: new Date().toISOString(),
        stageLogs: [
          {
            stage: 1,
            title: "Pick Up",
            timestamp: nowStr,
            operator: session?.name ?? "Ward Officer",
            note: `Dispatched ${input.vehicleId || "ward pickup van"} to ${input.sourceLocation}.`,
            completed: false,
          },
        ],
      };

      setWasteBatches((prev) => [created, ...prev]);
      const db = getDb();
      if (db) await db.wasteBatches.put(created).catch(() => undefined);
      appendAudit(
        session?.name ?? "Officer",
        session?.role ?? "municipality",
        `Scheduled new 6-step recycling pickup (${created.title})`,
        batchId
      );
      return created;
    },
    [appendAudit, selectedCity.id, selectedCity.city, selectedCity.ward, session]
  );

  return (
    <CivicContext.Provider
      value={{
        session,
        signInAsRole,
        signOut,
        locale,
        setLocale,
        selectedCity,
        setSelectedCityId,
        cities: CITY_AQI_PROFILES,
        reports,
        wasteBatches,
        offlineDrafts,
        completedActions,
        policy,
        updatePolicy,
        auditLogs,
        apiKeys,
        apiKeysLoaded,
        saveApiKeys,
        clearApiKeys,
        getAuthHeaders,
        isOnline,
        simulateOffline,
        setSimulateOffline,
        addReport,
        saveOfflineDraft,
        syncOfflineDrafts,
        confirmReport,
        updateReportStatus,
        toggleActionItem,
        advanceWasteBatchStage,
        createWasteBatchFromReport,
        createNewWastePickup,
      }}
    >
      {children}
    </CivicContext.Provider>
  );
}

export function useCivic() {
  const ctx = useContext(CivicContext);
  if (!ctx) throw new Error("useCivic must be used inside CivicProvider");
  return ctx;
}
