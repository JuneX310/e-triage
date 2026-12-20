# E-Triage — Circular E-Waste Diagnostic Bench

**E-Triage** is a circular economy diagnostic tool that turns any hardware photo into an actionable **REPAIR / SALVAGE / RECYCLE** decision, complete with deterministic UN WEEE environmental impact metrics, safety advisories, live iFixit repair guides, and **Open Repair Data Standard (ORDS)** exports.

Built for **Arbiter Hacks V1**.

- **Live App:** https://e-triage.vercel.app
- **Demo Video (1:25):** https://youtu.be/QUXiUgwXtLk

---

## Why E-Triage?

Over **62 million metric tons** of e-waste are generated annually, and less than a quarter is formally recycled. A major bottleneck in repair cafés, campus IT desks, and refurbishment hubs is **Level-1 triage**: deciding in seconds whether a device is worth repairing, harvesting for parts, or routing to hazardous WEEE recycling—without guessing or hallucinating impact numbers.

## Key Features

- **Multimodal Hardware Triage (Gemini Vision + Zod):** Upload a device photo and optional symptom to receive a structured `REPAIR`, `SALVAGE`, or `RECYCLE` verdict, confidence score, component salvage breakdown, and step-by-step diagnostic checklist.
- **Anti-Hallucination Guardrail (`HTTP 422`):** Non-electronic uploads (plants, furniture, food, etc.) are cleanly rejected at the API boundary with `HTTP 422 NON_ELECTRONIC`, clearing any stale UI state.
- **Zero-Hallucination Impact Math:** Perception is handled by Gemini Vision, while **100% of weight diversion, CO₂ avoided, and critical material recovery** (copper, gold, lithium, cobalt) is computed deterministically in TypeScript using UN Global E-waste Monitor / WEEE baselines across 9 categories (including `large_appliance`).
- **Cascading Live iFixit Integration:** Automatically fetches live community repair guides from the iFixit v2.0 API using multi-stage query fallback (cleaned model name → keyword match → category fallback → direct search link).
- **Safety Advisories & WEEE Routing:** Flags `LOW`, `MEDIUM`, or `HIGH` workshop hazards (Li-ion batteries, high-voltage capacitors, refrigerant gas) alongside the target WEEE recycling stream.
- **Printable PDF Repair Passports:** One-click 1-page printable diagnostic passport designed to be taped directly onto units in a repair queue, plus raw JSON export.
- **Impact Dashboard & ORDS Export:** Local-first analytics dashboard with verdict breakdowns, **Open Repair Data Standard (ORDS) CSV** export, and an **Annual Scale Simulator** projecting impact from a single campus up to a mid-size city.

---

## Architecture & Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **AI & Validation:** `@google/genai` (Gemini Vision with model fallback & timeout protection) + `Zod` discriminated union schemas
- **External Data:** iFixit API v2.0 (`suggest` endpoint)
- **Design System:** Custom *Industrial Bench* UI (light & dark themes)
- **Deployment:** Vercel

### Separation of Concerns

```text
Image + Symptom ──▶ /api/triage ──▶ Gemini Vision (Perception only)
                                         │
                                    Zod Validation
                                    ├── isElectronicDevice: false ──▶ HTTP 422 Rejection
                                    └── isElectronicDevice: true
                                         ├── Deterministic UN WEEE Engine (TypeScript)
                                         └── Cascading iFixit v2.0 Lookup
                                         ▼
                              Structured Diagnostic Report
```

---

## Local Setup

### Prerequisites
- Node.js 20+
- A [Google AI Studio (Gemini) API key](https://aistudio.google.com/apikey)

### Run Locally

```bash
git clone https://github.com/JuneX310/e-triage.git
cd e-triage
npm install
```

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

---

## Standards & References

- **UN Global E-waste Monitor (UNITAR / ITU):** Baseline e-waste weight, CO₂ lifecycle factors, and material composition estimates across device categories.
- **Open Repair Data Standard (ORDS):** Open schema maintained by the Open Repair Alliance for interoperable community repair logs (`CSV` export in Impact Dashboard).
- **EU WEEE Directive (2012/19/EU):** Waste Electrical and Electronic Equipment stream classification and hazardous component handling guidance.
- **iFixit API v2.0:** Live community repair guide discovery (`https://www.ifixit.com/api/2.0/suggest`).
