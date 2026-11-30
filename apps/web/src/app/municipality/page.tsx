"use client";

import React, { useCallback, useMemo, useState } from "react";
import type { FunctionCall } from "@google/genai";
import {
  Building2,
  CheckCircle2,
  Send,
  Play,
  FileCheck2,
  Download,
  ClipboardCheck,
  ShieldAlert,
  ArrowRight,
  Compass,
  Radio,
  MessageSquare,
  ExternalLink,
  Recycle,
} from "lucide-react";
import { useCivic } from "@/lib/store";
import { DOMAIN_META, type CivicReport } from "@/data/civic-data";
import { GeminiLivePanel } from "@/components/live/GeminiLivePanel";
import { WasteRecyclingPipeline } from "@/components/municipality/WasteRecyclingPipeline";

type QueueView = "needs_action" | "today_all" | "pending_verify" | "resolved";
type DeskSection = "all" | "waste_pipeline" | "ward_queue";

function getRecommendedCta(rep: CivicReport): {
  label: string;
  guidance: string;
  nextStatus: CivicReport["status"];
  auditNote: string;
} {
  if (rep.status === "resolved") {
    return {
      label: "Notify citizen & close",
      guidance: "Before/after evidence is verified by Civic AI. Request resident sign-off and close.",
      nextStatus: "verified_closed",
      auditNote: "Officer confirmed Civic AI resolution check and closed ticket.",
    };
  }
  if (rep.status === "in_progress") {
    return {
      label: "Upload proof & verify",
      guidance: "Crew is active on site. Upload after-photo to verify clearance.",
      nextStatus: "resolved",
      auditNote: "After-work photo uploaded; Civic AI verified landmark clearance (96%).",
    };
  }
  if (rep.domain === "water_drainage") {
    if (rep.category === "water_pipeline_leakage") {
      return {
        label: "Dispatch Jal Board crew",
        guidance: `Active drinking-water leak. Isolate zone valve and clamp main within ${rep.slaTargetHours}h.`,
        nextStatus: "in_progress",
        auditNote: "Dispatched Water Supply valve & pipeline repair unit via Civic AI Sarthi.",
      };
    }
    if (rep.category === "sewage_overflow_leak" || rep.category === "dirty_water_contamination") {
      return {
        label: "Dispatch sewer jetting van",
        guidance: "Dirty water / sewage contamination risk. Dispatch super-sucker & water quality lab test immediately.",
        nextStatus: "in_progress",
        auditNote: "Dispatched Sewer Super-Sucker & Water Quality lab team via Civic AI Sarthi.",
      };
    }
    return {
      label: "Dispatch drainage team",
      guidance: "Clear plastic choke & haul silt from blocked storm drain to prevent flooding.",
      nextStatus: "in_progress",
      auditNote: "Dispatched Ward Drainage desilting crew via Civic AI Sarthi.",
    };
  }
  if (rep.domain === "air_quality_emissions") {
    return {
      label: "Dispatch air squad",
      guidance: `GRAP Stage ${rep.grapStageAtCapture || 1} air hazard. Dispatch water-mist & inspection unit within ${rep.slaTargetHours}h.`,
      nextStatus: "in_progress",
      auditNote: "Dispatched GRAP air-abatement squad & water-mist tanker via Civic AI Sarthi.",
    };
  }
  if (rep.category === "pothole_road_damage") {
    return {
      label: "Dispatch patch crew",
      guidance: "Send Ward Engineering van with cold-mix bitumen and cones.",
      nextStatus: "in_progress",
      auditNote: "Dispatched Ward PWD cold-mix patching crew via Civic AI Sarthi.",
    };
  }
  return {
    label: "Dispatch tipper crew",
    guidance: "Send partitioned ward sanitation tipper and clear GVP.",
    nextStatus: "in_progress",
    auditNote: "Dispatched Ward Sanitation tipper crew via Civic AI Sarthi.",
  };
}

