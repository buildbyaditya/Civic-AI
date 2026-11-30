"use client";

import React, { useMemo, useState } from "react";
import {
  Truck,
  Warehouse,
  Boxes,
  ShieldAlert,
  Cog,
  FileCheck2,
  ArrowRight,
  Check,
  Plus,
  Download,
  Recycle,
  CheckCircle2,
  X,
} from "lucide-react";
import { useCivic } from "@/lib/store";
import {
  WASTE_RECYCLING_STAGES,
  type WasteBatch,
  type WasteStageNumber,
} from "@/data/civic-data";

const STAGE_ICONS: Record<
  WasteStageNumber,
  React.ComponentType<{ className?: string }>
> = {
  1: Truck,
  2: Warehouse,
  3: Boxes,
  4: ShieldAlert,
  5: Cog,
  6: FileCheck2,
};

const WASTE_TYPE_LABEL: Record<WasteBatch["wasteType"], string> = {
  e_waste: "E-Waste",
  municipal_solid: "Municipal Waste",
  hazardous_special: "Hazardous / Special",
  cd_rubble: "C&D Debris",
};

interface WasteRecyclingPipelineProps {
  selectedBatchId?: string | null;
  onSelectBatchId?: (id: string) => void;
  onNotify?: (msg: string) => void;
}

