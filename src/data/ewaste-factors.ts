export type DeviceCategory =
    | "laptop"
    | "smartphone"
    | "router_modem"
    | "charger_adapter"
    | "desktop_component"
    | "peripheral"
    | "monitor_display"
    | "large_appliance"
    | "other_electronics";

export type TriageVerdict = "REPAIR" | "SALVAGE" | "RECYCLE";

export interface CategoryProfile {
    label: string;
    avgWeightKg: number;
    manufacturingCo2Kg: number; // CO2 évité si réparé/prolongé
    recycleCo2Kg: number;       // CO2 évité via recyclage propre vs décharge
    materialsGrams: {
        copper: number;
        goldMg: number;
        lithium: number;
        cobalt: number;
    };
}

export const EWASTE_PROFILES: Record<DeviceCategory, CategoryProfile> = {
    laptop: {
        label: "Laptop / Notebook",
        avgWeightKg: 2.1,
        manufacturingCo2Kg: 280,
        recycleCo2Kg: 35,
        materialsGrams: { copper: 140, goldMg: 220, lithium: 18, cobalt: 45 },
    },
    smartphone: {
        label: "Smartphone / Tablet",
        avgWeightKg: 0.2,
        manufacturingCo2Kg: 70,
        recycleCo2Kg: 12,
        materialsGrams: { copper: 15, goldMg: 34, lithium: 3.5, cobalt: 7 },
    },
    router_modem: {
        label: "Router / Network Gear",
        avgWeightKg: 0.65,
        manufacturingCo2Kg: 42,
        recycleCo2Kg: 9,
        materialsGrams: { copper: 48, goldMg: 45, lithium: 0, cobalt: 0 },
    },
    charger_adapter: {
        label: "Power Adapter / Charger",
        avgWeightKg: 0.25,
        manufacturingCo2Kg: 14,
        recycleCo2Kg: 4,
        materialsGrams: { copper: 55, goldMg: 5, lithium: 0, cobalt: 0 },
    },
    desktop_component: {
        label: "PC Component (GPU/RAM/PSU/Board)",
        avgWeightKg: 0.85,
        manufacturingCo2Kg: 95,
        recycleCo2Kg: 18,
        materialsGrams: { copper: 95, goldMg: 150, lithium: 0, cobalt: 0 },
    },
    peripheral: {
        label: "Peripheral (Keyboard/Mouse/Controller)",
        avgWeightKg: 0.45,
        manufacturingCo2Kg: 22,
        recycleCo2Kg: 5,
        materialsGrams: { copper: 25, goldMg: 12, lithium: 2, cobalt: 3 },
    },
    monitor_display: {
        label: "Monitor / Display",
        avgWeightKg: 4.5,
        manufacturingCo2Kg: 320,
        recycleCo2Kg: 52,
        materialsGrams: { copper: 210, goldMg: 180, lithium: 0, cobalt: 0 },
    },
    large_appliance: {
        label: "Large Appliance (Fridge/Washer/AC)",
        avgWeightKg: 45.0,
        manufacturingCo2Kg: 420,
        recycleCo2Kg: 95,
        materialsGrams: { copper: 1400, goldMg: 50, lithium: 0, cobalt: 0 },
    },
    other_electronics: {
        label: "Consumer Electronics",
        avgWeightKg: 0.6,
        manufacturingCo2Kg: 35,
        recycleCo2Kg: 8,
        materialsGrams: { copper: 35, goldMg: 25, lithium: 3, cobalt: 5 },
    },
};

export function computeImpact(
    category: DeviceCategory,
    verdict: TriageVerdict,
    salvageValueUsd: number
) {
    const profile = EWASTE_PROFILES[category] ?? EWASTE_PROFILES.other_electronics;

    // Réparer évite ~70% d'une fabrication neuve ; sauver les pièces ~35% ; recycler le facteur de base
    const co2AvoidedKg =
        verdict === "REPAIR"
            ? Math.round(profile.manufacturingCo2Kg * 0.7 * 10) / 10
            : verdict === "SALVAGE"
                ? Math.round(profile.manufacturingCo2Kg * 0.35 * 10) / 10
                : profile.recycleCo2Kg;

    return {
        weightDivertedKg: profile.avgWeightKg,
        co2AvoidedKg,
        estimatedValueSavedUsd: Math.max(0, Math.round(salvageValueUsd)),
        criticalMaterials: profile.materialsGrams,
    };
}