"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import {
  Home,
  Map as MapIcon,
  Camera,
  BookOpen,
  FileText,
  Building2,
  Shield,
  Menu,
  X,
  WifiOff,
  LogIn,
  Settings,
} from "lucide-react";
import { useCivic, type UserRole } from "@/lib/store";

interface NavItem {
  href: string;
  labelEn: string;
  labelHi: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  citizen: [
    { href: "/", labelEn: "Home", labelHi: "होम", icon: Home },
    { href: "/map", labelEn: "Map", labelHi: "मैप", icon: MapIcon },
    { href: "/report", labelEn: "Report", labelHi: "रिपोर्ट", icon: Camera },
    { href: "/solve", labelEn: "Guides", labelHi: "गाइड", icon: BookOpen },
    { href: "/cases", labelEn: "My Cases", labelHi: "मेरे केस", icon: FileText },
  ],
  municipality: [
    { href: "/municipality", labelEn: "Civic AI Sarthi", labelHi: "सारथी", icon: Building2 },
    { href: "/map", labelEn: "Ward Map", labelHi: "मैप", icon: MapIcon },
    { href: "/cases", labelEn: "Reports", labelHi: "रिपोर्ट्स", icon: FileText },
    { href: "/", labelEn: "Air Quality", labelHi: "वायु गुणवत्ता", icon: Home },
  ],
  admin: [
    { href: "/admin", labelEn: "Admin", labelHi: "एडमिन", icon: Shield },
    { href: "/municipality", labelEn: "Civic AI Sarthi", labelHi: "सारथी", icon: Building2 },
    { href: "/map", labelEn: "Map", labelHi: "मैप", icon: MapIcon },
    { href: "/", labelEn: "Citizen View", labelHi: "नागरिक दृश्य", icon: Home },
  ],
};

