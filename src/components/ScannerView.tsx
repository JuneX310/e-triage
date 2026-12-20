"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  Upload,
  Camera,
  Loader2,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  Recycle,
  PackageOpen,
  Download,
  Printer,
  CheckCircle2,
  PlusCircle,
  X,
  ArrowRight,
  Scale,
  Leaf,
  DollarSign,
  ExternalLink,
  BookOpen,
} from "lucide-react";
import { EWASTE_PROFILES } from "@/data/ewaste-factors";
import { DEMO_SAMPLES } from "@/data/demo-samples";
import type { DemoSample, TriageResult, SafetyLevel } from "@/types/triage";
import type { TriageVerdict } from "@/data/ewaste-factors";

interface ScannerViewProps {
  result: TriageResult | null;
  onResultChange: (result: TriageResult | null) => void;
  inspectNonce: number;
  onLogResult: (result: TriageResult) => void;
  loggedIds: Set<string>;
  onNavigateDashboard: () => void;
}

const MAX_IMAGE_DIMENSION = 800;
const JPEG_QUALITY = 0.72;

function compressImageDataUrl(dataUrl: string): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h) {
        reject(new Error("Invalid image dimensions."));
        return;
      }

      const longestEdge = Math.max(w, h);
      const scale = longestEdge > MAX_IMAGE_DIMENSION ? MAX_IMAGE_DIMENSION / longestEdge : 1;
      const targetWidth = Math.max(1, Math.round(w * scale));
      const targetHeight = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas 2D context unavailable."));
        return;
      }

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const compressed = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
      resolve({ dataUrl: compressed, mimeType: "image/jpeg" });
    };
    img.onerror = () => reject(new Error("Failed to decode uploaded image for compression."));
    img.src = dataUrl;
  });
}

function getVerdictVars(verdict: TriageVerdict) {
  switch (verdict) {
    case "REPAIR":
      return {
        label: "REPAIR",
        icon: Wrench,
        bg: "var(--repair-bg)",
        border: "var(--repair-border)",
        text: "var(--repair-text)",
        dot: "var(--repair-dot)",
      };
    case "SALVAGE":
      return {
        label: "SALVAGE",
        icon: PackageOpen,
        bg: "var(--salvage-bg)",
        border: "var(--salvage-border)",
        text: "var(--salvage-text)",
        dot: "var(--salvage-dot)",
      };
    case "RECYCLE":
      return {
        label: "RECYCLE",
        icon: Recycle,
        bg: "var(--recycle-bg)",
        border: "var(--recycle-border)",
        text: "var(--recycle-text)",
        dot: "var(--recycle-dot)",
      };
  }
}

function getSafetyVars(level: SafetyLevel) {
  switch (level) {
    case "HIGH":
      return {
        icon: ShieldAlert,
        bg: "var(--danger-bg)",
        border: "var(--danger-border)",
        text: "var(--danger-text)",
        dot: "var(--danger-dot)",
        cardBorder: "var(--danger-border)",
      };
    case "MEDIUM":
      return {
        icon: AlertTriangle,
        bg: "var(--salvage-bg)",
        border: "var(--salvage-border)",
        text: "var(--salvage-text)",
        dot: "var(--salvage-dot)",
        cardBorder: "var(--salvage-border)",
      };
    case "LOW":
      return {
        icon: ShieldCheck,
        bg: "var(--repair-bg)",
        border: "var(--repair-border)",
        text: "var(--repair-text)",
        dot: "var(--repair-dot)",
        cardBorder: "var(--border)",
      };
  }
}

