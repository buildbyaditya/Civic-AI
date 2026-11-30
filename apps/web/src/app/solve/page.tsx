"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { animate } from "animejs";
import {
  Search,
  Check,
  Copy,
  ExternalLink,
  Printer,
  FileText,
  Droplets,
  Waves,
  Wind,
  TreePine,
  Recycle,
  Scale,
} from "lucide-react";
import { useCivic } from "@/lib/store";
import { getNaqiBandMeta, SWM_2026_ITEMS, type WasteStream } from "@/data/civic-data";

type SolveTab = "aqi" | "water" | "waste" | "climate" | "municipal";

const STREAM_META: Record<WasteStream, { title: string; subtitle: string; color: string }> = {
  wet: { title: "1. Wet / organic", subtitle: "Green bin — compost", color: "#15803D" },
  dry: { title: "2. Dry / recyclable", subtitle: "Blue bin — rinse & dry", color: "#0F4C81" },
  sanitary: { title: "3. Sanitary", subtitle: "Red newspaper wrap", color: "#B91C1C" },
  special_care: { title: "4. Special care", subtitle: "Hazardous / e-waste drop", color: "#141413" },
};

function SolveHubInner() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as SolveTab | null) ?? "aqi";
  const initialReportId = searchParams.get("report");

  const { selectedCity, reports, completedActions, toggleActionItem, getAuthHeaders } = useCivic();
  const [tab, setTab] = useState<SolveTab>(initialTab);

  const [wasteQuery, setWasteQuery] = useState("");
  const [highlightedStream, setHighlightedStream] = useState<WasteStream | null>(null);
  const binsRef = useRef<HTMLDivElement>(null);

  const [selectedReportId, setSelectedReportId] = useState(
    initialReportId ?? reports.find((r) => r.slaBreached)?.id ?? reports[0]?.id ?? "CIV-4826"
  );
  const [channel, setChannel] = useState<
    "ulb_ward" | "jal_board_water" | "spcb_air" | "cpgrams_appeal" | "rti_2005"
  >("jal_board_water");
  const [draftLang, setDraftLang] = useState<"en" | "hi">("en");
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftResult, setDraftResult] = useState<{
    recipient: string;
    portalName: string;
    portalUrl: string;
    draftBody: string;
    disclaimer: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const band = getNaqiBandMeta(selectedCity.naqi);

  const filteredWasteItems = useMemo(() => {
    const q = wasteQuery.trim().toLowerCase();
    if (!q) return SWM_2026_ITEMS;
    return SWM_2026_ITEMS.filter(
      (i) =>
        i.item.toLowerCase().includes(q) ||
        i.rule.toLowerCase().includes(q) ||
        i.keywords.some((k) => k.includes(q))
    );
  }, [wasteQuery]);

  const pulseBin = (stream: WasteStream) => {
    setHighlightedStream(stream);
    if (!binsRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = binsRef.current.querySelector(`[data-bin="${stream}"]`);
    if (el) {
      animate(el, { scale: [1, 1.03, 1], duration: 360, ease: "outQuart" });
    }
  };

  useEffect(() => {
    if (wasteQuery.trim().length > 1 && filteredWasteItems.length > 0) {
      pulseBin(filteredWasteItems[0].stream);
    } else if (!wasteQuery.trim()) {
      setHighlightedStream(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wasteQuery]);

  const handleGenerateDraft = async () => {
    setDraftLoading(true);
    setCopied(false);
    const rep = reports.find((r) => r.id === selectedReportId) ?? reports[0];
    try {
      const res = await fetch("/api/v1/escalations/draft", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          cityId: selectedCity.id,
          channel,
          language: draftLang,
          reportId: rep?.id ?? "CIV-4826",
          categoryLabel: rep?.categoryLabel ?? "Clean Water Pipeline Leakage",
          address: rep?.address ?? selectedCity.ward,
          lat: rep?.lat ?? selectedCity.lat,
          lng: rep?.lng ?? selectedCity.lng,
          naqi: rep?.naqiAtCapture ?? selectedCity.naqi,
          grapStage: rep?.grapStageAtCapture ?? selectedCity.grapStage,
          slaHours: rep?.slaTargetHours ?? 12,
          citizenNote: rep?.citizenDescription ?? "Unresolved municipal civic & environmental hazard.",
        }),
      });
      setDraftResult(await res.json());
    } finally {
      setDraftLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E2DA] pb-5">
        <h1 className="font-editorial text-3xl text-[#141413] sm:text-4xl">
          Action guides for air, water, drainage, waste &amp; climate
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Practical steps backed by WHO 2021 guidelines, GRAP stages, Water Act 1974, India SWM Rules 2026, and RTI Act 2005.
        </p>

        {/* Structured Guide Selector Grid (Zero Horizontal Scroll / Zero Clipped Labels) */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {(
            [
              { id: "aqi", label: "AQI & clean air", icon: Wind },
              { id: "water", label: "Water & drainage", icon: Droplets },
              { id: "waste", label: "SWM 2026 waste", icon: Recycle },
              { id: "climate", label: "Climate & habits", icon: TreePine },
              { id: "municipal", label: "Escalation & RTI", icon: Scale },
            ] as { id: SolveTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors last:col-span-2 sm:px-4 sm:last:col-span-1 ${
                  tab === t.id
                    ? "border-[#141413] bg-[#141413] text-white"
                    : "border-[#E5E2DA] bg-white text-[#44403C] hover:border-[#141413]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: AQI */}
      {tab === "aqi" && (
        <div className="space-y-6">
          <div className="civic-surface rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
              <h2 className="font-display text-lg font-bold text-[#141413]">
                Today in {selectedCity.city}: NAQI{" "}
                <span style={{ color: band.color }}>
                  {selectedCity.naqi} ({band.label})
                </span>
              </h2>
              <span className="text-xs font-medium text-[#78716C]">
                Best ventilation: {selectedCity.bestVentilationWindow}
              </span>
            </div>
            <p className="mt-1 text-sm text-[#57534E]">{band.summary}</p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-stretch">
            <div className="civic-surface flex flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6">
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#141413]">
                  Low-cost DIY Corsi-Rosenthal air cleaner (₹2,500–₹4,000)
                </h3>
                <ol className="space-y-2.5 text-xs leading-relaxed text-[#44403C]">
                  <li>1. Combine a standard 300mm box/exhaust fan with a replacement HEPA or MERV-13 filter panel.</li>
                  <li>2. Tape the filter cleanly behind the intake with cardboard sides and zero air gaps.</li>
                  <li>3. Run indoors during NAQI 200+ evenings; wet-mop floors instead of dry sweeping.</li>
                </ol>
              </div>
              <div className="rounded-xl bg-[#F6F5F0] p-3.5 text-xs leading-relaxed text-[#44403C]">
                <strong>Fact check:</strong> Five indoor plants cannot clear room PM2.5 — use HEPA filtration. Cloth and loose surgical masks also leak PM2.5; wear a fitted N95 / FFP2 outdoors.
              </div>
            </div>

            <div className="civic-surface space-y-3 rounded-2xl p-5 sm:p-6">
              <h3 className="font-display text-base font-bold text-[#141413]">
                Steps citizens can take to lower city air pollution
              </h3>
              <div className="space-y-2">
                {[
                  { id: "aqi-src-1", text: "Never burn dry leaves or garden trimmings — mulch around trees or compost." },
                  { id: "aqi-src-2", text: "Keep vehicle PUC valid, turn off engines at long red lights, and share rides on GRAP days." },
                  { id: "aqi-src-3", text: "Support society night guards with warm layers or electric heaters instead of winter wood fires." },
                  { id: "aqi-src-4", text: "Require wet tile-cutting and covered debris bags during home renovations." },
                ].map((item) => {
                  const done = Boolean(completedActions[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleActionItem(item.id)}
                      className={`flex min-h-11 w-full items-start gap-3 rounded-xl border p-3 text-left text-xs ${
                        done ? "border-[#15803D]/30 bg-[#F4F9F5] text-[#78716C] line-through" : "border-[#E5E2DA] bg-[#FAFAF8] text-[#141413]"
                      }`}
                    >
                      <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${done ? "border-[#15803D] bg-[#15803D] text-white" : "border-[#CFCBC0] bg-white"}`}>
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span>{item.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WATER LEAKAGE, DIRTY WATER & DRAINAGE SYSTEMS */}
      {tab === "water" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-stretch">
            <div className="civic-surface flex flex-col justify-between gap-3 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-[#0F4C81]" />
                <h2 className="font-display text-lg font-bold text-[#141413]">
                  Dirty / contaminated tap water — Immediate protocol
                </h2>
              </div>
              <ol className="space-y-2 text-xs leading-relaxed text-[#44403C]">
                <li>1. Stop drinking direct tap water immediately if it smells of sewage, looks brown/muddy, or foams.</li>
                <li>2. Collect a clear 500 ml sample in a clean glass bottle and snap a photo in Civic AI Report to auto-log GPS and Jal Board routing.</li>
                <li>3. Boil drinking water at a rolling boil for 10+ minutes until the Water Board confirms pressure flushing and chlorine residual safety.</li>
                <li>4. Check if your society underground tank sits beside a leaking sewer line — cross-contamination often starts at low-pressure supply joints.</li>
              </ol>
            </div>

            <div className="civic-surface space-y-3 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Waves className="h-4 w-4 text-[#0F4C81]" />
                <h2 className="font-display text-lg font-bold text-[#141413]">
                  Blocked drainage, sewage &amp; monsoon readiness
                </h2>
              </div>
              <div className="space-y-2">
                {[
                  { id: "wat-1", text: "Report exposed leaking drinking-water mains immediately (a single broken joint wastes 15,000+ litres/day)." },
                  { id: "wat-2", text: "Keep plastic wrappers, cooking oil, and construction silt out of roadside storm-drain grates." },
                  { id: "wat-3", text: "Log choked stormwater drains and blocked rainwater recharge pits 30 days before monsoon." },
                  { id: "wat-4", text: "Reuse RO reject water (typically 2–3 litres per litre purified) for floor mopping, flushing, and balcony plants." },
                ].map((item) => {
                  const done = Boolean(completedActions[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleActionItem(item.id)}
                      className={`flex min-h-11 w-full items-start gap-3 rounded-xl border p-3 text-left text-xs ${
                        done ? "border-[#15803D]/30 bg-[#F4F9F5] text-[#78716C] line-through" : "border-[#E5E2DA] bg-[#FAFAF8] text-[#141413]"
                      }`}
                    >
                      <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${done ? "border-[#15803D] bg-[#15803D] text-white" : "border-[#CFCBC0] bg-white"}`}>
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span>{item.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="civic-surface rounded-2xl p-5 text-xs leading-relaxed text-[#44403C]">
            <strong className="text-[#141413]">Low-cost home water conservation upgrades:</strong>{" "}
            Fitting ₹150–₹250 foam-flow tap aerators reduces household tap water usage by 40–50% without losing pressure. Simple rooftop rainwater filter barrels (₹3,500–₹8,000 for homes/RWAs) recharge declining urban groundwater tables and cut lane waterlogging.
          </div>
        </div>
      )}

      {/* TAB 3: SWM 2026 4-STREAM WASTE SORTER */}
      {tab === "waste" && (
        <div className="civic-surface space-y-5 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-xl font-bold text-[#141413]">
                SWM Rules 2026 — 4-stream &ldquo;Which bin?&rdquo; lookup
              </h2>
              <p className="mt-1 text-xs text-[#78716C]">
                Search any household item to see which of India&apos;s four mandatory streams it belongs in.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#78716C]" />
              <input
                value={wasteQuery}
                onChange={(e) => setWasteQuery(e.target.value)}
                placeholder="Try: pizza box, diaper, battery, glass..."
                className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] pr-3 pl-10 text-xs text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
              />
            </div>
          </div>

          <div ref={binsRef} className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {(Object.keys(STREAM_META) as WasteStream[]).map((stream) => {
              const m = STREAM_META[stream];
              const active = highlightedStream === stream;
              return (
                <div
                  key={stream}
                  data-bin={stream}
                  style={{ borderColor: active ? m.color : "#E5E2DA" }}
                  className={`rounded-xl border-2 p-3.5 transition-colors ${
                    active ? "bg-white shadow-sm" : "bg-[#FAFAF8]"
                  }`}
                >
                  <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />
                  <div className="mt-1.5 text-xs font-bold text-[#141413]">{m.title}</div>
                  <div className="mt-0.5 text-[11px] text-[#78716C]">{m.subtitle}</div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredWasteItems.map((it) => {
              const m = STREAM_META[it.stream];
              return (
                <button
                  key={it.item}
                  type="button"
                  onClick={() => pulseBin(it.stream)}
                  className="rounded-xl border border-[#E5E2DA] bg-white p-4 text-left hover:border-[#141413]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-bold text-[#141413]">{it.item}</span>
                    <span className="shrink-0 text-[11px] font-semibold capitalize" style={{ color: m.color }}>
                      {it.stream.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#44403C]">{it.rule}</p>
                  <p className="mt-1 text-[11px] text-[#78716C]">{it.why}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: CLIMATE & CIVIC HABITS */}
      {tab === "climate" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-stretch">
          <div className="civic-surface space-y-3 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-[#141413]">
              Everyday civic-hygiene &amp; climate habits
            </h2>
            <div className="space-y-2">
              {[
                { id: "civ-1", text: "Keep a small wrapper pouch in your bag or car so trash never reaches street drains." },
                { id: "civ-2", text: "Wrap broken glass and sanitary waste safely so SafaiMitras are never injured." },
                { id: "civ-3", text: "Carry a reusable water bottle and cloth bag (cuts 300+ single-use plastics/year)." },
                { id: "civ-4", text: "Compost kitchen wet waste in a ₹1,200 terracotta Khamba pot to stop landfill methane emissions." },
                { id: "civ-5", text: "Report chronic litter or urination hotspots as missing bin/toilet infrastructure rather than shaming individuals." },
              ].map((c) => {
                const done = Boolean(completedActions[c.id]);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleActionItem(c.id)}
                    className={`flex min-h-11 w-full items-start gap-3 rounded-xl border p-3 text-left text-xs ${
                      done ? "border-[#15803D]/30 bg-[#F4F9F5] text-[#78716C] line-through" : "border-[#E5E2DA] bg-[#FAFAF8] text-[#141413]"
                    }`}
                  >
                    <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${done ? "border-[#15803D] bg-[#15803D] text-white" : "border-[#CFCBC0] bg-white"}`}>
                      {done && <Check className="h-3 w-3" />}
                    </span>
                    <span>{c.text}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="civic-surface flex flex-col justify-between space-y-3 rounded-2xl p-5 sm:p-6 text-xs leading-relaxed text-[#44403C]">
            <h2 className="font-display text-lg font-bold text-[#141413]">
              Urban cooling, trees &amp; heat resilience
            </h2>
            <div className="space-y-2.5">
              <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5">
                <div className="font-semibold text-[#141413]">Free choked tree roots</div>
                <p className="mt-1">Report concrete tiles choking street trees so municipalities restore a 6x6 ft soil pit. Mature street trees cool lanes by 2 to 5 C and absorb rainwater runoff.</p>
              </div>
              <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5">
                <div className="font-semibold text-[#141413]">Cool reflective roofs</div>
                <p className="mt-1">Painting terraces with white lime or high-SRI reflective coat (₹25–₹45 per sq ft) lowers indoor peak summer temperatures by 3 to 5 C and cuts AC electricity demand.</p>
              </div>
              <div className="rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5">
                <div className="font-semibold text-[#141413]">Native monsoon shade planting</div>
                <p className="mt-1">Plant region-native hardy trees (Neem, Jamun, Peepal, Amaltas, Pongamia) before monsoon and water them through their first two summers.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MUNICIPAL REPORTING & RTI ESCALATION */}
      {tab === "municipal" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 divide-y divide-[#E5E2DA] overflow-hidden rounded-2xl border border-[#E5E2DA] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            {[
              { n: "Tier 1", t: "Ward ULB, Jal Board & Swachhata", b: `Start via Civic AI or ${selectedCity.municipalDirectory.helpline} (12–24h sanitation/water SLA).`, url: selectedCity.municipalDirectory.swachhataPortal },
              { n: "Tier 2", t: "SPCB & CPCB SAMEER", b: "For open burning, C&D dust, or smoke during GRAP — cite active AQI.", url: selectedCity.municipalDirectory.spcbPortal },
              { n: "Tier 3", t: "CPGRAMS Appeal", b: "Attach ticket IDs and before/after proof on pgportal.gov.in; rate weak closures Poor.", url: selectedCity.municipalDirectory.cpgramsPortal },
              { n: "Tier 4", t: "RTI Act 2005 & NGT", b: "File ₹10 online RTI for contractor logs, water test results, and action taken (30-day legal reply).", url: selectedCity.municipalDirectory.rtiPortal },
            ].map((s) => (
              <div key={s.n} className="flex flex-col justify-between p-5 text-xs">
                <div>
                  <div className="font-semibold text-[#78716C]">{s.n}</div>
                  <div className="font-display mt-1 text-sm font-bold text-[#141413]">{s.t}</div>
                  <p className="mt-1.5 leading-relaxed text-[#57534E]">{s.b}</p>
                </div>
                <a href={s.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 font-semibold text-[#0F4C81] hover:underline">
                  <span>Official portal</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            <div className="civic-surface flex flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6 lg:col-span-5">
              <h2 className="font-display text-lg font-bold text-[#141413]">
                Draft official complaint or RTI letter
              </h2>
              <label className="block space-y-1 text-xs font-medium text-[#44403C]">
                <span>Case</span>
                <select
                  value={selectedReportId}
                  onChange={(e) => setSelectedReportId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs font-semibold text-[#141413]"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} — {r.categoryLabel}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs font-medium text-[#44403C]">
                <span>Channel</span>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as typeof channel)}
                  className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-white px-3 text-xs font-semibold text-[#141413]"
                >
                  <option value="jal_board_water">Water Supply &amp; Drainage (Jal Board)</option>
                  <option value="ulb_ward">Ward Office / ULB follow-up</option>
                  <option value="spcb_air">SPCB / CPCB Air Pollution violation</option>
                  <option value="cpgrams_appeal">CPGRAMS escalation / appeal</option>
                  <option value="rti_2005">RTI Act 2005 application</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraftLang("en")}
                  className={`min-h-10 rounded-xl border text-xs font-semibold ${
                    draftLang === "en" ? "border-[#141413] bg-[#141413] text-white" : "border-[#E5E2DA] bg-[#F6F5F0]"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setDraftLang("hi")}
                  className={`min-h-10 rounded-xl border text-xs font-semibold ${
                    draftLang === "hi" ? "border-[#141413] bg-[#141413] text-white" : "border-[#E5E2DA] bg-[#F6F5F0]"
                  }`}
                >
                  हिंदी
                </button>
              </div>

              <button
                type="button"
                onClick={handleGenerateDraft}
                disabled={draftLoading}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] text-sm font-semibold text-white"
              >
                <FileText className="h-4 w-4" />
                <span>{draftLoading ? "Civic AI drafting..." : "Generate editable draft"}</span>
              </button>
            </div>

            <div className="civic-surface flex flex-col rounded-2xl p-5 sm:p-6 lg:col-span-7">
              {draftResult ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DA] pb-3">
                    <div className="text-xs font-semibold text-[#141413]">{draftResult.recipient}</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(draftResult.draftBody).catch(() => undefined);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#141413] px-3 text-xs font-semibold text-white"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copied ? "Copied" : "Copy"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#E5E2DA] px-3 text-xs font-semibold text-[#141413]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>PDF</span>
                      </button>
                      <a
                        href={draftResult.portalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#15803D] px-3 text-xs font-semibold text-white"
                      >
                        <span>Open portal</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#78716C]">{draftResult.disclaimer}</p>
                  <textarea
                    rows={12}
                    value={draftResult.draftBody}
                    onChange={(e) =>
                      setDraftResult((prev) => (prev ? { ...prev, draftBody: e.target.value } : null))
                    }
                    className="w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] p-3.5 text-xs leading-relaxed text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
                  />
                </div>
              ) : (
                <div className="flex min-h-[260px] flex-col items-center justify-center text-center text-xs text-[#78716C]">
                  <p className="font-semibold text-[#141413]">Your editable draft appears here</p>
                  <p className="mt-1 max-w-xs">
                    Select a tracked case and escalation channel (Jal Board, Ward Office, SPCB, CPGRAMS, or RTI) to generate a factual, statute-cited letter.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SolvePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#78716C]">Loading guides...</div>}>
      <SolveHubInner />
    </Suspense>
  );
}
