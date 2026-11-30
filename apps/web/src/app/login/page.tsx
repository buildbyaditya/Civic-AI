"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { User, Building2, Shield, ArrowRight, Check } from "lucide-react";
import { DEMO_PROFILES, useCivic, type UserRole } from "@/lib/store";

const ROLES: {
  role: UserRole;
  title: string;
  desc: string;
  idLabel: string;
  destination: string;
  icon: React.ComponentType<{ className?: string }>;
  points: string[];
}[] = [
  {
    role: "citizen",
    title: "Citizen",
    desc: "Snap one photo, report automatically",
    idLabel: "Mobile number or email",
    destination: "/report",
    icon: User,
    points: [
      "Take or upload a photo — or speak via Civic AI Live — to report water leaks, drainage, sewage, waste, burning, or potholes automatically",
      "View local 500m AQI, water & drainage guides, and 4-stream SWM 2026 waste sorting steps",
      "Track resolution SLA and draft official municipal, Jal Board, SPCB, or RTI follow-ups",
    ],
  },
  {
    role: "municipality",
    title: "Municipality",
    desc: "Ward desk + Civic AI Sarthi",
    idLabel: "Official Officer / Ward ID",
    destination: "/municipality",
    icon: Building2,
    points: [
      "Civic AI Sarthi daily briefing showing today's water, drainage, waste & air reports and what to do first",
      "Plain-language summary, live voice commands, and one-tap dispatch CTAs for every case",
      "Upload after-work photos verified by Civic AI before/after comparison before closing",
    ],
  },
  {
    role: "admin",
    title: "Admin",
    desc: "City SLAs, portals & audits",
    idLabel: "Administrator ID",
    destination: "/admin",
    icon: Shield,
    points: [
      "Set GRAP air-emergency SLAs, waste SLAs, pothole SLAs, and human-review rules",
      "Maintain verified ULB, SPCB, CPGRAMS, and RTI portal directories",
      "Review append-only audit logs and privacy redaction status across cities",
    ],
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { signInAsRole, session } = useCivic();
  const [role, setRole] = useState<UserRole>(session?.role ?? "citizen");
  const [name, setName] = useState<string>(DEMO_PROFILES[session?.role ?? "citizen"].name);
  const [identifier, setIdentifier] = useState<string>(
    DEMO_PROFILES[session?.role ?? "citizen"].identifier
  );
  const [passcode, setPasscode] = useState("••••••••");

  const active = ROLES.find((r) => r.role === role) ?? ROLES[0];

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setName(DEMO_PROFILES[nextRole].name);
    setIdentifier(DEMO_PROFILES[nextRole].identifier);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signInAsRole(role, name, identifier);
    router.push(active.destination);
  };

  return (
    <div className="mx-auto max-w-5xl py-2 sm:py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left Editorial Column */}
        <div className="space-y-5 lg:col-span-5">
          <h1 className="font-editorial text-4xl leading-tight text-[#141413] sm:text-5xl">
            Sign in to your workspace.
          </h1>
          <p className="text-sm leading-relaxed text-[#57534E]">
            Choose your role to open the interface designed for your day — citizen reporting,
            municipal ward operations with Civic AI Sarthi, or platform governance.
          </p>

          <ul className="space-y-3 border-t border-[#E5E2DA] pt-5 text-sm text-[#44403C]">
            {active.points.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5">
                <Check className="mt-1 h-4 w-4 shrink-0 text-[#15803D]" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Clean Sign-In Sheet */}
        <div className="civic-surface rounded-2xl p-5 sm:p-8 lg:col-span-7">
          <div className="text-xs font-medium text-[#78716C]">Select role</div>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {ROLES.map((r) => {
              const Icon = r.icon;
              const isSelected = role === r.role;
              return (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => handleRoleChange(r.role)}
                  className={`flex min-h-20 flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                    isSelected
                      ? "border-[#141413] bg-[#141413] text-white"
                      : "border-[#E5E2DA] bg-[#F6F5F0] text-[#141413] hover:bg-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <div>
                    <div className="text-xs font-bold sm:text-sm">{r.title}</div>
                    <div
                      className={`mt-0.5 hidden text-[11px] leading-tight sm:block ${
                        isSelected ? "text-stone-300" : "text-[#78716C]"
                      }`}
                    >
                      {r.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4 border-t border-[#E5E2DA] pt-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs font-medium text-[#44403C]">
                <span>Full name</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 text-sm text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-[#44403C]">
                <span>{active.idLabel}</span>
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 text-sm text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-[#44403C]">
              <span>{role === "citizen" ? "OTP (demo pre-filled)" : "Access code (demo pre-filled)"}</span>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[#E5E2DA] bg-[#FAFAF8] px-3.5 text-sm text-[#141413] outline-none focus:border-[#141413] focus:bg-white"
              />
            </label>

            <button
              type="submit"
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#292524]"
            >
              <span>Continue as {active.title}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
