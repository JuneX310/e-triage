"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Scale,
  Leaf,
  DollarSign,
  ShieldAlert,
  Trash2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  ScanLine,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react";
import { EWASTE_PROFILES, type DeviceCategory, type TriageVerdict } from "@/data/ewaste-factors";
import type { TriageResult } from "@/types/triage";

interface ImpactDashboardViewProps {
  history: TriageResult[];
  onDeleteEntry: (id: string) => void;
  onResetDemoData: () => void;
  onClearAll: () => void;
  onNavigateScanner: () => void;
  onInspectEntry: (entry: TriageResult) => void;
}

const VERDICT_CHART_COLORS: Record<TriageVerdict, string> = {
  REPAIR: "var(--chart-repair)",
  SALVAGE: "var(--chart-salvage)",
  RECYCLE: "var(--chart-recycle)",
};

const VERDICT_VARS: Record<
  TriageVerdict,
  { bg: string; border: string; text: string }
> = {
  REPAIR: {
    bg: "var(--repair-bg)",
    border: "var(--repair-border)",
    text: "var(--repair-text)",
  },
  SALVAGE: {
    bg: "var(--salvage-bg)",
    border: "var(--salvage-border)",
    text: "var(--salvage-text)",
  },
  RECYCLE: {
    bg: "var(--recycle-bg)",
    border: "var(--recycle-border)",
    text: "var(--recycle-text)",
  },
};

const SCALE_PRESETS = [
  { label: "1 University Campus — 150/mo", devicesPerMonth: 150 },
  { label: "10 Repair Shops — 800/mo", devicesPerMonth: 800 },
  { label: "1 Mid-Size City — 5,000/mo", devicesPerMonth: 5000 },
];

const ORDS_CATEGORY_MAP: Record<DeviceCategory, string> = {
  laptop: "Laptop",
  smartphone: "Mobile",
  router_modem: "Networking",
  charger_adapter: "Power Supply / Charger",
  desktop_component: "Desktop Computer",
  peripheral: "Computer Peripheral",
  monitor_display: "Flat Screen",
  large_appliance: "Large Appliance",
  other_electronics: "Miscellaneous",
};

const KNOWN_BRANDS = [
  "Apple",
  "Dell",
  "Lenovo",
  "ThinkPad",
  "HP",
  "Asus",
  "Acer",
  "MSI",
  "Samsung",
  "Sony",
  "LG",
  "NVIDIA",
  "AMD",
  "Intel",
  "TP-Link",
  "Netgear",
  "Linksys",
  "Cisco",
  "Anker",
  "Logitech",
  "Microsoft",
  "Google",
  "Xiaomi",
  "Huawei",
];

function extractBrand(deviceName: string): string {
  const lower = deviceName.toLowerCase();
  for (const brand of KNOWN_BRANDS) {
    if (lower.includes(brand.toLowerCase())) {
      return brand === "ThinkPad" ? "Lenovo" : brand;
    }
  }
  return "Unknown";
}

