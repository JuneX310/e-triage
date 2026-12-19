"use client";

import { useState, useMemo, useCallback, useSyncExternalStore, useRef, useEffect } from "react";
import { TopNav } from "@/components/TopNav";
import { ETriageLogo } from "@/components/ETriageLogo";
import { ScannerView } from "@/components/ScannerView";
import { ImpactDashboardView } from "@/components/ImpactDashboardView";
import { MethodologyView } from "@/components/MethodologyView";
import { SEED_HISTORY } from "@/data/demo-samples";
import type { TabView, TriageResult } from "@/types/triage";

const STORAGE_KEY = "etriage_impact_history_v1";
const STORAGE_EVENT = "etriage-history-updated";
const THEME_KEY = "etriage_theme";
const THEME_EVENT = "etriage-theme-updated";

const TAB_LABELS: Record<TabView, string> = {
  scanner: "Device Scanner",
  dashboard: "Impact Dashboard",
  methodology: "Methodology & Factors",
};

let cachedRaw: string | null = null;
let cachedHistory: TriageResult[] = SEED_HISTORY;

function readHistorySnapshot(): TriageResult[] {
  if (typeof window === "undefined") return SEED_HISTORY;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const serialized = JSON.stringify(SEED_HISTORY);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedHistory = SEED_HISTORY;
      return cachedHistory;
    }
    if (raw !== cachedRaw) {
      const parsed = JSON.parse(raw);
      cachedRaw = raw;
      cachedHistory = Array.isArray(parsed) ? (parsed as TriageResult[]) : SEED_HISTORY;
    }
    return cachedHistory;
  } catch {
    return SEED_HISTORY;
  }
}

function getServerHistorySnapshot(): TriageResult[] {
  return SEED_HISTORY;
}

function subscribeHistory(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(STORAGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STORAGE_EVENT, handler);
  };
}

function writeHistory(next: TriageResult[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedHistory = next;
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function readThemeSnapshot(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): "light" | "dark" {
  return "light";
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(THEME_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(THEME_EVENT, handler);
  };
}

function applyTheme(next: "light" | "dark") {
  if (typeof document === "undefined") return;
  if (next === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ETriageApp() {
  const [activeTab, setActiveTab] = useState<TabView>("scanner");
  const [isTabSwitching, setIsTabSwitching] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [transitionTarget, setTransitionTarget] = useState<TabView>("scanner");
  const fadeTimerRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<number | null>(null);

  const [activeResult, setActiveResult] = useState<TriageResult | null>(null);
  const [inspectNonce, setInspectNonce] = useState(0);

  const history = useSyncExternalStore(
    subscribeHistory,
    readHistorySnapshot,
    getServerHistorySnapshot
  );

  const theme = useSyncExternalStore(
    subscribeTheme,
    readThemeSnapshot,
    getServerThemeSnapshot
  );

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const loggedIds = useMemo(() => new Set(history.map((item) => item.id)), [history]);

  const handleTabChange = useCallback(
    (nextTab: TabView) => {
      if (nextTab === activeTab && !isTabSwitching) return;
      setTransitionTarget(nextTab);
      setActiveTab(nextTab);
      setIsFadingOut(false);
      setIsTabSwitching(true);

      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }

      fadeTimerRef.current = window.setTimeout(() => {
        setIsFadingOut(true);
        fadeTimerRef.current = null;
      }, 550);

      transitionTimerRef.current = window.setTimeout(() => {
        setIsTabSwitching(false);
        setIsFadingOut(false);
        transitionTimerRef.current = null;
      }, 700);
    },
    [activeTab, isTabSwitching]
  );

  const handleToggleTheme = useCallback(() => {
    const next = readThemeSnapshot() === "dark" ? "light" : "dark";
    applyTheme(next);
  }, []);

  const handleLogResult = useCallback((result: TriageResult) => {
    const current = readHistorySnapshot();
    if (current.some((item) => item.id === result.id)) return;
    writeHistory([result, ...current]);
  }, []);

  const handleDeleteEntry = useCallback((id: string) => {
    const current = readHistorySnapshot();
    writeHistory(current.filter((item) => item.id !== id));
  }, []);

  const handleResetDemoData = useCallback(() => {
    writeHistory(SEED_HISTORY);
  }, []);

  const handleClearAll = useCallback(() => {
    writeHistory([]);
  }, []);

  const handleInspectEntry = useCallback(
    (entry: TriageResult) => {
      setActiveResult(entry);
      setInspectNonce((n) => n + 1);
      handleTabChange("scanner");
    },
    [handleTabChange]
  );

  return (
    <div className="flex min-h-screen flex-col text-[var(--text-primary)]">
      <TopNav
        activeTab={activeTab}
        onTabChange={handleTabChange}
        loggedCount={history.length}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isTransitioning={isTabSwitching}
      />

      <main className="relative mx-auto w-full max-w-[1340px] flex-1 px-4 py-5 sm:px-6 sm:py-6 print:max-w-none print:p-0">
        {/* Refined Interstitial Tab Transition Overlay */}
        {isTabSwitching && (
          <div
            role="status"
            aria-live="polite"
            className={`no-print fixed inset-0 z-30 flex items-center justify-center bg-[var(--bg-app)]/70 backdrop-blur-[2px] transition-opacity duration-150 ease-out ${
              isFadingOut ? "opacity-0" : "opacity-100"
            }`}
          >
            <div className="ft-card flex w-[260px] flex-col items-center gap-3 px-6 py-5">
              <ETriageLogo size={42} />
              <div className="text-center">
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {TAB_LABELS[transitionTarget]}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  Synchronizing view...
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                <div key={transitionTarget} className="ft-tab-fill h-full rounded-full" />
              </div>
            </div>
          </div>
        )}

        {/* Keep ScannerView mounted across tab switches so uploads, symptoms, and in-progress scans are preserved */}
        <div className={activeTab === "scanner" ? "block" : "hidden"}>
          <ScannerView
            result={activeResult}
            onResultChange={setActiveResult}
            inspectNonce={inspectNonce}
            onLogResult={handleLogResult}
            loggedIds={loggedIds}
            onNavigateDashboard={() => handleTabChange("dashboard")}
          />
        </div>

        {activeTab === "dashboard" && (
          <ImpactDashboardView
            history={history}
            onDeleteEntry={handleDeleteEntry}
            onResetDemoData={handleResetDemoData}
            onClearAll={handleClearAll}
            onNavigateScanner={() => handleTabChange("scanner")}
            onInspectEntry={handleInspectEntry}
          />
        )}

        {activeTab === "methodology" && <MethodologyView />}
      </main>
    </div>
  );
}