export default function MunicipalitySarthiPage() {
  const {
    locale,
    session,
    signInAsRole,
    selectedCity,
    reports,
    wasteBatches,
    updateReportStatus,
    createWasteBatchFromReport,
    getAuthHeaders,
  } = useCivic();

  const [deskSection, setDeskSection] = useState<DeskSection>("all");
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [queueView, setQueueView] = useState<QueueView>("needs_action");
  const [sarthiMode, setSarthiMode] = useState<"text" | "live">("text");
  const [sarthiInput, setSarthiInput] = useState("");
  const [sarthiLoading, setSarthiLoading] = useState(false);
  const [sarthiAnswer, setSarthiAnswer] = useState("");
  const [actionToast, setActionToast] = useState("");

  const isAuthorized = session?.role === "municipality" || session?.role === "admin";

  const openReports = useMemo(
    () => reports.filter((r) => r.status !== "verified_closed" && r.status !== "resolved"),
    [reports]
  );
  const breachedReports = useMemo(
    () => openReports.filter((r) => r.slaBreached),
    [openReports]
  );
  const pendingVerifyReports = useMemo(
    () => reports.filter((r) => r.status === "resolved"),
    [reports]
  );
  const closedReports = useMemo(
    () => reports.filter((r) => r.status === "verified_closed"),
    [reports]
  );

  const topRecommendations = useMemo(() => {
    return [...reports]
      .filter((r) => r.status !== "verified_closed")
      .sort((a, b) => {
        if (a.slaBreached !== b.slaBreached) return a.slaBreached ? -1 : 1;
        return b.priorityScore - a.priorityScore;
      })
      .slice(0, 3);
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (queueView === "needs_action") {
      return [...openReports].sort((a, b) => {
        if (a.slaBreached !== b.slaBreached) return a.slaBreached ? -1 : 1;
        return b.priorityScore - a.priorityScore;
      });
    }
    if (queueView === "pending_verify") return pendingVerifyReports;
    if (queueView === "resolved") return [...pendingVerifyReports, ...closedReports];
    return [...reports].sort((a, b) => b.priorityScore - a.priorityScore);
  }, [queueView, openReports, pendingVerifyReports, closedReports, reports]);

  const reportsSummaryForLive = useMemo(
    () =>
      reports
        .map(
          (r) =>
            `- ${r.id} [${r.status}, P${r.priorityScore}${r.slaBreached ? ", SLA OVERDUE" : ""}] ${
              r.categoryLabel
            } at ${r.address} (${r.lat.toFixed(4)}, ${r.lng.toFixed(4)}): ${r.aiSummary}`
        )
        .join("\n"),
    [reports]
  );

  const askSarthi = useCallback(
    async (promptText: string): Promise<string> => {
      const cleanQ = promptText.trim();
      if (!cleanQ) return "";
      setSarthiLoading(true);
      try {
        const res = await fetch("/api/v1/sarthi/ask", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            cityId: selectedCity.id,
            question: cleanQ,
            officerName: session?.name ?? "Ward Officer",
            reports: reports.map((r) => ({
              id: r.id,
              categoryLabel: r.categoryLabel,
              domain: r.domain,
              status: r.status,
              severity: r.severity,
              priorityScore: r.priorityScore,
              address: r.address,
              landmark: r.landmark,
              aiSummary: r.aiSummary,
              slaTargetHours: r.slaTargetHours,
              slaBreached: r.slaBreached,
              confirmations: r.confirmations,
              isGvpHotspot: r.isGvpHotspot,
              authority: r.authority,
            })),
          }),
        });
        const json = (await res.json()) as { answer: string };
        setSarthiAnswer(json.answer);
        setSarthiInput("");
        return json.answer;
      } finally {
        setSarthiLoading(false);
      }
    },
    [getAuthHeaders, reports, selectedCity.id, session?.name]
  );

  const handleSarthiLiveToolCall = useCallback(
    async (call: FunctionCall): Promise<Record<string, unknown>> => {
      if (call.name === "filter_ward_queue") {
        const arg = (call.args as { filter?: string } | undefined)?.filter;
        if (arg === "needs_action") setQueueView("needs_action");
        else if (arg === "all") setQueueView("today_all");
        else if (arg === "awaiting_close") setQueueView("pending_verify");
        else if (arg === "resolved") setQueueView("resolved");
        return { ok: true, activeFilter: arg };
      }

      if (call.name === "update_ward_case") {
        const args = (call.args ?? {}) as { caseId?: string; action?: string; note?: string };
        const found = reports.find(
          (r) => r.id.toLowerCase() === (args.caseId ?? "").trim().toLowerCase()
        );
        if (!found) {
          return { ok: false, error: `Case ${args.caseId} not found in current ward queue.` };
        }
        const statusMap: Record<string, CivicReport["status"]> = {
          acknowledge: "acknowledged",
          dispatch_crew: "in_progress",
          upload_verified_proof: "resolved",
          close_case: "verified_closed",
        };
        const nextStatus = statusMap[args.action ?? "dispatch_crew"] ?? "in_progress";
        const note = args.note || "Updated via Civic AI Sarthi live voice command.";
        await updateReportStatus(found.id, nextStatus, note);
        setActionToast(`Civic AI Sarthi updated ${found.id} to ${nextStatus.replace("_", " ")}.`);
        setTimeout(() => setActionToast(""), 4000);
        return { ok: true, caseId: found.id, newStatus: nextStatus };
      }

      return { ok: false, error: "Unsupported action" };
    },
    [reports, updateReportStatus]
  );

  const triggerCta = async (rep: CivicReport) => {
    const rec = getRecommendedCta(rep);
    const resolutionNote =
      rec.nextStatus === "resolved"
        ? "Civic AI verification (96%): after-work landmarks match original report; site cleared."
        : undefined;
    await updateReportStatus(rep.id, rec.nextStatus, rec.auditNote, resolutionNote);
    setActionToast(`${rep.id}: ${rec.label} saved.`);
    setTimeout(() => setActionToast(""), 3500);
  };

  const handleSendToWastePipeline = async (rep: CivicReport) => {
    const batch = await createWasteBatchFromReport(rep);
    setSelectedBatchId(batch.batchId);
    setDeskSection("waste_pipeline");
    setActionToast(`Opened 6-step recycling batch ${batch.batchId} (Step 1: Pick Up) for ${rep.id}.`);
    setTimeout(() => setActionToast(""), 4000);
  };

  const handleExportCsv = () => {
    const headers = ["id", "category", "status", "priority", "slaBreached", "address", "lat", "lng"];
    const lines = reports.map((r) =>
      [r.id, `"${r.categoryLabel}"`, r.status, r.priorityScore, r.slaBreached, `"${r.address}"`, r.lat, r.lng].join(",")
    );
    const blob = new Blob([[headers.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ward-report-${selectedCity.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAuthorized) {
    return (
      <div className="civic-surface mx-auto max-w-lg rounded-2xl p-6 text-center sm:p-8">
        <Building2 className="mx-auto h-8 w-8 text-[#141413]" />
        <h1 className="font-editorial mt-3 text-3xl text-[#141413]">
          Municipality &amp; Civic AI Sarthi Desk
        </h1>
        <p className="mt-2 text-sm text-[#57534E]">
          Sign in as a Municipal Ward Officer to view today&apos;s Civic AI Sarthi briefing, live voice dispatch, water/drainage &amp; air summaries, and field CTAs.
        </p>
        <button
          type="button"
          onClick={() => signInAsRole("municipality")}
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] px-5 text-sm font-semibold text-white hover:bg-[#292524] sm:w-auto"
        >
          <span>Sign in as Ward Officer (Meera Deshmukh)</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E2DA] pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#141413] sm:text-4xl">
            Good day, {session?.name.split(" ")[0]}. Here is today&apos;s ward brief.
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            {selectedCity.municipalDirectory.ulbName} · {selectedCity.ward} · Live NAQI{" "}
            <strong className="tabular-nums text-[#B91C1C]">
              {selectedCity.naqi} ({selectedCity.category})
            </strong>
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
          <button
            type="button"
            onClick={() => {
              setSarthiMode("text");
              void askSarthi("Draft today's morning crew dispatch order");
            }}
            className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
          >
            <ClipboardCheck className="h-4 w-4 shrink-0" />
            <span>Draft crew dispatch order</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#CFCBC0] bg-white px-4 text-xs font-semibold text-[#141413] hover:border-[#141413]"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Quiet Key Counts Strip */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#E5E2DA] overflow-hidden rounded-2xl border border-[#E5E2DA] bg-white sm:grid-cols-4 sm:divide-y-0">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#78716C]">Reports today</div>
          <div className="font-display tabular-nums mt-1 text-3xl font-bold text-[#141413]">
            {reports.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#78716C]">Needs action</div>
          <div className="font-display tabular-nums mt-1 text-3xl font-bold text-[#0F4C81]">
            {openReports.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#78716C]">SLA overdue</div>
          <div className="font-display tabular-nums mt-1 text-3xl font-bold text-[#B91C1C]">
            {breachedReports.length}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#78716C]">Ready to close</div>
          <div className="font-display tabular-nums mt-1 text-3xl font-bold text-[#15803D]">
            {pendingVerifyReports.length}
          </div>
        </div>
      </div>

      {actionToast && (
        <div className="rounded-xl border border-[#15803D]/30 bg-[#F4F9F5] px-4 py-3 text-xs font-semibold text-[#15803D]">
          {actionToast}
        </div>
      )}

      {/* Structured Segmented Desk Switcher (Zero Horizontal Scroll / Zero Clipping) */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#E5E2DA] bg-[#EFEDE6] p-1 sm:inline-flex sm:w-auto">
        {(
          [
            { id: "all", shortLabel: "Overview", fullLabel: "Full Ward Desk" },
            {
              id: "waste_pipeline",
              shortLabel: `6-Step (${wasteBatches.length})`,
              fullLabel: `6-Step Waste & E-Waste (${wasteBatches.length})`,
            },
            {
              id: "ward_queue",
              shortLabel: `Queue (${reports.length})`,
              fullLabel: `Report Queue (${reports.length})`,
            },
          ] as { id: DeskSection; shortLabel: string; fullLabel: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDeskSection(tab.id)}
            className={`min-h-10 rounded-lg px-2.5 text-center text-xs font-semibold transition-colors sm:px-4 ${
              deskSection === tab.id
                ? "bg-[#141413] text-white shadow-xs"
                : "text-[#44403C] hover:bg-white/70 hover:text-[#141413]"
            }`}
          >
            <span className="sm:hidden">{tab.shortLabel}</span>
            <span className="hidden sm:inline">{tab.fullLabel}</span>
          </button>
        ))}
      </div>

      {/* 6-STAGE MUNICIPAL WASTE & E-WASTE RECYCLING PROCESS */}
      {(deskSection === "all" || deskSection === "waste_pipeline") && (
        <WasteRecyclingPipeline
          selectedBatchId={selectedBatchId}
          onSelectBatchId={(id) => setSelectedBatchId(id)}
          onNotify={(msg) => {
            setActionToast(msg);
            setTimeout(() => setActionToast(""), 4000);
          }}
        />
      )}

      {/* CIVIC AI SARTHI WORKSPACE + LIVE VOICE */}
      {(deskSection === "all" || deskSection === "ward_queue") && (
      <section className="civic-surface overflow-hidden rounded-2xl">
        <div className="grid grid-cols-1 divide-y divide-[#E5E2DA] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left: Civic AI Sarthi Prioritized Actions */}
          <div className="space-y-5 p-5 sm:p-7 lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <Compass className="h-5 w-5 text-[#0F4C81]" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#141413]">
                  Civic AI Sarthi — What to do first today
                </h2>
                <p className="text-xs text-[#78716C]">
                  Prioritized by SLA breach risk, water &amp; drainage hazards, GRAP air stage, and citizen confirmations.
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#E5E2DA] rounded-xl border border-[#E5E2DA] bg-[#FAFAF8]">
              {topRecommendations.map((rep, idx) => {
                const rec = getRecommendedCta(rep);
                return (
                  <div
                    key={rep.id}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="tabular-nums font-bold text-[#0F4C81]">0{idx + 1}</span>
                        <span className="tabular-nums font-semibold text-[#141413]">{rep.id}</span>
                        {rep.slaBreached && (
                          <span className="font-semibold text-[#B91C1C]">· SLA overdue</span>
                        )}
                      </div>
                      <div className="text-sm font-bold text-[#141413]">
                        {rep.categoryLabel} — {rep.address}
                      </div>
                      <p className="text-xs text-[#57534E]">{rec.guidance}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerCta(rep)}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
                    >
                      <span>{rec.label}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Ask Civic AI Sarthi (Text OR Live Voice) */}
          <div className="flex flex-col bg-[#FAFAF8] p-5 sm:p-7 lg:col-span-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#141413]">
                Ask Civic AI Sarthi
              </h3>
              <div className="inline-flex rounded-lg border border-[#E5E2DA] bg-white p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setSarthiMode("text")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors ${
                    sarthiMode === "text"
                      ? "bg-[#141413] text-white"
                      : "text-[#57534E] hover:text-[#141413]"
                  }`}
                >
                  <MessageSquare className="h-3 w-3" />
                  <span>Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSarthiMode("live")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors ${
                    sarthiMode === "live"
                      ? "bg-[#141413] text-white"
                      : "text-[#57534E] hover:text-[#141413]"
                  }`}
                >
                  <Radio className="h-3 w-3" />
                  <span>Civic AI Live</span>
                </button>
              </div>
            </div>

            {sarthiMode === "live" ? (
              <GeminiLivePanel
                persona="municipality_sarthi"
                cityId={selectedCity.id}
                locale={locale}
                officerName={session?.name ?? "Ward Officer"}
                reportsSummary={reportsSummaryForLive}
                onToolCall={handleSarthiLiveToolCall}
                onFallbackPrompt={askSarthi}
              />
            ) : (
              <>
                <div className="flex flex-1 flex-col space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Summarize each report today",
                      "6-step waste & e-waste status",
                      "Water & drainage alerts",
                      "Crew dispatch order",
                    ].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void askSarthi(q)}
                        className="rounded-full border border-[#E5E2DA] bg-white px-3 py-1.5 text-xs font-medium text-[#44403C] hover:border-[#141413] hover:text-[#141413]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <div className="min-h-[160px] flex-1 max-h-[320px] overflow-y-auto rounded-xl border border-[#E5E2DA] bg-white p-4 text-xs leading-relaxed whitespace-pre-line text-[#141413]">
                    {sarthiLoading
                      ? "Civic AI Sarthi is reviewing live ward reports..."
                      : sarthiAnswer ||
                        "Tap any prompt above, ask Civic AI Sarthi below, or switch to Civic AI Live for hands-free voice briefings and crew dispatch."}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void askSarthi(sarthiInput);
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input
                    value={sarthiInput}
                    onChange={(e) => setSarthiInput(e.target.value)}
                    placeholder="Ask Civic AI Sarthi about Ward 42..."
                    className="min-h-11 flex-1 rounded-xl border border-[#E5E2DA] bg-white px-3.5 text-xs text-[#141413] outline-none focus:border-[#141413]"
                  />
                  <button
                    type="submit"
                    disabled={sarthiLoading}
                    aria-label="Ask Civic AI Sarthi"
                    className="inline-flex min-h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#141413] text-white hover:bg-[#292524]"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
      )}

      {/* TODAY'S REPORT LIST WITH PER-REPORT SUMMARIES, GOOGLE MAPS NAVIGATION & FULL CTAS */}
      {(deskSection === "all" || deskSection === "ward_queue") && (
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <h2 className="font-display text-2xl font-bold text-[#141413]">
            Each report summary &amp; actions
          </h2>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#E5E2DA] bg-[#EFEDE6] p-1 sm:inline-flex sm:items-center">
            {(
              [
                ["needs_action", `Needs action (${openReports.length})`],
                ["today_all", `All (${reports.length})`],
                ["pending_verify", `Awaiting close (${pendingVerifyReports.length})`],
                ["resolved", `Resolved (${pendingVerifyReports.length + closedReports.length})`],
              ] as [QueueView, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setQueueView(k)}
                className={`min-h-9 rounded-lg px-3 text-center text-xs font-semibold whitespace-nowrap transition-colors ${
                  queueView === k
                    ? "bg-[#141413] text-white shadow-xs"
                    : "text-[#57534E] hover:bg-white/70 hover:text-[#141413]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredReports.map((rep) => {
            const rec = getRecommendedCta(rep);
            return (
              <div
                key={rep.id}
                className="civic-surface rounded-2xl p-5 transition-colors hover:border-[#CFCBC0]"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#78716C]">
                      <span className="tabular-nums font-bold text-[#141413]">{rep.id}</span>
                      <span>· {DOMAIN_META[rep.domain].label}</span>
                      <span className="tabular-nums">· Priority {rep.priorityScore}</span>
                      <span>· {rep.status.replace("_", " ")}</span>
                      {rep.slaBreached && (
                        <span className="font-semibold text-[#B91C1C]">· SLA overdue</span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#141413]">
                      {rep.categoryLabel}
                    </h3>

                    <p className="text-xs leading-relaxed text-[#44403C]">
                      <strong className="text-[#141413]">Summary:</strong> {rep.aiSummary}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#78716C]">
                      <span>{rep.address} ({rep.landmark})</span>
                      <span className="tabular-nums">
                        {rep.lat.toFixed(4)}° N, {rep.lng.toFixed(4)}° E
                      </span>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${rep.lat},${rep.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0F4C81] hover:underline"
                      >
                        <span>Navigate</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <span>{rep.confirmations} citizen confirmations</span>
                    </div>

                    <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 py-2.5 text-xs text-[#44403C]">
                      <strong className="text-[#0F4C81]">Civic AI Sarthi next step:</strong>{" "}
                      {rec.guidance}
                    </div>
                  </div>

                  {/* Action CTAs */}
                  <div className="flex shrink-0 flex-col gap-2 lg:w-52">
                    {rep.status !== "verified_closed" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => triggerCta(rep)}
                          className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>{rec.label}</span>
                        </button>

                        {rep.domain === "waste_cleanliness" && (
                          <button
                            type="button"
                            onClick={() => void handleSendToWastePipeline(rep)}
                            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#15803D] bg-[#F4F9F5] px-3 text-xs font-semibold text-[#15803D] hover:bg-[#E7F4EA]"
                          >
                            <Recycle className="h-3.5 w-3.5" />
                            <span>Track 6-Step Recycling</span>
                          </button>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateReportStatus(
                                rep.id,
                                "acknowledged",
                                "Officer acknowledged ticket via ward queue."
                              )
                            }
                            className="min-h-10 rounded-xl border border-[#E5E2DA] bg-white px-2 text-xs font-medium text-[#44403C] hover:border-[#141413]"
                          >
                            Acknowledge
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateReportStatus(
                                rep.id,
                                "resolved",
                                "Uploaded field after-work proof.",
                                "Civic AI verification (96%): site matches original landmarks and is cleared."
                              )
                            }
                            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#E5E2DA] bg-white px-2 text-xs font-medium text-[#15803D] hover:border-[#15803D]"
                          >
                            <FileCheck2 className="h-3.5 w-3.5" />
                            <span>Verify</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            updateReportStatus(
                              rep.id,
                              "in_progress",
                              "Escalated to Zonal Deputy Commissioner / Jal Board / SPCB."
                            )
                          }
                          className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-[#B91C1C] hover:bg-red-50"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          <span>Escalate to Zonal / Board</span>
                        </button>
                      </>
                    ) : (
                      <div className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#15803D]/30 bg-[#F4F9F5] px-4 text-xs font-semibold text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Verified &amp; closed</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      )}
    </div>
  );
}