function extractYear(deviceName: string): string {
  const match = deviceName.match(/\b(199\d|20[0-3]\d)\b/);
  return match ? match[1] : "";
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatCompactUsd(amount: number): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}M`;
  }
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

function formatShortDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ImpactDashboardView({
  history,
  onDeleteEntry,
  onResetDemoData,
  onClearAll,
  onNavigateScanner,
  onInspectEntry,
}: ImpactDashboardViewProps) {
  const [devicesPerMonth, setDevicesPerMonth] = useState<number>(800);

  const kpis = useMemo(() => {
    const totalWeightKg = history.reduce((sum, item) => sum + item.impact.weightDivertedKg, 0);
    const totalCo2Kg = history.reduce((sum, item) => sum + item.impact.co2AvoidedKg, 0);
    const totalValueUsd = history.reduce(
      (sum, item) => sum + item.impact.estimatedValueSavedUsd,
      0
    );
    const hazardousCount = history.filter(
      (item) => item.safetyAlert.level === "MEDIUM" || item.safetyAlert.level === "HIGH"
    ).length;

    return {
      totalWeightKg,
      totalCo2Kg,
      totalValueUsd,
      hazardousCount,
    };
  }, [history]);

  const verdictBreakdown = useMemo(() => {
    const verdicts: TriageVerdict[] = ["REPAIR", "SALVAGE", "RECYCLE"];
    return verdicts.map((verdict) => {
      const items = history.filter((h) => h.verdict === verdict);
      return {
        verdict,
        count: items.length,
        co2Kg: Math.round(items.reduce((s, i) => s + i.impact.co2AvoidedKg, 0) * 10) / 10,
        valueUsd: items.reduce((s, i) => s + i.impact.estimatedValueSavedUsd, 0),
        weightKg:
          Math.round(items.reduce((s, i) => s + i.impact.weightDivertedKg, 0) * 100) / 100,
        color: VERDICT_CHART_COLORS[verdict],
      };
    });
  }, [history]);

  const pieData = useMemo(
    () => verdictBreakdown.filter((entry) => entry.count > 0),
    [verdictBreakdown]
  );

  const scaleProjection = useMemo(() => {
    const usingHistory = history.length > 0;
    let avgWeightKg: number;
    let avgCo2Kg: number;
    let avgValueUsd: number;

    if (usingHistory) {
      avgWeightKg = kpis.totalWeightKg / history.length;
      avgCo2Kg = kpis.totalCo2Kg / history.length;
      avgValueUsd = kpis.totalValueUsd / history.length;
    } else {
      const profiles = Object.values(EWASTE_PROFILES);
      avgWeightKg =
        profiles.reduce((s, p) => s + p.avgWeightKg, 0) / profiles.length;
      avgCo2Kg =
        profiles.reduce(
          (s, p) =>
            s +
            (p.manufacturingCo2Kg * 0.7 +
              p.manufacturingCo2Kg * 0.35 +
              p.recycleCo2Kg) /
              3,
          0
        ) / profiles.length;
      avgValueUsd = 38;
    }

    const annualDevices = devicesPerMonth * 12;
    const annualWeightTons = (annualDevices * avgWeightKg) / 1000;
    const annualCo2Tons = (annualDevices * avgCo2Kg) / 1000;
    const annualValueUsd = annualDevices * avgValueUsd;

    return {
      usingHistory,
      avgWeightKg,
      avgCo2Kg,
      avgValueUsd,
      annualDevices,
      annualWeightTons,
      annualCo2Tons,
      annualValueUsd,
    };
  }, [history.length, kpis.totalWeightKg, kpis.totalCo2Kg, kpis.totalValueUsd, devicesPerMonth]);

  const handleExportAllJson = () => {
    const payload = {
      application: "E-Triage Impact Ledger",
      exportedAt: new Date().toISOString(),
      summary: {
        totalScans: history.length,
        totalWeightDivertedKg: Number(kpis.totalWeightKg.toFixed(2)),
        totalCo2AvoidedKg: Number(kpis.totalCo2Kg.toFixed(1)),
        totalValueRecoveredUsd: kpis.totalValueUsd,
        hazardousItemsFlagged: kpis.hazardousCount,
      },
      records: history,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `e-triage-impact-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportOrdsCsv = () => {
    const header = [
      "id",
      "data_provider",
      "country",
      "partner_product_category",
      "product_category",
      "brand",
      "year_of_manufacture",
      "repair_status",
      "repair_barrier_if_end_of_life",
      "problem",
      "event_date",
    ];

    const rows = history.map((item) => {
      const repairStatus = item.verdict === "REPAIR" ? "Repairable" : "End of life";
      const barrier =
        item.verdict === "REPAIR"
          ? ""
          : item.verdict === "SALVAGE"
            ? "Repair costs too high / spare parts salvage"
            : item.safetyAlert.level === "HIGH"
              ? "Safety hazard"
              : "Sealed / non-repairable";

      return [
        item.id,
        "E-Triage",
        "",
        EWASTE_PROFILES[item.category]?.label ?? item.category,
        ORDS_CATEGORY_MAP[item.category] ?? "Miscellaneous",
        extractBrand(item.deviceName),
        extractYear(item.deviceName),
        repairStatus,
        barrier,
        (item.symptom || item.verdictRationale).replace(/\s+/g, " ").trim(),
        item.timestamp.slice(0, 10),
      ]
        .map((cell) => escapeCsvCell(String(cell)))
        .join(",");
    });

    const csv = [header.join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `e-triage-ords-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[1.35rem] font-bold tracking-tight text-[var(--text-primary)]">
            Impact Dashboard
          </h1>
          <p className="mt-0.5 text-[13.5px] text-[var(--text-secondary)]">
            Cumulative e-waste diversion, avoided emissions, and recovered component value stored
            locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAllJson}
            disabled={history.length === 0}
            className="ft-btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleExportOrdsCsv}
            disabled={history.length === 0}
            title="Export in Open Repair Data Standard (ORDS) CSV format"
            className="ft-btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Export ORDS CSV
          </button>
          <button
            type="button"
            onClick={onResetDemoData}
            className="ft-btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold text-[var(--text-secondary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Seed Data
          </button>
          <button
            type="button"
            onClick={onClearAll}
            disabled={history.length === 0}
            className="ft-btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold text-[var(--text-secondary)] hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="ft-card p-5">
          <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--text-secondary)]">
            <span>Total E-Waste Diverted</span>
            <Scale className="h-4 w-4 text-[var(--text-muted)]" />
          </div>
          <div className="mt-2.5 font-mono text-[1.85rem] leading-none font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
            {kpis.totalWeightKg.toFixed(2)}
            <span className="ml-1.5 text-sm font-normal text-[var(--text-muted)]">kg</span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {history.length} logged {history.length === 1 ? "device" : "devices"}
          </p>
        </div>

        <div className="ft-card p-5">
          <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--text-secondary)]">
            <span>CO₂ Avoided</span>
            <Leaf className="h-4 w-4" style={{ color: "var(--repair-dot)" }} />
          </div>
          <div
            className="mt-2.5 font-mono text-[1.85rem] leading-none font-bold tracking-tight tabular-nums"
            style={{ color: "var(--repair-text)" }}
          >
            {kpis.totalCo2Kg.toFixed(1)}
            <span className="ml-1.5 text-sm font-normal text-[var(--text-muted)]">kg</span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            ~{Math.round(kpis.totalCo2Kg * 4.1)} km passenger car equivalent
          </p>
        </div>

        <div className="ft-card p-5">
          <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--text-secondary)]">
            <span>Value Recovered</span>
            <DollarSign className="h-4 w-4" style={{ color: "var(--salvage-dot)" }} />
          </div>
          <div
            className="mt-2.5 font-mono text-[1.85rem] leading-none font-bold tracking-tight tabular-nums"
            style={{ color: "var(--salvage-text)" }}
          >
            ${kpis.totalValueUsd.toLocaleString()}
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Parts &amp; repair savings estimate
          </p>
        </div>

        <div className="ft-card p-5">
          <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--text-secondary)]">
            <span>Hazardous Items Flagged</span>
            <ShieldAlert className="h-4 w-4" style={{ color: "var(--danger-dot)" }} />
          </div>
          <div
            className="mt-2.5 font-mono text-[1.85rem] leading-none font-bold tracking-tight tabular-nums"
            style={{ color: "var(--danger-text)" }}
          >
            {kpis.hazardousCount}
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Medium or high safety advisories
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Verdict Distribution Card */}
        <div className="ft-card flex flex-col justify-between lg:col-span-5">
          <div className="ft-card-header">
            <h2 className="text-[1.1rem] font-bold tracking-tight text-[var(--text-primary)]">
              Verdict Distribution
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Breakdown across REPAIR, SALVAGE, and RECYCLE
            </p>
          </div>

          <div className="p-5">

          {pieData.length > 0 ? (
            <div className="mt-3 flex flex-col items-center">
              <div className="h-[185px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="count"
                      nameKey="verdict"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={76}
                      paddingAngle={3}
                      stroke="var(--bg-surface)"
                      strokeWidth={2}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.verdict} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--tooltip-bg)",
                        borderColor: "var(--tooltip-border)",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontFamily: "var(--font-geist-mono), monospace",
                        color: "var(--tooltip-text)",
                      }}
                      itemStyle={{ color: "var(--tooltip-text)" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Segmented CategoryBar */}
              <div className="mt-1.5 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--bg-muted)]">
                {pieData.map((item) => {
                  const pct = (item.count / Math.max(1, history.length)) * 100;
                  return (
                    <div
                      key={item.verdict}
                      title={`${item.verdict}: ${item.count} (${Math.round(pct)}%)`}
                      style={{ width: `${pct}%`, backgroundColor: item.color }}
                      className="h-full transition-all duration-300"
                    />
                  );
                })}
              </div>

              <div className="mt-3 grid w-full grid-cols-3 gap-2">
                {verdictBreakdown.map((item) => (
                  <div
                    key={item.verdict}
                    className="flex flex-col items-center rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] py-1.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                        {item.verdict}
                      </span>
                    </div>
                    <span className="mt-0.5 font-mono text-sm font-semibold text-[var(--text-primary)] tabular-nums">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-[220px] items-center justify-center text-xs text-[var(--text-muted)]">
              No logged scans yet.
            </div>
          )}
          </div>
        </div>

        {/* BarChart: CO2 Avoided & Value Recovered by Verdict */}
        <div className="ft-card lg:col-span-7">
          <div className="ft-card-header">
            <h2 className="text-[1.1rem] font-bold tracking-tight text-[var(--text-primary)]">
              Impact by Verdict Pathway
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              CO₂ avoided (kg) and value recovered ($) grouped by recommendation
            </p>
          </div>

          <div className="p-5">
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={verdictBreakdown}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--chart-grid)"
                  vertical={false}
                />
                <XAxis
                  dataKey="verdict"
                  tick={{ fill: "var(--chart-axis)", fontSize: 11, fontFamily: "monospace" }}
                  axisLine={{ stroke: "var(--chart-axis-line)" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--chart-axis)", fontSize: 11, fontFamily: "monospace" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--chart-cursor)" }}
                  contentStyle={{
                    backgroundColor: "var(--tooltip-bg)",
                    borderColor: "var(--tooltip-border)",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontFamily: "var(--font-geist-mono), monospace",
                    color: "var(--tooltip-text)",
                  }}
                />
                <Bar
                  dataKey="co2Kg"
                  name="CO₂ Avoided (kg)"
                  fill="var(--chart-repair)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={40}
                />
                <Bar
                  dataKey="valueUsd"
                  name="Value Recovered ($)"
                  fill="var(--chart-value)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          </div>
        </div>
      </div>

      {/* Deploy at Scale — Annual Impact Projection */}
      <section className="ft-card">
        <div className="ft-card-header flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-[1.1rem] font-bold tracking-tight text-[var(--text-primary)]">
                Deploy at Scale — Annual Impact Projection
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Extrapolate annual diversion, carbon savings, and recovered value from per-device
              triage ratios
            </p>
          </div>
          <div className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 font-mono text-xs text-[var(--text-primary)] tabular-nums">
            <span className="font-bold text-[var(--accent-text)]">
              {devicesPerMonth.toLocaleString("en-US")}
            </span>{" "}
            devices/mo{" "}
            <span className="text-[var(--text-muted)]">
              ({scaleProjection.annualDevices.toLocaleString("en-US")}/yr)
            </span>
          </div>
        </div>

        <div className="p-5">
        {/* Presets & Range Slider */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {SCALE_PRESETS.map((preset) => {
              const isActive = devicesPerMonth === preset.devicesPerMonth;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setDevicesPerMonth(preset.devicesPerMonth)}
                  style={
                    isActive
                      ? {
                          backgroundColor: "var(--nav-active-bg)",
                          color: "var(--nav-active-text)",
                          borderColor: "var(--nav-active-border)",
                        }
                      : undefined
                  }
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                    isActive
                      ? "font-semibold"
                      : "border-[var(--border)] bg-[var(--bg-subtle)] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
            <input
              type="range"
              min={50}
              max={10000}
              step={50}
              value={devicesPerMonth}
              onChange={(e) => setDevicesPerMonth(Number(e.target.value))}
              aria-label="Devices triaged per month"
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[var(--border-strong)] accent-[var(--accent)]"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
              <span>50 / mo</span>
              <span>2,500 / mo</span>
              <span>5,000 / mo</span>
              <span>7,500 / mo</span>
              <span>10,000 / mo</span>
            </div>
          </div>
        </div>

        {/* 3 Annual Projected KPIs */}
        <div className="mt-3.5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-3">
            <div className="text-[11.5px] text-[var(--text-secondary)]">
              Projected E-Waste Diverted
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums">
              {scaleProjection.annualWeightTons.toFixed(1)}{" "}
              <span className="text-xs font-normal text-[var(--text-muted)]">metric tons/yr</span>
            </div>
          </div>

          <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-3">
            <div className="text-[11.5px] text-[var(--text-secondary)]">
              Projected CO₂ Avoided
            </div>
            <div
              className="mt-1 font-mono text-xl font-bold tabular-nums"
              style={{ color: "var(--repair-text)" }}
            >
              {scaleProjection.annualCo2Tons.toFixed(1)}{" "}
              <span className="text-xs font-normal text-[var(--text-muted)]">metric tons/yr</span>
            </div>
          </div>

          <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-3">
            <div className="text-[11.5px] text-[var(--text-secondary)]">
              Projected Recoverable Value
            </div>
            <div
              className="mt-1 font-mono text-xl font-bold tabular-nums"
              style={{ color: "var(--salvage-text)" }}
            >
              {formatCompactUsd(scaleProjection.annualValueUsd)}
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">/yr</span>
            </div>
          </div>
        </div>

        <p className="mt-3 font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
          {scaleProjection.usingHistory
            ? `Baseline from ${history.length} logged ${history.length === 1 ? "scan" : "scans"}: ${scaleProjection.avgWeightKg.toFixed(2)} kg · ${scaleProjection.avgCo2Kg.toFixed(1)} kg CO₂ · $${Math.round(scaleProjection.avgValueUsd)} per device`
            : `Baseline from UN E-waste Monitor category averages: ${scaleProjection.avgWeightKg.toFixed(2)} kg · ${scaleProjection.avgCo2Kg.toFixed(1)} kg CO₂ · $${Math.round(scaleProjection.avgValueUsd)} per device`}
        </p>
        </div>
      </section>

      {/* Scan History Table */}
      <div className="ft-card">
        <div className="ft-card-header flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[1.1rem] font-bold tracking-tight text-[var(--text-primary)]">
              Scan History
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Click any row to reopen its full diagnostic report in the Scanner view
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--text-muted)] tabular-nums">
            {history.length} {history.length === 1 ? "record" : "records"}
          </span>
        </div>

        <div className="p-5">

        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] py-10 text-center">
            <p className="text-[13px] text-[var(--text-secondary)]">No diagnostics logged yet.</p>
            <button
              type="button"
              onClick={onNavigateScanner}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <ScanLine className="h-3.5 w-3.5" />
              Open Scanner
            </button>
          </div>
        ) : (
          <div className="max-h-[380px] overflow-auto">
            <table className="w-full min-w-[760px] text-left text-[12.5px]">
              <thead className="sticky top-0 z-10 bg-[var(--bg-surface)]">
                <tr className="border-b border-[var(--border)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-semibold">Device</th>
                  <th className="py-2 pr-4 font-semibold">Verdict</th>
                  <th className="py-2 pr-4 font-semibold">Hazard</th>
                  <th className="py-2 pr-4 text-right font-semibold">Weight</th>
                  <th className="py-2 pr-4 text-right font-semibold">CO₂ Saved</th>
                  <th className="py-2 pr-4 text-right font-semibold">Value</th>
                  <th className="py-2 pr-4 font-semibold">Logged</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {history.map((item) => {
                  const vVars = VERDICT_VARS[item.verdict];
                  const hazardVars =
                    item.safetyAlert.level === "HIGH"
                      ? {
                          bg: "var(--danger-bg)",
                          border: "var(--danger-border)",
                          text: "var(--danger-text)",
                        }
                      : item.safetyAlert.level === "MEDIUM"
                        ? {
                            bg: "var(--salvage-bg)",
                            border: "var(--salvage-border)",
                            text: "var(--salvage-text)",
                          }
                        : {
                            bg: "var(--bg-subtle)",
                            border: "var(--border)",
                            text: "var(--text-secondary)",
                          };

                  return (
                    <tr
                      key={item.id}
                      onClick={() => onInspectEntry(item)}
                      className="group cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                    >
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                          <span>{item.deviceName}</span>
                          {item.id.startsWith("seed-") && (
                            <span className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                              DEMO
                            </span>
                          )}
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {EWASTE_PROFILES[item.category]?.label ?? item.category}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className="inline-flex rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold"
                          style={{
                            backgroundColor: vVars.bg,
                            borderColor: vVars.border,
                            color: vVars.text,
                          }}
                        >
                          {item.verdict}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className="inline-flex rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold"
                          style={{
                            backgroundColor: hazardVars.bg,
                            borderColor: hazardVars.border,
                            color: hazardVars.text,
                          }}
                        >
                          {item.safetyAlert.level}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono text-[var(--text-secondary)] tabular-nums">
                        {item.impact.weightDivertedKg.toFixed(2)} kg
                      </td>
                      <td
                        className="py-2.5 pr-4 text-right font-mono font-medium tabular-nums"
                        style={{ color: "var(--repair-text)" }}
                      >
                        {item.impact.co2AvoidedKg.toFixed(1)} kg
                      </td>
                      <td
                        className="py-2.5 pr-4 text-right font-mono font-medium tabular-nums"
                        style={{ color: "var(--salvage-text)" }}
                      >
                        ${item.impact.estimatedValueSavedUsd}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {formatShortDate(item.timestamp)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteEntry(item.id);
                          }}
                          aria-label={`Delete ${item.deviceName}`}
                          className="inline-flex items-center justify-center rounded border border-transparent p-1.5 text-[var(--text-muted)] transition-colors hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
