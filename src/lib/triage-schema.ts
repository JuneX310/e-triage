import { z } from "zod";

const DeviceCategoryEnum = z.enum([
    "laptop",
    "smartphone",
    "router_modem",
    "charger_adapter",
    "desktop_component",
    "peripheral",
    "monitor_display",
    "large_appliance",
    "other_electronics",
]);

export const TriageAISchema = z.discriminatedUnion("isElectronicDevice", [
    z.object({
        isElectronicDevice: z.literal(false),
        rejectionReason: z.string().optional(),
    }),
    z.object({
        isElectronicDevice: z.literal(true),
        rejectionReason: z.string().optional(),
        deviceName: z.string(),
        category: DeviceCategoryEnum,
        confidence: z.number().min(0).max(100),
        verdict: z.enum(["REPAIR", "SALVAGE", "RECYCLE"]),
        verdictRationale: z.string(),
        safetyAlert: z.object({
            level: z.enum(["LOW", "MEDIUM", "HIGH"]),
            hazards: z.array(z.string()),
            handlingAdvice: z.string(),
        }),
        salvageableParts: z.array(
            z.object({
                part: z.string(),
                estimatedValueUsd: z.number(),
                reuseIdea: z.string(),
            })
        ),
        diagnosticSteps: z.array(z.string()).min(1),
        recyclingStream: z.string(),
    }),
]);

export type TriageAIOutput = z.infer<typeof TriageAISchema>;
