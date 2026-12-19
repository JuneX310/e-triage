import type { DeviceCategory, TriageVerdict } from "@/data/ewaste-factors";

export type SafetyLevel = "LOW" | "MEDIUM" | "HIGH";

export type TabView = "scanner" | "dashboard" | "methodology";

export interface SalvageablePart {
  part: string;
  estimatedValueUsd: number;
  reuseIdea: string;
}

export interface SafetyAlert {
  level: SafetyLevel;
  hazards: string[];
  handlingAdvice: string;
}

export interface CriticalMaterials {
  copper: number;
  goldMg: number;
  lithium: number;
  cobalt: number;
}

export interface TriageImpact {
  weightDivertedKg: number;
  co2AvoidedKg: number;
  estimatedValueSavedUsd: number;
  criticalMaterials: CriticalMaterials;
}

export interface RepairGuide {
  title: string;
  url: string;
  image?: string;
}

export interface TriageResult {
  id: string;
  timestamp: string;
  deviceName: string;
  category: DeviceCategory;
  confidence: number;
  verdict: TriageVerdict;
  verdictRationale: string;
  safetyAlert: SafetyAlert;
  salvageableParts: SalvageablePart[];
  diagnosticSteps: string[];
  recyclingStream: string;
  impact: TriageImpact;
  symptom?: string;
  repairGuides?: RepairGuide[];
}

export interface DemoSample {
  key: string;
  label: string;
  subtitle: string;
  symptom: string;
  previewImage: string;
  result: Omit<TriageResult, "id" | "timestamp">;
}
