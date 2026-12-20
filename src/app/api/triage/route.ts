import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { TriageAISchema } from "@/lib/triage-schema";
import { computeImpact, type DeviceCategory } from "@/data/ewaste-factors";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_PROMPT = `
You are E-Triage, an expert electronics repair engineer and e-waste specialist.
First, determine whether the uploaded image actually depicts an electronic device, circuit board, battery, cable, power adapter, or hardware component.
- If the image does NOT show an electronic device (e.g., food, furniture, people, animals, plants, clothing, landscapes, or non-electronic objects), return ONLY valid JSON:
{
  "isElectronicDevice": false,
  "rejectionReason": "Concise 1-sentence explanation of what is shown instead of electronics."
}
- If the image DOES show an electronic device, analyze it with the optional user symptom and return ONLY valid JSON matching this exact structure (no markdown fences, no extra text):
{
  "isElectronicDevice": true,
  "deviceName": "string (specific model/type detected)",
  "category": "laptop | smartphone | router_modem | charger_adapter | desktop_component | peripheral | monitor_display | large_appliance | other_electronics",
  "confidence": 0-100,
  "verdict": "REPAIR | SALVAGE | RECYCLE",
  "verdictRationale": "2 concise sentences explaining why this is the highest-impact action",
  "safetyAlert": {
    "level": "LOW | MEDIUM | HIGH",
    "hazards": ["e.g. Lithium-ion battery fire risk", "High-voltage capacitors"],
    "handlingAdvice": "Clear 1-sentence safety instruction"
  },
  "salvageableParts": [
    { "part": "string", "estimatedValueUsd": number, "reuseIdea": "string" }
  ],
  "diagnosticSteps": ["Step 1...", "Step 2...", "Step 3..."],
  "recyclingStream": "Exact disposal/recycling category (e.g. WEEE Cat. 6 Small IT)"
}
Prioritize REPAIR if the issue looks minor/modular, SALVAGE if dead but contains valuable parts (RAM, SSD, fans, copper), and RECYCLE if hazardous, sealed, or obsolete.
Use "large_appliance" for refrigerators, freezers, washing machines, ovens, or AC units.
`;

const MODEL_TIMEOUT_MS = 25_000;
const IFIXIT_TIMEOUT_MS = 3_000;

interface IFixitGuideResult {
    title: string;
    url: string;
    image?: string;
}

const CATEGORY_IFIXIT_FALLBACK: Record<DeviceCategory, string> = {
    laptop: "Laptop",
    smartphone: "Smartphone",
    router_modem: "Router",
    charger_adapter: "Power Supply",
    desktop_component: "PC",
    peripheral: "Game Controller",
    monitor_display: "Monitor",
    large_appliance: "Refrigerator",
    other_electronics: "Electronics",
};

function buildIFixitCandidates(deviceName: string, category: DeviceCategory): string[] {
    const cleaned = deviceName
        .replace(/\([^)]*\)/g, " ")
        .replace(/\//g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const words = cleaned ? cleaned.split(" ") : [];
    const lowerName = deviceName.toLowerCase();
    const rawCandidates: string[] = [];

    if (cleaned) rawCandidates.push(cleaned);
    if (words.length > 3) rawCandidates.push(words.slice(0, 3).join(" "));
    if (words.length > 2) rawCandidates.push(words.slice(0, 2).join(" "));

    if (/dualshock|ps4|ps5|dualsense|xbox|controller|gamepad/.test(lowerName)) {
        rawCandidates.push("DualShock 4");
    } else if (/fridge|refrigerator|freezer/.test(lowerName)) {
        rawCandidates.push("Refrigerator");
    } else if (/washer|washing machine/.test(lowerName)) {
        rawCandidates.push("Washing Machine");
    }

    rawCandidates.push(CATEGORY_IFIXIT_FALLBACK[category] ?? "Electronics");

    const seen = new Set<string>();
    const deduped: string[] = [];
    for (const candidate of rawCandidates) {
        const trimmed = candidate.trim();
        const key = trimmed.toLowerCase();
        if (trimmed && !seen.has(key)) {
            seen.add(key);
            deduped.push(trimmed);
        }
    }
    return deduped;
}

async function queryIFixitOnce(query: string): Promise<IFixitGuideResult[]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), IFIXIT_TIMEOUT_MS);

    try {
        const url = `https://www.ifixit.com/api/2.0/suggest/${encodeURIComponent(query)}?doctypes=device,guide`;
        const res = await fetch(url, {
            signal: controller.signal,
            headers: { Accept: "application/json" },
        });
        if (!res.ok) return [];

        const data = (await res.json()) as {
            results?: Array<{
                title?: string;
                display_title?: string;
                url?: string;
                image?: string | { thumbnail?: string; standard?: string; medium?: string };
            }>;
        };

        if (!Array.isArray(data?.results)) return [];

        const guides: IFixitGuideResult[] = [];
        for (const item of data.results) {
            const title = (item.display_title || item.title || "").trim();
            const rawUrl = (item.url || "").trim();
            if (!title || !rawUrl) continue;

            const normalizedUrl = rawUrl.startsWith("http")
                ? rawUrl
                : `https://www.ifixit.com${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;

            let image: string | undefined;
            if (typeof item.image === "string" && item.image.startsWith("http")) {
                image = item.image;
            } else if (item.image && typeof item.image === "object") {
                image = item.image.thumbnail || item.image.standard || item.image.medium;
            }

            guides.push({ title, url: normalizedUrl, image });
            if (guides.length >= 3) break;
        }
        return guides;
    } catch {
        return [];
    } finally {
        clearTimeout(timer);
    }
}

async function fetchIFixitGuides(
    deviceName: string,
    category: DeviceCategory
): Promise<IFixitGuideResult[]> {
    const candidates = buildIFixitCandidates(deviceName, category);

    for (const query of candidates) {
        const guides = await queryIFixitOnce(query);
        if (guides.length > 0) return guides;
    }

    const fallbackQuery = candidates[0] || CATEGORY_IFIXIT_FALLBACK[category] || "Electronics";
    return [
        {
            title: `Search iFixit repair guides for "${fallbackQuery}"`,
            url: `https://www.ifixit.com/Search?query=${encodeURIComponent(fallbackQuery)}`,
        },
    ];
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout>;
    const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    });
    return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

