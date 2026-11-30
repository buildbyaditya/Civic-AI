"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, RefreshCw, WifiOff, ArrowRight, ShieldCheck } from "lucide-react";
import { useCivic } from "@/lib/store";
import { DOMAIN_META } from "@/data/civic-data";

export default function MyCasesPage() {
  const { reports, offlineDrafts, isOnline, syncOfflineDrafts, updateReportStatus } = useCivic();
  const [syncMessage, setSyncMessage] = useState("");

  const handleSync = async () => {
    const count = await syncOfflineDrafts();
    setSyncMessage(count > 0 ? `Synced ${count} offline draft(s).` : "All drafts synced.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E5E2DA] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl text-[#141413] sm:text-4xl">My reports</h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Track every ticket from photo capture to verified municipal cleanup.
          </p>
        </div>
        <Link
          href="/report"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white hover:bg-[#292524]"
        >
          <span>Report new issue</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {offlineDrafts.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <WifiOff className="mt-0.5 h-4 w-4 text-amber-800" />
              <div className="text-xs text-amber-950">
                <strong>{offlineDrafts.length} offline draft(s) saved locally.</strong> Will upload with idempotency keys once online.
              </div>
            </div>
            <button
              type="button"
              disabled={!isOnline}
              onClick={handleSync}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isOnline ? "Sync now" : "Offline"}</span>
            </button>
          </div>
        </div>
      )}

      {syncMessage && (
        <div className="rounded-xl bg-[#F4F9F5] px-4 py-3 text-xs font-semibold text-[#15803D]">
          {syncMessage}
        </div>
      )}

      <div className="space-y-4">
        {reports.map((rep) => (
          <article key={rep.id} className="civic-surface rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-[#E5E2DA] pb-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                  <span className="tabular-nums font-bold text-[#141413]">{rep.id}</span>
                  <span>·</span>
                  <span>{DOMAIN_META[rep.domain].label}</span>
                  <span>·</span>
                  <span className="capitalize">{rep.status.replace("_", " ")}</span>
                  {rep.slaBreached && <span className="font-semibold text-[#B91C1C]">· SLA overdue</span>}
                </div>
                <h2 className="font-display mt-1 text-lg font-bold text-[#141413]">
                  {rep.categoryLabel}
                </h2>
                <p className="mt-0.5 text-xs text-[#57534E]">
                  {rep.address} · {rep.authority}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                {rep.status === "resolved" && (
                  <button
                    type="button"
                    onClick={() =>
                      updateReportStatus(
                        rep.id,
                        "verified_closed",
                        "Citizen confirmed cleanup resolution."
                      )
                    }
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-xs font-semibold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Confirm cleanup</span>
                  </button>
                )}
                <Link
                  href={`/solve?tab=municipal&report=${rep.id}`}
                  className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold ${
                    rep.slaBreached
                      ? "bg-[#141413] text-white"
                      : "border border-[#E5E2DA] bg-[#F6F5F0] text-[#141413]"
                  }`}
                >
                  <span>{rep.slaBreached ? "Escalate now" : "Escalation / RTI"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {rep.resolutionVerificationNote && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#F4F9F5] p-3 text-xs text-[#15803D]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{rep.resolutionVerificationNote}</span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 lg:items-stretch">
              {rep.timeline.map((ev, idx) => (
                <div key={idx} className="flex h-full flex-col justify-between rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3 text-xs">
                  <div className="flex items-center justify-between font-semibold text-[#141413]">
                    <span className="inline-flex items-center gap-1.5">
                      {ev.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-[#78716C]" />
                      )}
                      {ev.step}
                    </span>
                    <span className="tabular-nums text-[10px] text-[#78716C]">{ev.timestamp}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#57534E]">{ev.detail}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
