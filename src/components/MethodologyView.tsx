"use client";

import { Database, Flame, Cpu, CheckCircle2 } from "lucide-react";
import { EWASTE_PROFILES, type DeviceCategory } from "@/data/ewaste-factors";

export function MethodologyView() {
  const categories = Object.entries(EWASTE_PROFILES) as [
    DeviceCategory,
    (typeof EWASTE_PROFILES)[DeviceCategory],
  ][];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[1.35rem] font-bold tracking-tight text-[var(--text-primary)]">
          Methodology
        </h1>
        <p className="mt-0.5 max-w-2xl text-[13.5px] text-[var(--text-secondary)]">
          E-Triage separates multimodal classification from environmental arithmetic so every
          reported kilogram of CO₂ and critical metal is auditable and reproducible.
        </p>
      </div>

      {/* 3-Card Technical Breakdown */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Card 1 */}
        <article
          className="ft-card flex flex-col justify-between border-t-2"
          style={{ borderTopColor: "var(--recycle-dot)" }}
        >
          <div>
            <div className="ft-card-header flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded border"
                  style={{
                    backgroundColor: "var(--recycle-bg)",
                    borderColor: "var(--recycle-border)",
                    color: "var(--recycle-text)",
                  }}
                >
                  <Database className="h-3.5 w-3.5" />
                </div>
                <h2 className="text-[1rem] font-bold text-[var(--text-primary)]">
                  UN Global E-waste Weights
                </h2>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                01
              </span>
            </div>
            <p className="p-5 pb-0 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Each classified device maps to one of 8 standardized hardware profiles derived from
              UN Global E-waste Monitor mass averages and material composition benchmarks. Every
              category defines average weight (kg) plus recoverable Copper (g), Gold (mg), Lithium
              (g), and Cobalt (g).
            </p>
          </div>
          <div className="p-5 pt-4">
            <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-3 font-mono text-xs text-[var(--text-secondary)]">
              <div className="text-[var(--text-muted)]">{"// laptop profile"}</div>
              <div className="mt-1 font-semibold" style={{ color: "var(--recycle-text)" }}>
                weight: 2.1 kg · Cu: 140g · Au: 220mg
              </div>
              <div className="font-semibold" style={{ color: "var(--recycle-text)" }}>
                Li: 18g · Co: 45g
              </div>
            </div>
          </div>
        </article>

        {/* Card 2 */}
        <article
          className="ft-card flex flex-col justify-between border-t-2"
          style={{ borderTopColor: "var(--repair-dot)" }}
        >
          <div>
            <div className="ft-card-header flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded border"
                  style={{
                    backgroundColor: "var(--repair-bg)",
                    borderColor: "var(--repair-border)",
                    color: "var(--repair-text)",
                  }}
                >
                  <Flame className="h-3.5 w-3.5" />
                </div>
                <h2 className="text-[1rem] font-bold text-[var(--text-primary)]">
                  Manufacturing vs. Recycling CO₂
                </h2>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                02
              </span>
            </div>
            <p className="p-5 pb-0 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Most electronics lifecycle emissions occur during upstream semiconductor fabrication
              and mining rather than end-of-life disposal. E-Triage applies conservative multipliers
              per verdict to compute avoided CO₂e:
            </p>
          </div>

          <div className="p-5 pt-4">
            <div className="space-y-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-3 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold" style={{ color: "var(--repair-text)" }}>
                  REPAIR
                </span>
                <span className="text-[var(--text-primary)]">0.70 × manufacturingCo2Kg</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold" style={{ color: "var(--salvage-text)" }}>
                  SALVAGE
                </span>
                <span className="text-[var(--text-primary)]">0.35 × manufacturingCo2Kg</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold" style={{ color: "var(--recycle-text)" }}>
                  RECYCLE
                </span>
                <span className="text-[var(--text-primary)]">1.00 × recycleCo2Kg</span>
              </div>
            </div>
          </div>
        </article>

        {/* Card 3 */}
        <article
          className="ft-card flex flex-col justify-between border-t-2"
          style={{ borderTopColor: "var(--danger-dot)" }}
        >
          <div>
            <div className="ft-card-header flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded border"
                  style={{
                    backgroundColor: "var(--danger-bg)",
                    borderColor: "var(--danger-border)",
                    color: "var(--danger-text)",
                  }}
                >
                  <Cpu className="h-3.5 w-3.5" />
                </div>
                <h2 className="text-[1rem] font-bold text-[var(--text-primary)]">
                  AI Classification, TS Math
                </h2>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                03
              </span>
            </div>
            <p className="p-5 pb-0 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Vision models excel at identifying hardware models, detecting physical hazards, and
              suggesting repair steps, but should not perform environmental accounting. Gemini
              outputs are validated with Zod, then passed to deterministic TypeScript functions.
            </p>
          </div>

          <div className="p-5 pt-4">
            <ul className="space-y-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
              <li className="flex items-center gap-2">
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: "var(--repair-dot)" }}
                />
                <span>Gemini Vision → category, verdict, hazards, parts</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: "var(--repair-dot)" }}
                />
                <span>Zod Schema → runtime response contract validation</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: "var(--repair-dot)" }}
                />
                <span>TypeScript → deterministic CO₂, mass, and $ totals</span>
              </li>
            </ul>
          </div>
        </article>
      </div>

      {/* Factor Reference Table */}
      <div className="ft-card">
        <div className="ft-card-header flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[1.1rem] font-bold tracking-tight text-[var(--text-primary)]">
              Category Factor Reference
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Loaded directly from src/data/ewaste-factors.ts
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--text-muted)] tabular-nums">
            {categories.length} profiles
          </span>
        </div>

        <div className="overflow-x-auto p-5">
          <table className="w-full min-w-[700px] text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-[var(--border)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="pb-2 pr-4 font-semibold">Category</th>
                <th className="pb-2 pr-4 text-right font-semibold">Avg Weight</th>
                <th className="pb-2 pr-4 text-right font-semibold">Mfg CO₂</th>
                <th className="pb-2 pr-4 text-right font-semibold">Recycle CO₂</th>
                <th className="pb-2 pr-4 text-right font-semibold">Copper</th>
                <th className="pb-2 pr-4 text-right font-semibold">Gold</th>
                <th className="pb-2 pr-4 text-right font-semibold">Lithium</th>
                <th className="pb-2 text-right font-semibold">Cobalt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
              {categories.map(([key, profile]) => (
                <tr key={key} className="transition-colors hover:bg-[var(--bg-hover)]">
                  <td className="py-2 pr-4 font-sans font-medium text-[var(--text-primary)]">
                    {profile.label}
                  </td>
                  <td className="py-2 pr-4 text-right text-[var(--text-secondary)]">
                    {profile.avgWeightKg.toFixed(2)} kg
                  </td>
                  <td
                    className="py-2 pr-4 text-right font-medium"
                    style={{ color: "var(--repair-text)" }}
                  >
                    {profile.manufacturingCo2Kg} kg
                  </td>
                  <td
                    className="py-2 pr-4 text-right font-medium"
                    style={{ color: "var(--recycle-text)" }}
                  >
                    {profile.recycleCo2Kg} kg
                  </td>
                  <td className="py-2 pr-4 text-right text-[var(--text-secondary)]">
                    {profile.materialsGrams.copper} g
                  </td>
                  <td
                    className="py-2 pr-4 text-right font-medium"
                    style={{ color: "var(--salvage-text)" }}
                  >
                    {profile.materialsGrams.goldMg} mg
                  </td>
                  <td className="py-2 pr-4 text-right text-[var(--text-secondary)]">
                    {profile.materialsGrams.lithium} g
                  </td>
                  <td className="py-2 text-right text-[var(--text-secondary)]">
                    {profile.materialsGrams.cobalt} g
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