async function generateOnce(
    model: string,
    imageBase64: string,
    mimeType: string,
    symptom: string,
    useThinkingConfig: boolean
) {
    const config: Record<string, unknown> = {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.2,
        maxOutputTokens: 1024,
    };

    if (useThinkingConfig) {
        config.thinkingConfig = { thinkingBudget: 0 };
    }

    const response = await withTimeout(
        ai.models.generateContent({
            model,
            contents: [
                {
                    role: "user",
                    parts: [
                        { inlineData: { data: imageBase64, mimeType } },
                        {
                            text: symptom
                                ? `User-reported symptom: "${symptom}". Perform a full E-Triage assessment.`
                                : "Perform a full E-Triage assessment on this electronic device.",
                        },
                    ],
                },
            ],
            config,
        }),
        MODEL_TIMEOUT_MS,
        model
    );

    return response.text;
}

async function callGeminiWithFallback(imageBase64: string, mimeType: string, symptom: string) {
    const models = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
    const errors: string[] = [];

    for (const model of models) {
        const useThinkingConfig = model === "gemini-3.5-flash";
        const startedAt = Date.now();
        try {
            const text = await generateOnce(model, imageBase64, mimeType, symptom, useThinkingConfig);
            if (text) {
                console.log(`[E-Triage] ${model} succeeded in ${Date.now() - startedAt}ms`);
                return text;
            }
            const emptyMsg = "Empty response from model";
            console.warn(`Model ${model} returned empty text.`);
            errors.push(`${model}: ${emptyMsg}`);
        } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            // If gemini-3.5-flash rejects thinkingConfig, retry once without it
            if (useThinkingConfig && /thinking/i.test(errMsg)) {
                console.warn(`Model ${model} rejected thinkingConfig, retrying without it:`, errMsg);
                const retryStart = Date.now();
                try {
                    const text = await generateOnce(model, imageBase64, mimeType, symptom, false);
                    if (text) {
                        console.log(`[E-Triage] ${model} succeeded in ${Date.now() - retryStart}ms`);
                        return text;
                    }
                    errors.push(`${model}: Empty response on retry`);
                } catch (retryErr) {
                    const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
                    console.warn(`Model ${model} retry failed:`, retryErr);
                    errors.push(`${model}: ${retryMsg}`);
                }
            } else {
                console.warn(`Model ${model} failed:`, err);
                errors.push(`${model}: ${errMsg}`);
            }
        }
    }

    throw new Error(errors.length > 0 ? errors.join(" | ") : "All Gemini models failed.");
}

export async function POST(req: NextRequest) {
    try {
        if (!process.env.GEMINI_API_KEY) {
            return NextResponse.json(
                { error: "GEMINI_API_KEY manquante dans .env.local (redémarre npm run dev)." },
                { status: 500 }
            );
        }

        const body = await req.json();
        const { imageBase64, mimeType = "image/jpeg", symptom = "" } = body;

        if (!imageBase64) {
            return NextResponse.json({ error: "Missing image data." }, { status: 400 });
        }

        const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
        const rawText = await callGeminiWithFallback(cleanBase64, mimeType, symptom);

        // Nettoie d'éventuelles balises ```json ... ```
        const cleanedJson = rawText
            .trim()
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/, "");

        const parsed = TriageAISchema.parse(JSON.parse(cleanedJson));

        if (!parsed.isElectronicDevice) {
            return NextResponse.json(
                {
                    error:
                        parsed.rejectionReason ||
                        "No electronic device detected in this image.",
                    code: "NON_ELECTRONIC",
                },
                { status: 422 }
            );
        }

        const totalPartsValue = parsed.salvageableParts.reduce(
            (sum, p) => sum + (p.estimatedValueUsd || 0),
            0
        );

        const impact = computeImpact(parsed.category, parsed.verdict, totalPartsValue);
        const repairGuides = await fetchIFixitGuides(parsed.deviceName, parsed.category);

        return NextResponse.json({
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            ...parsed,
            impact,
            repairGuides,
        });
    } catch (error: unknown) {
        console.error("E-Triage API error:", error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json(
            {
                error:
                    process.env.NODE_ENV === "development"
                        ? `Debug: ${message}`
                        : "Failed to analyze device. Please try a clearer photo.",
            },
            { status: 500 }
        );
    }
}