const ROLE_NAME: Record<UserRole, string> = {
  citizen: "Citizen",
  municipality: "Municipality",
  admin: "Admin",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    session,
    signInAsRole,
    locale,
    setLocale,
    offlineDrafts,
    apiKeys,
    isOnline,
    simulateOffline,
    setSimulateOffline,
  } = useCivic();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  const activeRole: UserRole = session?.role ?? "citizen";
  const navItems = NAV_BY_ROLE[activeRole];
  const hasSavedKeys = Boolean(apiKeys.civicAiApiKey || apiKeys.googleMapsJsKey);

  useEffect(() => {
    setMobileMenuOpen(false);
    const el = mainRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      el,
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", clearProps: "transform" }
    );
  }, [pathname]);

  const switchRole = (role: UserRole) => {
    signInAsRole(role);
    setMobileMenuOpen(false);
    if (role === "municipality") router.push("/municipality");
    else if (role === "admin") router.push("/admin");
    else router.push("/");
  };

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#141413] pb-24 md:pb-0">
      {/* Clean Minimal Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#E5E2DA] bg-[#FFFFFF]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          {/* Minimal Editorial Wordmark */}
          <Link
            href={activeRole === "municipality" ? "/municipality" : activeRole === "admin" ? "/admin" : "/"}
            className="flex shrink-0 items-center gap-2.5"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#141413] font-display text-xs font-extrabold text-white">
              CA
            </span>
            <span className="font-display text-base font-bold tracking-tight text-[#141413]">
              Civic AI
            </span>
            <span className="hidden rounded bg-[#EFEDE6] px-2 py-0.5 text-[11px] font-medium text-[#44403C] sm:inline-block">
              {ROLE_NAME[activeRole]}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#141413] font-semibold text-white"
                      : "text-[#57534E] hover:bg-[#F6F5F0] hover:text-[#141413]"
                  }`}
                >
                  <span>{locale === "hi" ? item.labelHi : item.labelEn}</span>
                  {item.href === "/cases" && offlineDrafts.length > 0 && (
                    <span className="ml-0.5 rounded-full bg-[#B45309] px-1.5 text-[10px] font-bold text-white">
                      {offlineDrafts.length}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Utilities */}
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <select
              aria-label="Switch workspace role"
              value={activeRole}
              onChange={(e) => switchRole(e.target.value as UserRole)}
              className="h-9 rounded-lg border border-[#E5E2DA] bg-[#F6F5F0] px-2.5 text-xs font-medium text-[#141413] outline-none focus:border-[#141413]"
            >
              <option value="citizen">Citizen</option>
              <option value="municipality">Municipality (Civic AI Sarthi)</option>
              <option value="admin">Admin</option>
            </select>

            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "hi" : "en")}
              className="h-9 rounded-lg border border-[#E5E2DA] bg-white px-2.5 text-xs font-semibold text-[#44403C] hover:border-[#141413]"
            >
              {locale === "en" ? "हिंदी" : "EN"}
            </button>

            <Link
              href="/settings"
              aria-label="API Settings"
              title="API Keys & Settings"
              className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                pathname === "/settings"
                  ? "border-[#141413] bg-[#141413] text-white"
                  : "border-[#E5E2DA] bg-white text-[#141413] hover:border-[#141413]"
              }`}
            >
              <Settings className="h-4 w-4" />
              {hasSavedKeys && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#15803D]" />
              )}
            </Link>

            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E2DA] bg-white px-3 text-xs font-semibold text-[#141413] hover:border-[#141413]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </Link>
          </div>

          {/* Mobile Right Controls (Clean, Uncrowded on 390px) */}
          <div className="flex items-center gap-1.5 md:hidden">
            <Link
              href="/settings"
              aria-label="API Settings"
              className={`relative flex h-9 w-9 items-center justify-center rounded-lg border ${
                pathname === "/settings"
                  ? "border-[#141413] bg-[#141413] text-white"
                  : "border-[#E5E2DA] bg-white text-[#141413]"
              }`}
            >
              <Settings className="h-4 w-4" />
              {hasSavedKeys && (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#15803D]" />
              )}
            </Link>
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-lg border border-[#E5E2DA] bg-[#F6F5F0] px-2.5 text-xs font-semibold text-[#141413]"
            >
              {ROLE_NAME[activeRole]}
            </Link>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E2DA] bg-white text-[#141413]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Role & Settings Sheet */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E5E2DA] bg-white px-4 py-4 md:hidden">
            <div className="space-y-4">
              <div>
                <div className="text-xs font-medium text-[#78716C]">Switch role</div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(["citizen", "municipality", "admin"] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => switchRole(r)}
                      className={`min-h-11 rounded-lg border px-2 text-xs font-semibold ${
                        activeRole === r
                          ? "border-[#141413] bg-[#141413] text-white"
                          : "border-[#E5E2DA] bg-[#F6F5F0] text-[#141413]"
                      }`}
                    >
                      {ROLE_NAME[r]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-[#E5E2DA] pt-3">
                <Link
                  href="/settings"
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#141413] bg-[#141413] px-3 text-xs font-semibold text-white"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>API Keys Settings</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setLocale(locale === "en" ? "hi" : "en")}
                  className="min-h-10 rounded-lg border border-[#E5E2DA] bg-[#F6F5F0] px-3 text-xs font-semibold text-[#141413]"
                >
                  {locale === "en" ? "हिंदी" : "EN"}
                </button>
                <button
                  type="button"
                  onClick={() => setSimulateOffline(!simulateOffline)}
                  className={`min-h-10 rounded-lg border px-3 text-xs font-semibold ${
                    isOnline
                      ? "border-[#E5E2DA] bg-white text-[#44403C]"
                      : "border-amber-400 bg-amber-50 text-amber-900"
                  }`}
                >
                  {isOnline ? "Offline" : "Online"}
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Offline Status Strip */}
      {!isOnline && (
        <div className="flex items-center justify-center gap-2 border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-950">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Offline mode active. Reports save locally and upload once reconnected.</span>
        </div>
      )}

      {/* Main Responsive Viewport */}
      <main ref={mainRef} className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        {children}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-16 border-t border-[#E5E2DA] bg-white py-6 text-xs text-[#78716C]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-semibold text-[#141413]">Civic AI</span> · Web PWA for clean air, water, drainage, waste &amp; climate action
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/settings" className="font-medium text-[#44403C] hover:text-[#141413]">
              API Key Settings
            </Link>
            <button
              type="button"
              onClick={() => setSimulateOffline(!simulateOffline)}
              className="hidden hover:text-[#141413] md:inline"
            >
              {isOnline ? "Simulate Offline PWA" : "Go Back Online"}
            </button>
            <Link href="/login" className="font-medium text-[#0F4C81] hover:underline">
              {session ? `${session.name} (${ROLE_NAME[session.role]}) · Switch` : "Sign in"}
            </Link>
          </div>
        </div>
      </footer>

      {/* Role-Aware Opaque Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        className="fixed inset-x-0 bottom-0 z-40 grid border-t border-[#E5E2DA] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_4px_rgba(20,20,19,0.04)] md:hidden"
      >
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          const shortMobileLabel =
            item.labelEn === "Civic AI Sarthi" ? "Sarthi" : item.labelEn;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium ${
                active ? "font-semibold text-[#141413]" : "text-[#78716C]"
              }`}
            >
              <div
                className={`flex h-8 w-11 items-center justify-center rounded-full transition-colors ${
                  active ? "bg-[#141413] text-white" : "text-[#78716C]"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span className="truncate">{locale === "hi" ? item.labelHi : shortMobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
