"use client";

import { ScanLine, BarChart3, BookOpen, Sun, Moon } from "lucide-react";
import { ETriageLogo } from "@/components/ETriageLogo";
import type { TabView } from "@/types/triage";

interface TopNavProps {
  activeTab: TabView;
  onTabChange: (tab: TabView) => void;
  loggedCount: number;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  isTransitioning?: boolean;
}

const NAV_ITEMS: { id: TabView; label: string; icon: typeof ScanLine }[] = [
  { id: "scanner", label: "Scanner", icon: ScanLine },
  { id: "dashboard", label: "Impact Dashboard", icon: BarChart3 },
  { id: "methodology", label: "Methodology", icon: BookOpen },
];

export function TopNav({
  activeTab,
  onTabChange,
  loggedCount,
  theme,
  onToggleTheme,
  isTransitioning = false,
}: TopNavProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-topbar)] backdrop-blur-sm">
      {isTransitioning && (
        <div
          role="progressbar"
          aria-label="Switching view"
          className="absolute inset-x-0 top-0 h-[2px] overflow-hidden"
        >
          <div className="ft-progress-bar h-full w-full" />
        </div>
      )}

      <div className="mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand with E-Triage SVG Mark */}
        <button
          type="button"
          onClick={() => onTabChange("scanner")}
          className="flex items-center gap-2.5 text-left"
        >
          <ETriageLogo size={36} />
          <span className="text-[17px] font-bold leading-none tracking-tight text-[var(--text-primary)]">
            E-TRIAGE
          </span>
        </button>

        {/* Navigation Tabs + Theme Toggle */}
        <div className="flex items-center gap-2">
          <nav
            aria-label="Primary Navigation"
            className="flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-1"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  style={
                    isActive
                      ? {
                          backgroundColor: "var(--nav-active-bg)",
                          color: "var(--nav-active-text)",
                          borderColor: "var(--nav-active-border)",
                        }
                      : undefined
                  }
                  className={`flex items-center gap-2 rounded-[4px] border px-3 py-1.5 text-[13px] transition-colors ${
                    isActive
                      ? "font-semibold"
                      : "border-transparent font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon
                    className="h-3.5 w-3.5 shrink-0"
                    style={{
                      color: isActive ? "var(--nav-active-icon)" : "var(--text-muted)",
                    }}
                  />
                  <span>{label}</span>
                  {id === "dashboard" && (
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
                      style={
                        isActive
                          ? {
                              backgroundColor: "var(--nav-active-badge-bg)",
                              color: "var(--nav-active-badge-text)",
                            }
                          : {
                              backgroundColor: "var(--bg-muted)",
                              color: "var(--text-secondary)",
                            }
                      }
                    >
                      {loggedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="ft-btn-secondary flex h-9 w-9 items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