export function WasteRecyclingPipeline({
  selectedBatchId,
  onSelectBatchId,
  onNotify,
}: WasteRecyclingPipelineProps) {
  const { wasteBatches, advanceWasteBatchStage, createNewWastePickup, selectedCity } =
    useCivic();

  const [localSelectedId, setLocalSelectedId] = useState<string>(
    wasteBatches[0]?.batchId ?? ""
  );
  const [stageFilter, setStageFilter] = useState<WasteStageNumber | "all">("all");
  const [operatorNote, setOperatorNote] = useState("");
  const [hazardChecked, setHazardChecked] = useState(false);

  // New Pickup inline form
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<WasteBatch["wasteType"]>("e_waste");
  const [newSource, setNewSource] = useState("");
  const [newWeight, setNewWeight] = useState("250");
  const [newVehicle, setNewVehicle] = useState("DL-1G-EW-402 (GPS Electric Van)");

  const activeId = selectedBatchId || localSelectedId || wasteBatches[0]?.batchId || "";

  const filteredBatches = useMemo(() => {
    if (stageFilter === "all") return wasteBatches;
    return wasteBatches.filter((b) => b.currentStage === stageFilter);
  }, [wasteBatches, stageFilter]);

  const activeBatch: WasteBatch | null = useMemo(
    () =>
      wasteBatches.find((b) => b.batchId === activeId) ??
      filteredBatches[0] ??
      wasteBatches[0] ??
      null,
    [wasteBatches, activeId, filteredBatches]
  );

  const stageCounts = useMemo(() => {
    const map: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const b of wasteBatches) {
      map[b.currentStage] = (map[b.currentStage] ?? 0) + 1;
    }
    return map;
  }, [wasteBatches]);

  const totals = useMemo(() => {
    const totalKg = wasteBatches.reduce((acc, b) => acc + b.weightKg, 0);
    const totalSettlement = wasteBatches.reduce((acc, b) => acc + b.settlementValueInr, 0);
    const totalCo2 = wasteBatches.reduce((acc, b) => acc + b.co2SavedKg, 0);
    const settledCount = wasteBatches.filter((b) => b.currentStage === 6).length;
    return { totalKg, totalSettlement, totalCo2, settledCount };
  }, [wasteBatches]);

  const selectBatch = (id: string) => {
    setLocalSelectedId(id);
    onSelectBatchId?.(id);
    setOperatorNote("");
    setHazardChecked(false);
  };

  const handleAdvance = async () => {
    if (!activeBatch) return;
    if (activeBatch.currentStage === 4 && !hazardChecked) {
      onNotify?.("Confirm PPE & toxic hazard isolation checklist before starting Processing.");
      return;
    }
    const prevStage = WASTE_RECYCLING_STAGES.find((s) => s.step === activeBatch.currentStage);
    const nextStage = WASTE_RECYCLING_STAGES.find((s) => s.step === activeBatch.currentStage + 1);
    await advanceWasteBatchStage(activeBatch.batchId, operatorNote);
    setOperatorNote("");
    setHazardChecked(false);
    if (nextStage) {
      onNotify?.(
        `Batch ${activeBatch.batchId}: completed ${prevStage?.title} -> moved to Stage ${nextStage.step} (${nextStage.title}).`
      );
    }
  };

  const handleCreatePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createNewWastePickup({
      title: newTitle || "Scheduled Ward E-Waste & Waste Pickup",
      wasteType: newType,
      sourceLocation: newSource || selectedCity.ward,
      weightKg: Number(newWeight) || 200,
      vehicleId: newVehicle,
    });
    selectBatch(created.batchId);
    setShowNewForm(false);
    setNewTitle("");
    setNewSource("");
    setStageFilter("all");
    onNotify?.(`Scheduled Stage 1 Pick Up batch ${created.batchId}.`);
  };

  const handleDownloadSettlementReport = (batch: WasteBatch) => {
    const rows = [
      ["Batch ID", batch.batchId],
      ["Title", batch.title],
      ["Waste Stream", WASTE_TYPE_LABEL[batch.wasteType]],
      ["Ward", batch.ward],
      ["Source Location", batch.sourceLocation],
      ["Pickup Vehicle", batch.vehicleId],
      ["Receiving Facility", batch.facilityName],
      ["Gross Weight (kg)", String(batch.weightKg)],
      ["Wet Organic (kg)", String(batch.sortedBreakdown.wetKg)],
      ["Dry Recyclables (kg)", String(batch.sortedBreakdown.dryKg)],
      ["E-Waste Electronics (kg)", String(batch.sortedBreakdown.eWasteKg)],
      ["Hazardous Isolated (kg)", String(batch.sortedBreakdown.hazardousKg)],
      ["Hazards Removed", batch.hazardsIsolated.join(" | ")],
      ["Material Recovery Rate (%)", `${batch.recoveryRatePct}%`],
      ["Settlement Value (INR)", `INR ${batch.settlementValueInr}`],
      ["CO2e Avoided (kg)", `${batch.co2SavedKg} kg`],
      ["Status", `Stage ${batch.currentStage}/6 (${WASTE_RECYCLING_STAGES[batch.currentStage - 1]?.title})`],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `settlement-report-${batch.batchId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentStageSpec = activeBatch
    ? WASTE_RECYCLING_STAGES.find((s) => s.step === activeBatch.currentStage) ??
      WASTE_RECYCLING_STAGES[0]
    : WASTE_RECYCLING_STAGES[0];

  return (
    <section id="waste-recycling-pipeline" className="space-y-5">
      {/* Header Row — Single Aligned Bar on Desktop */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex items-start gap-2.5">
          <Recycle className="mt-1 h-5 w-5 shrink-0 text-[#15803D]" />
          <div>
            <h2 className="font-display text-2xl font-bold text-[#141413]">
              Waste &amp; E-Waste Recycling Process (6 Steps)
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              End-to-end municipal custody from Pick Up and Receiving through Sortation, Hazard Removal, Processing, and Settlement &amp; Reporting.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:shrink-0">
          <div className="whitespace-nowrap rounded-xl border border-[#E5E2DA] bg-white px-3.5 py-2.5 text-xs text-[#57534E]">
            Tracked:{" "}
            <strong className="tabular-nums text-[#141413]">{totals.totalKg.toLocaleString("en-IN")} kg</strong>{" "}
            · Settlement:{" "}
            <strong className="tabular-nums text-[#15803D]">
              ₹{totals.totalSettlement.toLocaleString("en-IN")}
            </strong>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
          >
            {showNewForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{showNewForm ? "Close" : "Schedule Pick Up"}</span>
          </button>
        </div>
      </div>

      {/* Inline New Pick Up Form */}
      {showNewForm && (
        <form
          onSubmit={handleCreatePickup}
          className="civic-surface grid grid-cols-1 gap-3 rounded-2xl p-5 text-xs sm:grid-cols-2 lg:grid-cols-6"
        >
          <label className="space-y-1 font-medium text-[#44403C] lg:col-span-2">
            <span>Batch / pickup description</span>
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Sector 9 Office & School E-Waste Pickup"
              className="min-h-10 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
            />
          </label>
          <label className="space-y-1 font-medium text-[#44403C]">
            <span>Waste category</span>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as WasteBatch["wasteType"])}
              className="min-h-10 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-2.5 text-xs font-semibold text-[#141413]"
            >
              <option value="e_waste">E-Waste</option>
              <option value="municipal_solid">Municipal Solid Waste</option>
              <option value="hazardous_special">Hazardous / Special Care</option>
              <option value="cd_rubble">C&amp;D Debris</option>
            </select>
          </label>
          <label className="space-y-1 font-medium text-[#44403C]">
            <span>Pickup address / ward site</span>
            <input
              required
              value={newSource}
              onChange={(e) => setNewSource(e.target.value)}
              placeholder={selectedCity.ward}
              className="min-h-10 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
            />
          </label>
          <label className="space-y-1 font-medium text-[#44403C]">
            <span>Est. weight (kg)</span>
            <input
              type="number"
              min={10}
              max={10000}
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              className="min-h-10 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              className="min-h-10 w-full rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#116932]"
            >
              Start Step 1 Pick Up
            </button>
          </div>
          <input type="hidden" value={newVehicle} onChange={(e) => setNewVehicle(e.target.value)} />
        </form>
      )}

      {/* VISUAL 6-STAGE PROCESS MAP (Mirrors 1. Pick Up -> 2. Receiving -> 3. Sortation -> 4. Hazard Removal -> 5. Processing -> 6. Settlement and Reporting) */}
      <div className="civic-surface overflow-hidden rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#141413]">
            Lifecycle stages — tap a stage to filter batches
          </span>
          {stageFilter !== "all" && (
            <button
              type="button"
              onClick={() => setStageFilter("all")}
              className="font-semibold text-[#0F4C81] hover:underline"
            >
              Show all stages ({wasteBatches.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {WASTE_RECYCLING_STAGES.map((stage) => {
            const Icon = STAGE_ICONS[stage.step];
            const count = stageCounts[stage.step] ?? 0;
            const isFiltered = stageFilter === stage.step;
            const isCurrentOnActive = activeBatch?.currentStage === stage.step;
            const isCompletedOnActive = activeBatch ? activeBatch.currentStage > stage.step : false;

            return (
              <button
                key={stage.step}
                type="button"
                onClick={() =>
                  setStageFilter((prev) => (prev === stage.step ? "all" : stage.step))
                }
                className={`flex h-full min-h-[108px] flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                  isFiltered
                    ? "border-[#141413] bg-[#141413] text-white"
                    : isCurrentOnActive
                    ? "border-[#15803D] bg-[#F4F9F5] text-[#141413]"
                    : "border-[#E5E2DA] bg-[#FAFAF8] text-[#141413] hover:border-[#CFCBC0] hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums ${
                      isFiltered
                        ? "border-white bg-white text-[#141413]"
                        : isCompletedOnActive
                        ? "border-[#15803D] bg-[#15803D] text-white"
                        : isCurrentOnActive
                        ? "border-[#15803D] bg-white text-[#15803D]"
                        : "border-[#15803D]/45 bg-white text-[#15803D]"
                    }`}
                  >
                    {isCompletedOnActive && !isFiltered ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      stage.step
                    )}
                  </span>
                  <Icon
                    className={`h-4 w-4 ${
                      isFiltered
                        ? "text-stone-200"
                        : isCurrentOnActive || isCompletedOnActive
                        ? "text-[#15803D]"
                        : "text-[#78716C]"
                    }`}
                  />
                </div>

                <div className="mt-3">
                  <div className="text-xs font-bold leading-snug">{stage.title}</div>
                  <div
                    className={`mt-1 text-[11px] tabular-nums ${
                      isFiltered ? "text-stone-300" : "text-[#78716C]"
                    }`}
                  >
                    {count} {count === 1 ? "batch" : "batches"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* EQUAL-HEIGHT BATCH SELECTOR ROW (Eliminates uneven left-column void) */}
      <div>
        {filteredBatches.length === 0 ? (
          <div className="civic-surface rounded-2xl p-5 text-center text-xs text-[#78716C]">
            No batches currently at Stage {stageFilter}.{" "}
            <button
              type="button"
              onClick={() => setStageFilter("all")}
              className="font-semibold text-[#0F4C81] hover:underline"
            >
              View all batches
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:items-stretch">
            {filteredBatches.map((b) => {
              const selected = activeBatch?.batchId === b.batchId;
              const stageSpec = WASTE_RECYCLING_STAGES[b.currentStage - 1];
              return (
                <button
                  key={b.batchId}
                  type="button"
                  onClick={() => selectBatch(b.batchId)}
                  className={`flex h-full w-full flex-col justify-between rounded-2xl border p-4 text-left transition-colors ${
                    selected
                      ? "border-[#141413] bg-white shadow-sm ring-1 ring-[#141413]"
                      : "border-[#E5E2DA] bg-[#FAFAF8] hover:border-[#CFCBC0] hover:bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="tabular-nums font-bold text-[#141413]">{b.batchId}</span>
                      <span className="rounded bg-[#EFEDE6] px-2 py-0.5 font-medium text-[#44403C]">
                        {WASTE_TYPE_LABEL[b.wasteType]}
                      </span>
                    </div>
                    <div className="font-display mt-1.5 text-sm font-bold text-[#141413]">
                      {b.title}
                    </div>
                    <div className="mt-1 text-[11px] text-[#57534E]">{b.sourceLocation}</div>
                  </div>

                  <div className="mt-3.5">
                    {/* Mini 6-segment custody progress bar */}
                    <div className="grid grid-cols-6 gap-1">
                      {([1, 2, 3, 4, 5, 6] as WasteStageNumber[]).map((n) => (
                        <div
                          key={n}
                          className={`h-1.5 rounded-full ${
                            n < b.currentStage
                              ? "bg-[#15803D]"
                              : n === b.currentStage
                              ? b.currentStage === 6
                                ? "bg-[#15803D]"
                                : "bg-[#141413]"
                              : "bg-[#E5E2DA]"
                          }`}
                        />
                      ))}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`truncate font-semibold ${
                          b.currentStage === 6 ? "text-[#15803D]" : "text-[#0F4C81]"
                        }`}
                      >
                        Step {b.currentStage}/6: {stageSpec?.title}
                      </span>
                      <span className="shrink-0 tabular-nums text-[#78716C]">{b.weightKg} kg</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BALANCED FULL-WIDTH OPERATIONS DECK FOR ACTIVE BATCH */}
      {activeBatch && (
        <div className="civic-surface space-y-5 rounded-2xl p-5 sm:p-6">
          {/* Batch Header */}
          <div className="flex flex-col justify-between gap-3 border-b border-[#E5E2DA] pb-4 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                <span className="tabular-nums font-bold text-[#141413]">
                  {activeBatch.batchId}
                </span>
                <span>· {WASTE_TYPE_LABEL[activeBatch.wasteType]}</span>
                {activeBatch.linkedReportId && (
                  <span>· Linked to {activeBatch.linkedReportId}</span>
                )}
              </div>
              <h3 className="font-display mt-1 text-xl font-bold text-[#141413]">
                {activeBatch.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#57534E]">
                {activeBatch.sourceLocation} · {activeBatch.vehicleId}
              </p>
            </div>

            <div className="shrink-0 text-left sm:text-right">
              <div className="text-[11px] text-[#78716C]">Receiving facility</div>
              <div className="text-xs font-semibold text-[#141413]">
                {activeBatch.facilityName}
              </div>
            </div>
          </div>

          {/* 4 Key Operational Metrics */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5">
              <div className="text-[11px] text-[#78716C]">Gross weight</div>
              <div className="font-display tabular-nums mt-0.5 text-lg font-bold text-[#141413]">
                {activeBatch.weightKg} kg
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5">
              <div className="text-[11px] text-[#78716C]">Material recovery</div>
              <div className="font-display tabular-nums mt-0.5 text-lg font-bold text-[#15803D]">
                {activeBatch.recoveryRatePct}%
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5">
              <div className="text-[11px] text-[#78716C]">Settlement value</div>
              <div className="font-display tabular-nums mt-0.5 text-lg font-bold text-[#141413]">
                ₹{activeBatch.settlementValueInr.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5">
              <div className="text-[11px] text-[#78716C]">CO2e avoided</div>
              <div className="font-display tabular-nums mt-0.5 text-lg font-bold text-[#0F4C81]">
                {activeBatch.co2SavedKg} kg
              </div>
            </div>
          </div>

          {/* Balanced 12-Col Body: Left (Active Stage Action + Custody Log) | Right (Sortation + Hazard Log) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
            {/* Left 7 Cols: Active Stage Action Box + Chain-of-Custody Log */}
            <div className="flex flex-col justify-between gap-4 lg:col-span-7">
              <div className="rounded-xl border border-[#E5E2DA] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-[#15803D]">
                      Current Stage {currentStageSpec.step} of 6
                    </div>
                    <h4 className="font-display text-base font-bold text-[#141413]">
                      {currentStageSpec.step}. {currentStageSpec.title}
                    </h4>
                  </div>
                  {activeBatch.currentStage === 6 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F9F5] px-3 py-1 text-xs font-semibold text-[#15803D]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Settled &amp; Reported</span>
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs text-[#57534E]">{currentStageSpec.subtitle}</p>

                <ul className="mt-3 space-y-1.5 text-xs text-[#44403C]">
                  {currentStageSpec.checklist.map((c) => (
                    <li key={c} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>

                {activeBatch.currentStage < 6 ? (
                  <div className="mt-4 space-y-3 border-t border-[#E5E2DA] pt-4">
                    {activeBatch.currentStage === 4 && (
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] p-3 text-xs font-medium text-[#7F1D1D]">
                        <input
                          type="checkbox"
                          checked={hazardChecked}
                          onChange={(e) => setHazardChecked(e.target.checked)}
                          className="h-4 w-4 accent-[#15803D]"
                        />
                        <span>
                          Confirm all toxic batteries, mercury tubes, and sharps are sealed and SafaiMitra PPE is verified.
                        </span>
                      </label>
                    )}

                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        value={operatorNote}
                        onChange={(e) => setOperatorNote(e.target.value)}
                        placeholder={`Optional operator note for ${currentStageSpec.title}...`}
                        className="min-h-11 flex-1 rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAdvance()}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
                      >
                        <span>{currentStageSpec.actionLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-col justify-between gap-3 border-t border-[#E5E2DA] pt-4 sm:flex-row sm:items-center">
                    <div className="text-xs text-[#44403C]">
                      <strong>Settlement complete:</strong> ₹
                      {activeBatch.settlementValueInr.toLocaleString("en-IN")} recovered ·{" "}
                      {activeBatch.recoveryRatePct}% diverted from landfill · CPCB compliance ready.
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadSettlementReport(activeBatch)}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white hover:bg-[#116932]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Settlement Report</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Chain-of-Custody Audit Trail */}
              <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-4">
                <div className="text-xs font-semibold text-[#141413]">Chain-of-custody log</div>
                <div
                  className={`mt-2.5 grid grid-cols-1 gap-2 ${
                    activeBatch.stageLogs.length > 1 ? "sm:grid-cols-2" : ""
                  }`}
                >
                  {activeBatch.stageLogs.map((log, i) => (
                    <div
                      key={`${log.stage}-${i}`}
                      className="flex flex-col justify-between rounded-xl border border-[#E5E2DA] bg-white p-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 font-semibold text-[#141413]">
                          <span>
                            {log.stage}. {log.title}
                          </span>
                          <span className="tabular-nums text-[10px] text-[#78716C]">
                            {log.timestamp}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#57534E]">
                          {log.note}
                        </p>
                      </div>
                      <div className="mt-1.5 text-[10px] font-medium text-[#78716C]">
                        {log.operator}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Sortation Breakdown + Hazard Removal Isolation Details */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-4 text-xs">
                <div className="font-semibold text-[#141413]">
                  Stage 3 Sortation breakdown ({activeBatch.weightKg} kg)
                </div>
                <div className="mt-3 space-y-2.5">
                  {[
                    { label: "E-Waste electronics", kg: activeBatch.sortedBreakdown.eWasteKg, color: "#0F4C81" },
                    { label: "Dry recyclables", kg: activeBatch.sortedBreakdown.dryKg, color: "#141413" },
                    { label: "Wet organic compost", kg: activeBatch.sortedBreakdown.wetKg, color: "#15803D" },
                    { label: "Hazardous / depollution", kg: activeBatch.sortedBreakdown.hazardousKg, color: "#B91C1C" },
                  ].map((row) => {
                    const pct = Math.round((row.kg / Math.max(1, activeBatch.weightKg)) * 100);
                    return (
                      <div key={row.label}>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#44403C]">{row.label}</span>
                          <span className="tabular-nums font-semibold text-[#141413]">
                            {row.kg} kg ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E2DA]">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: row.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-4 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-[#141413]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#B91C1C]" />
                    <span>Stage 4 Hazard Removal log</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#78716C]">
                    Isolated safely with PPE before shredding or composting:
                  </p>
                  <ul className="mt-3 space-y-2 text-[11px] text-[#44403C]">
                    {activeBatch.hazardsIsolated.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B91C1C]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-4 border-t border-[#E5E2DA] pt-3 text-[11px] text-[#57534E]">
                  Compliant with E-Waste Management Rules &amp; SWM 2026 worker safety controls.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