export function ScannerView({
  result,
  onResultChange,
  inspectNonce,
  onLogResult,
  loggedIds,
  onNavigateDashboard,
}: ScannerViewProps) {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [fileName, setFileName] = useState<string | null>(null);
  const [symptom, setSymptom] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nonElectronicWarning, setNonElectronicWarning] = useState<string | null>(null);
  const [activeDemoKey, setActiveDemoKey] = useState<string | null>(null);
  const [reportTab, setReportTab] = useState<"action" | "salvage">("action");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const resultSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (inspectNonce === 0) return;
    const timer = window.setTimeout(() => {
      resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [inspectNonce]);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      onResultChange(null);
      setError("Please upload a valid image file (JPEG, PNG, or WebP).");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      onResultChange(null);
      setError("Image exceeds 12MB limit. Choose a smaller photo.");
      return;
    }

    onResultChange(null);
    setError(null);
    setNonElectronicWarning(null);
    setActiveDemoKey(null);
    setMimeType(file.type || "image/jpeg");
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }, [onResultChange]);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFile = e.dataTransfer.files?.[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile]
  );

  const handleClearImage = () => {
    onResultChange(null);
    setImageDataUrl(null);
    setFileName(null);
    setActiveDemoKey(null);
    setError(null);
    setNonElectronicWarning(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const triggerDemoSample = (sample: DemoSample, customSymptom?: string) => {
    onResultChange(null);
    setError(null);
    setNonElectronicWarning(null);
    setActiveDemoKey(sample.key);
    setImageDataUrl(sample.previewImage);
    setFileName(`${sample.key}.svg`);
    setMimeType("image/svg+xml");
    const appliedSymptom = customSymptom !== undefined ? customSymptom : sample.symptom;
    setSymptom(appliedSymptom);
    setIsScanning(true);

    window.setTimeout(() => {
      const generated: TriageResult = {
        ...sample.result,
        id: `sample-${sample.key}-${Date.now()}`,
        timestamp: new Date().toISOString(),
        symptom: appliedSymptom || sample.symptom,
      };
      onResultChange(generated);
      setIsScanning(false);
      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }, 320);
  };

  const handleRunDiagnostic = async () => {
    if (!imageDataUrl) {
      onResultChange(null);
      setError("Upload a device photo or select a sample case below.");
      return;
    }

    if (activeDemoKey) {
      const sample = DEMO_SAMPLES.find((s) => s.key === activeDemoKey);
      if (sample) {
        triggerDemoSample(sample, symptom);
        return;
      }
    }

    onResultChange(null);
    setIsScanning(true);
    setError(null);
    setNonElectronicWarning(null);

    const controller = new AbortController();
    const fetchTimeout = window.setTimeout(() => controller.abort(), 45_000);

    try {
      let payloadBase64 = imageDataUrl;
      let payloadMimeType = mimeType;

      try {
        const compressed = await compressImageDataUrl(imageDataUrl);
        payloadBase64 = compressed.dataUrl;
        payloadMimeType = compressed.mimeType;
      } catch (compressionErr) {
        console.warn("Client-side compression skipped, falling back to original image:", compressionErr);
      }

      const response = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: payloadBase64,
          mimeType: payloadMimeType,
          symptom: symptom.trim(),
        }),
        signal: controller.signal,
      });

      const data = await response.json();
      if (response.status === 422) {
        onResultChange(null);
        setNonElectronicWarning(
          data.error || "No electronic device detected in this image."
        );
        return;
      }
      if (!response.ok) {
        throw new Error(data.error || "Diagnostic request failed.");
      }

      const completeResult: TriageResult = {
        ...data,
        symptom: symptom.trim() || undefined,
      };
      onResultChange(completeResult);
      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      onResultChange(null);
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Request timed out after 45 seconds. Please try again with a clearer photo.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to analyze device. Check API configuration or try a sample case."
        );
      }
    } finally {
      window.clearTimeout(fetchTimeout);
      setIsScanning(false);
    }
  };

  const handlePrintPassport = () => {
    if (!result) return;
    window.print();
  };

  const handleExportJson = () => {
    if (!result) return;
    const payload = {
      generator: "E-Triage v1.0",
      exportedAt: new Date().toISOString(),
      diagnostic: result,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = result.deviceName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 36);
    a.href = url;
    a.download = `e-triage-report-${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isCurrentLogged = result ? loggedIds.has(result.id) : false;
  const verdictVars = result ? getVerdictVars(result.verdict) : null;
  const safetyVars = result ? getSafetyVars(result.safetyAlert.level) : null;

  return (
    <div className="space-y-4">
      {/* Device Intake Card */}
      <section className="no-print ft-card relative">
        {isScanning && (
          <div
            role="progressbar"
            aria-label="Running diagnostic"
            className="absolute inset-x-0 top-0 z-10 h-[3px] overflow-hidden"
          >
            <div className="ft-progress-bar h-full w-full" />
          </div>
        )}

        <div className="ft-card-header">
          <h1 className="text-[1.2rem] font-bold tracking-tight text-[var(--text-primary)]">
            Device Intake
          </h1>
          <p className="text-[13px] text-[var(--text-secondary)]">
            Upload a hardware photo and optional symptom to determine repair, salvage, or
            recycling action.
          </p>
        </div>

        <div className="p-5">
          <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Dropzone / Image Preview */}
          <div className="lg:col-span-7">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative flex min-h-[210px] flex-col items-center justify-center overflow-hidden rounded-md border transition-colors sm:min-h-[235px] ${
                isDragging
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : imageDataUrl
                    ? "border-[var(--border)] bg-[var(--bg-subtle)]"
                    : "border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] hover:border-[var(--accent)]"
              }`}
            >
              {imageDataUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageDataUrl}
                    alt="Uploaded device"
                    className={`max-h-[235px] w-full object-contain transition-opacity ${
                      isScanning ? "opacity-50" : "opacity-100"
                    }`}
                  />

                  {isScanning && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-app)]/50">
                      <div className="flex items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                        <span>Analyzing hardware image...</span>
                      </div>
                    </div>
                  )}

                  {!isScanning && (
                    <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                      <span className="truncate rounded border border-[var(--border)] bg-[var(--bg-surface)]/95 px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                        {fileName || "device-photo.jpg"}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearImage}
                        className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg-surface)]/95 px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--danger-border)] hover:text-[var(--danger-text)]"
                      >
                        <X className="h-3 w-3" />
                        Clear
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center px-5 py-6 text-center">
                  <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                    <Upload className="h-4 w-4" />
                  </div>
                  <p className="text-[13px] font-medium text-[var(--text-primary)]">
                    Drop a device image here or choose a file
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                    JPEG, PNG, or WebP · Automatically resized to 800px before upload
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="ft-btn-secondary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[13px] font-semibold"
                    >
                      <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Browse Files
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="ft-btn-secondary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[13px] font-semibold"
                    >
                      <Camera className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Use Camera
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Symptom & Run CTA */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-5">
            <div className="space-y-2">
              <label
                htmlFor="symptom-input"
                className="flex items-center justify-between text-[13px] font-semibold text-[var(--text-primary)]"
              >
                <span>Observed Symptom</span>
                <span className="font-mono text-[11px] font-medium uppercase text-[var(--text-muted)]">
                  Optional
                </span>
              </label>
              <textarea
                id="symptom-input"
                rows={3}
                value={symptom}
                onChange={(e) => setSymptom(e.target.value)}
                placeholder="Describe visible damage, power behavior, or fault symptoms..."
                className="w-full resize-none rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
              />
              <div className="flex flex-wrap gap-1.5">
                {["Won't charge", "No power", "Cracked housing", "Overheating"].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setSymptom((prev) => (prev ? `${prev}; ${chip}` : chip))
                    }
                    className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {nonElectronicWarning && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
                  style={{
                    backgroundColor: "var(--salvage-bg)",
                    borderColor: "var(--salvage-border)",
                    color: "var(--salvage-text)",
                  }}
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <div>
                    <div className="font-semibold">Non-electronic item detected</div>
                    <p className="mt-0.5 leading-relaxed opacity-90">
                      {nonElectronicWarning}
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div
                  className="flex items-start gap-2 rounded-md border px-3 py-2 text-xs"
                  style={{
                    backgroundColor: "var(--danger-bg)",
                    borderColor: "var(--danger-border)",
                    color: "var(--danger-text)",
                  }}
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                disabled={isScanning || !imageDataUrl}
                onClick={handleRunDiagnostic}
                className={`flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-[13.5px] font-semibold ${
                  isScanning
                    ? "cursor-wait border border-[var(--border)] bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                    : imageDataUrl
                      ? "ft-btn-primary"
                      : "cursor-not-allowed border border-[var(--border)] bg-[var(--bg-muted)] text-[var(--text-muted)]"
                }`}
              >
                {isScanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Running Diagnostic...</span>
                  </>
                ) : (
                  <>
                    <span>Run Diagnostic</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Sample Cases */}
        <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
          <div className="mb-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Sample Cases
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {DEMO_SAMPLES.map((sample) => {
              const isSelected = activeDemoKey === sample.key;
              const vVars = getVerdictVars(sample.result.verdict);

              return (
                <button
                  key={sample.key}
                  type="button"
                  disabled={isScanning}
                  onClick={() => triggerDemoSample(sample)}
                  className={`flex flex-col items-start justify-between rounded-md border px-3.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                      {sample.label}
                    </span>
                    <span
                      className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-bold"
                      style={{
                        backgroundColor: vVars.bg,
                        borderColor: vVars.border,
                        color: vVars.text,
                      }}
                    >
                      {sample.result.verdict}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-[var(--text-muted)]">
                    {sample.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
        </div>
      </section>

      {/* Mechanical Technical Skeleton Loader when scanning */}
      {isScanning && (
        <section className="no-print grid gap-4 lg:grid-cols-12" aria-label="Loading diagnostic report">
          <div className="ft-card lg:col-span-8">
            <div className="ft-card-header flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Acquiring Hardware Telemetry
                </span>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                RUNNING MODEL
              </span>
            </div>
            <div className="space-y-3 p-5">
              <div className="flex items-center gap-3">
                <div className="ft-skeleton h-7 w-28 rounded" />
                <div className="ft-skeleton h-6 w-52 rounded" />
              </div>
              <div className="ft-skeleton h-4 w-full rounded" />
              <div className="ft-skeleton h-4 w-4/5 rounded" />
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="ft-skeleton h-14 rounded-md" />
                <div className="ft-skeleton h-14 rounded-md" />
                <div className="ft-skeleton h-14 rounded-md" />
              </div>
            </div>
          </div>
          <div className="ft-card lg:col-span-4">
            <div className="ft-card-header">
              <div className="ft-skeleton h-4 w-32 rounded" />
            </div>
            <div className="space-y-3 p-5">
              <div className="ft-skeleton h-4 w-full rounded" />
              <div className="ft-skeleton h-4 w-5/6 rounded" />
              <div className="ft-skeleton mt-4 h-16 w-full rounded-md" />
            </div>
          </div>
        </section>
      )}

      {/* Diagnostic Report (Screen) */}
      {result && !isScanning && verdictVars && safetyVars && (
        <section ref={resultSectionRef} className="no-print space-y-4">
          {/* Action Bar */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[1.15rem] font-bold tracking-tight text-[var(--text-primary)]">
                Diagnostic Report
              </h2>
              <span className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--text-muted)]">
                #{result.id.slice(0, 10)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isCurrentLogged ? (
                <button
                  type="button"
                  onClick={onNavigateDashboard}
                  className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[13px] font-semibold transition-colors"
                  style={{
                    backgroundColor: "var(--repair-bg)",
                    borderColor: "var(--repair-border)",
                    color: "var(--repair-text)",
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Logged to Dashboard
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onLogResult(result)}
                  className="ft-btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[13px] font-semibold"
                >
                  <PlusCircle className="h-4 w-4" />
                  Log to Impact Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={handlePrintPassport}
                className="ft-btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold"
              >
                <Printer className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                Export Report
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                title="Download raw JSON report"
                className="ft-btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-secondary)]"
              >
                <Download className="h-3.5 w-3.5" />
                JSON
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            {/* 1. Verdict Summary Card (8 cols) */}
            <div className="ft-card lg:col-span-8">
              <div className="ft-card-header flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-xs font-bold"
                    style={{
                      backgroundColor: verdictVars.bg,
                      borderColor: verdictVars.border,
                      color: verdictVars.text,
                    }}
                  >
                    <verdictVars.icon className="h-3.5 w-3.5" />
                    {verdictVars.label}
                  </span>
                  <span className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                    {result.confidence}% CONFIDENCE
                  </span>
                </div>
                <span className="font-mono text-xs font-medium text-[var(--text-muted)]">
                  {EWASTE_PROFILES[result.category]?.label ?? result.category}
                </span>
              </div>

              <div className="p-5">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span
                    className="font-mono text-3xl font-bold tracking-tight"
                    style={{ color: verdictVars.text }}
                  >
                    {verdictVars.label}
                  </span>
                  <h3 className="text-[1.2rem] font-bold tracking-tight text-[var(--text-primary)]">
                    {result.deviceName}
                  </h3>
                </div>
                <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  {result.verdictRationale}
                </p>

                {/* 3 Compact Metric Pills */}
                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                      <Scale className="h-3.5 w-3.5" />
                      Weight Diverted
                    </div>
                    <div className="mt-1 font-mono text-xl font-bold text-[var(--text-primary)] tabular-nums">
                      {result.impact.weightDivertedKg.toFixed(2)}{" "}
                      <span className="text-xs font-normal text-[var(--text-muted)]">kg</span>
                    </div>
                  </div>
                  <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                      <Leaf className="h-3.5 w-3.5" style={{ color: "var(--repair-dot)" }} />
                      CO₂ Avoided
                    </div>
                    <div
                      className="mt-1 font-mono text-xl font-bold tabular-nums"
                      style={{ color: "var(--repair-text)" }}
                    >
                      {result.impact.co2AvoidedKg.toFixed(1)}{" "}
                      <span className="text-xs font-normal text-[var(--text-muted)]">kg</span>
                    </div>
                  </div>
                  <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                      <DollarSign className="h-3.5 w-3.5" style={{ color: "var(--salvage-dot)" }} />
                      Value Recovered
                    </div>
                    <div
                      className="mt-1 font-mono text-xl font-bold tabular-nums"
                      style={{ color: "var(--salvage-text)" }}
                    >
                      ${result.impact.estimatedValueSavedUsd}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Safety Advisory Card (4 cols) */}
            <div
              className="ft-card flex flex-col justify-between lg:col-span-4"
              style={{ borderColor: safetyVars.cardBorder }}
            >
              <div className="ft-card-header flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <safetyVars.icon
                    className="h-4 w-4"
                    style={{ color: safetyVars.dot }}
                  />
                  <h3 className="text-[1rem] font-bold text-[var(--text-primary)]">
                    Safety Advisory
                  </h3>
                </div>
                <span
                  className="rounded border px-2 py-0.5 font-mono text-[11px] font-bold"
                  style={{
                    backgroundColor: safetyVars.bg,
                    borderColor: safetyVars.border,
                    color: safetyVars.text,
                  }}
                >
                  {result.safetyAlert.level}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <ul className="space-y-2">
                  {result.safetyAlert.hazards.length > 0 ? (
                    result.safetyAlert.hazards.map((hazard, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-[13px] leading-relaxed text-[var(--text-secondary)]"
                      >
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: safetyVars.dot }}
                        />
                        <span>{hazard}</span>
                      </li>
                    ))
                  ) : (
                    <li className="text-[13px] text-[var(--text-muted)]">
                      No elevated electrical or chemical hazards flagged.
                    </li>
                  )}
                </ul>

                <div className="mt-4 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-3">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Handling Guidance
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-primary)]">
                    {result.safetyAlert.handlingAdvice}
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Tabbed Detail Card: Action Plan | Salvage & Materials (12 cols) */}
            <div className="ft-card lg:col-span-12">
              <div className="ft-card-header flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="tablist"
                  aria-label="Diagnostic Details"
                  className="inline-flex w-fit items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reportTab === "action"}
                    onClick={() => setReportTab("action")}
                    style={
                      reportTab === "action"
                        ? {
                            backgroundColor: "var(--nav-active-bg)",
                            color: "var(--nav-active-text)",
                          }
                        : undefined
                    }
                    className={`rounded-[4px] px-3.5 py-1.5 text-[13px] transition-colors ${
                      reportTab === "action"
                        ? "font-semibold"
                        : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Action Plan
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reportTab === "salvage"}
                    onClick={() => setReportTab("salvage")}
                    style={
                      reportTab === "salvage"
                        ? {
                            backgroundColor: "var(--nav-active-bg)",
                            color: "var(--nav-active-text)",
                          }
                        : undefined
                    }
                    className={`rounded-[4px] px-3.5 py-1.5 text-[13px] transition-colors ${
                      reportTab === "salvage"
                        ? "font-semibold"
                        : "font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Salvage &amp; Materials
                  </button>
                </div>

                <span className="font-mono text-xs font-medium text-[var(--text-muted)] tabular-nums">
                  {reportTab === "action"
                    ? `${result.diagnosticSteps.length} steps · WEEE stream`
                    : `${result.salvageableParts.length} components · $${result.impact.estimatedValueSavedUsd} est.`}
                </span>
              </div>

              <div className="p-5">

              {reportTab === "action" ? (
                <div className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-3">
                    {result.diagnosticSteps.map((step, idx) => {
                      const cleanedStep = step.replace(/^Step\s*\d+\s*[:.-]\s*/i, "");
                      return (
                        <div
                          key={idx}
                          className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5"
                        >
                          <div className="mb-1.5 flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                              {idx + 1}
                            </span>
                            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                              Step {idx + 1}
                            </span>
                          </div>
                          <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                            {cleanedStep}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-col gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      Certified Recycling Stream
                    </span>
                    <span
                      className="font-mono text-xs font-medium"
                      style={{ color: "var(--recycle-text)" }}
                    >
                      {result.recyclingStream}
                    </span>
                  </div>

                  {result.repairGuides && result.repairGuides.length > 0 && (
                    <div className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5">
                      <div className="mb-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Community Repair Guides · iFixit</span>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                          {result.repairGuides.length}{" "}
                          {result.repairGuides.length === 1 ? "guide" : "guides"}
                        </span>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {result.repairGuides.map((guide, idx) => (
                          <a
                            key={`${guide.url}-${idx}`}
                            href={guide.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between gap-2.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-xs transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              {guide.image && (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={guide.image}
                                  alt=""
                                  className="h-7 w-7 shrink-0 rounded border border-[var(--border)] object-cover"
                                />
                              )}
                              <span className="line-clamp-2 font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                                {guide.title}
                              </span>
                            </div>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)]" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid gap-5 lg:grid-cols-12">
                  {/* Salvageable Parts Table (7 cols) */}
                  <div className="lg:col-span-7">
                    <div className="mb-2.5 flex items-center justify-between">
                      <div>
                        <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                          Salvageable Components
                        </h3>
                        <p className="text-[11.5px] text-[var(--text-muted)]">
                          Estimated component value and reuse options
                        </p>
                      </div>
                      <span
                        className="rounded border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums"
                        style={{
                          backgroundColor: "var(--salvage-bg)",
                          borderColor: "var(--salvage-border)",
                          color: "var(--salvage-text)",
                        }}
                      >
                        Total ${result.impact.estimatedValueSavedUsd}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[12.5px]">
                        <thead>
                          <tr className="border-b border-[var(--border)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                            <th className="pb-2 pr-4 font-semibold">Component</th>
                            <th className="pb-2 pr-4 font-semibold">Reuse Application</th>
                            <th className="pb-2 text-right font-semibold">Est. Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {result.salvageableParts.map((item, idx) => (
                            <tr
                              key={idx}
                              className="transition-colors hover:bg-[var(--bg-hover)]"
                            >
                              <td className="py-2 pr-4 font-medium text-[var(--text-primary)]">
                                {item.part}
                              </td>
                              <td className="py-2 pr-4 text-[var(--text-secondary)]">
                                {item.reuseIdea}
                              </td>
                              <td
                                className="py-2 text-right font-mono font-semibold tabular-nums"
                                style={{ color: "var(--repair-text)" }}
                              >
                                ${item.estimatedValueUsd}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Critical Raw Materials BarList (5 cols) */}
                  <div className="lg:col-span-5">
                    <div className="mb-2.5">
                      <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
                        Critical Raw Materials
                      </h3>
                      <p className="text-[11.5px] text-[var(--text-muted)]">
                        Category composition (UN E-waste Monitor)
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      {[
                        {
                          name: "Copper (Cu)",
                          value: result.impact.criticalMaterials.copper,
                          max: 210,
                          formatted: `${result.impact.criticalMaterials.copper} g`,
                          color: "var(--bar-copper)",
                          fill: "var(--bar-copper-fill)",
                        },
                        {
                          name: "Gold (Au)",
                          value: result.impact.criticalMaterials.goldMg,
                          max: 220,
                          formatted: `${result.impact.criticalMaterials.goldMg} mg`,
                          color: "var(--bar-gold)",
                          fill: "var(--bar-gold-fill)",
                        },
                        {
                          name: "Lithium (Li)",
                          value: result.impact.criticalMaterials.lithium,
                          max: 18,
                          formatted: `${result.impact.criticalMaterials.lithium} g`,
                          color: "var(--bar-lithium)",
                          fill: "var(--bar-lithium-fill)",
                        },
                        {
                          name: "Cobalt (Co)",
                          value: result.impact.criticalMaterials.cobalt,
                          max: 45,
                          formatted: `${result.impact.criticalMaterials.cobalt} g`,
                          color: "var(--bar-cobalt)",
                          fill: "var(--bar-cobalt-fill)",
                        },
                      ].map((mat) => {
                        const pct =
                          mat.value > 0
                            ? Math.max(4, Math.min(100, (mat.value / mat.max) * 100))
                            : 0;
                        return (
                          <div
                            key={mat.name}
                            className="relative overflow-hidden rounded-md border border-[var(--border)] bg-[var(--bar-row-bg)] px-3 py-2"
                          >
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 left-0 transition-all duration-300"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: mat.fill,
                                borderLeft: `3px solid ${mat.color}`,
                              }}
                            />
                            <div className="relative z-10 flex items-center justify-between text-[12.5px]">
                              <span className="font-medium text-[var(--text-primary)]">
                                {mat.name}
                              </span>
                              <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                                {mat.formatted}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Printable E-Waste Triage Passport (hidden on screen, always crisp white in @media print) */}
      {result && (
        <article className="print-passport hidden bg-white text-[#111827] print:block">
          {/* Passport Header */}
          <div className="flex items-start justify-between border-b-2 border-[#111827] pb-4">
            <div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#4B5563]">
                E-Triage · Certified Circular Hardware Record
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#111827]">
                E-Waste Triage Passport
              </h1>
            </div>
            <div className="text-right font-mono text-[11px] text-[#374151]">
              <div>
                <span className="text-[#6B7280]">PASSPORT ID: </span>
                <span className="font-semibold">{result.id}</span>
              </div>
              <div className="mt-0.5">
                <span className="text-[#6B7280]">ISSUED: </span>
                <span>{new Date(result.timestamp).toLocaleString("en-US")}</span>
              </div>
            </div>
          </div>

          {/* Device & Verdict Block */}
          <div className="mt-5 grid grid-cols-12 gap-4 rounded-lg border border-[#D1D5DB] p-4">
            <div className="col-span-8">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B7280]">
                Identified Device · {EWASTE_PROFILES[result.category]?.label ?? result.category}
              </div>
              <h2 className="mt-1 text-xl font-bold text-[#111827]">{result.deviceName}</h2>
              <p className="mt-2 text-xs leading-relaxed text-[#374151]">
                {result.verdictRationale}
              </p>
              <div className="mt-3 text-xs text-[#374151]">
                <span className="font-semibold text-[#111827]">WEEE Recycling Stream: </span>
                <span className="font-mono">{result.recyclingStream}</span>
              </div>
            </div>
            <div className="col-span-4 flex flex-col items-end justify-between border-l border-[#E5E7EB] pl-4 text-right">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#6B7280]">
                  Triage Verdict
                </div>
                <div className="mt-1 inline-block rounded border-2 border-[#111827] px-3 py-1 font-mono text-lg font-bold text-[#111827]">
                  {result.verdict}
                </div>
              </div>
              <div className="font-mono text-xs text-[#374151]">
                Confidence: <span className="font-semibold">{result.confidence}%</span>
              </div>
            </div>
          </div>

          {/* Safety & Lithium Hazard Block */}
          <div className="mt-4 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
                Safety &amp; Lithium Hazard Advisory
              </h3>
              <span className="rounded border border-[#111827] px-2 py-0.5 font-mono text-[11px] font-bold text-[#111827]">
                RISK LEVEL: {result.safetyAlert.level}
              </span>
            </div>
            {result.safetyAlert.hazards.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#374151]">
                {result.safetyAlert.hazards.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
            <p className="mt-2 border-t border-[#E5E7EB] pt-2 text-xs text-[#111827]">
              <span className="font-semibold">Handling Advice: </span>
              {result.safetyAlert.handlingAdvice}
            </p>
          </div>

          {/* Deterministic Impact & Critical Raw Materials */}
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#D1D5DB] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
                Deterministic Environmental Impact
              </h3>
              <div className="mt-3 space-y-2 font-mono text-xs">
                <div className="flex justify-between border-b border-[#E5E7EB] pb-1.5">
                  <span className="text-[#4B5563]">E-Waste Weight Diverted</span>
                  <span className="font-bold text-[#111827]">
                    {result.impact.weightDivertedKg.toFixed(2)} kg
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#E5E7EB] pb-1.5">
                  <span className="text-[#4B5563]">Deterministic CO₂ Avoided</span>
                  <span className="font-bold text-[#111827]">
                    {result.impact.co2AvoidedKg.toFixed(1)} kg CO₂e
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">Estimated Value Saved</span>
                  <span className="font-bold text-[#111827]">
                    ${result.impact.estimatedValueSavedUsd} USD
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#D1D5DB] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
                Critical Raw Materials (UN E-waste Monitor)
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="rounded border border-[#E5E7EB] p-2">
                  <div className="text-[10px] text-[#6B7280]">Copper (Cu)</div>
                  <div className="mt-0.5 font-bold text-[#111827]">
                    {result.impact.criticalMaterials.copper} g
                  </div>
                </div>
                <div className="rounded border border-[#E5E7EB] p-2">
                  <div className="text-[10px] text-[#6B7280]">Gold (Au)</div>
                  <div className="mt-0.5 font-bold text-[#111827]">
                    {result.impact.criticalMaterials.goldMg} mg
                  </div>
                </div>
                <div className="rounded border border-[#E5E7EB] p-2">
                  <div className="text-[10px] text-[#6B7280]">Lithium (Li)</div>
                  <div className="mt-0.5 font-bold text-[#111827]">
                    {result.impact.criticalMaterials.lithium} g
                  </div>
                </div>
                <div className="rounded border border-[#E5E7EB] p-2">
                  <div className="text-[10px] text-[#6B7280]">Cobalt (Co)</div>
                  <div className="mt-0.5 font-bold text-[#111827]">
                    {result.impact.criticalMaterials.cobalt} g
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Salvageable Parts Table */}
          <div className="mt-4 rounded-lg border border-[#D1D5DB] p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
                Salvageable Components &amp; Reuse Valuation
              </h3>
              <span className="font-mono text-xs font-bold text-[#111827]">
                Total: ${result.impact.estimatedValueSavedUsd} USD
              </span>
            </div>
            <table className="mt-2.5 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#9CA3AF] font-mono text-[10px] uppercase text-[#4B5563]">
                  <th className="py-1.5 pr-3">Component</th>
                  <th className="py-1.5 pr-3">Reuse Application</th>
                  <th className="py-1.5 text-right">Est. Value (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {result.salvageableParts.map((part, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 pr-3 font-medium text-[#111827]">{part.part}</td>
                    <td className="py-1.5 pr-3 text-[#374151]">{part.reuseIdea}</td>
                    <td className="py-1.5 text-right font-mono font-semibold text-[#111827]">
                      ${part.estimatedValueUsd}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Diagnostic Steps */}
          <div className="mt-4 rounded-lg border border-[#D1D5DB] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
              Technician Verification Steps
            </h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-[#374151]">
              {result.diagnosticSteps.map((step, idx) => (
                <li key={idx}>{step.replace(/^Step\s*\d+\s*[:.-]\s*/i, "")}</li>
              ))}
            </ol>
          </div>

          {/* Passport Footer */}
          <div className="mt-5 flex items-center justify-between border-t border-[#D1D5DB] pt-3 font-mono text-[10px] text-[#6B7280]">
            <span>Generated by E-Triage · Deterministic UN Global E-waste Monitor Model</span>
            <span>AI Classification + TypeScript Environmental Accounting</span>
          </div>
        </article>
      )}
    </div>
  );
}
