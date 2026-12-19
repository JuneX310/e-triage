import { computeImpact } from "@/data/ewaste-factors";
import type { DemoSample, TriageResult } from "@/types/triage";

function makeSchematicSvg(title: string, code: string, accent: string, detail: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#2E2E2B" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="800" height="480" fill="#141413"/>
  <rect width="800" height="480" fill="url(#grid)" opacity="0.55"/>
  <rect x="28" y="28" width="744" height="424" rx="8" fill="#1C1C1A" stroke="#2E2E2B" stroke-width="1.5"/>
  <line x1="28" y1="74" x2="772" y2="74" stroke="#2E2E2B" stroke-width="1"/>
  <circle cx="52" cy="51" r="5" fill="${accent}"/>
  <text x="68" y="55" fill="#A1A09A" font-family="monospace" font-size="13">SAMPLE CASE · ${code}</text>
  <text x="748" y="55" text-anchor="end" fill="#73726C" font-family="monospace" font-size="12">REFERENCE IMAGE</text>
  <g transform="translate(400 240)">
    <rect x="-148" y="-88" width="296" height="170" rx="6" fill="#181816" stroke="${accent}" stroke-width="1.5" stroke-opacity="0.75"/>
    <rect x="-124" y="-64" width="248" height="122" rx="4" fill="#232320" stroke="#2E2E2B" stroke-width="1"/>
    <line x1="-96" y1="-30" x2="96" y2="-30" stroke="${accent}" stroke-width="1.5" stroke-opacity="0.45"/>
    <line x1="-96" y1="0" x2="58" y2="0" stroke="#73726C" stroke-width="1.5"/>
    <line x1="-96" y1="26" x2="84" y2="26" stroke="#44433E" stroke-width="1.5"/>
    <circle cx="94" cy="24" r="12" fill="none" stroke="${accent}" stroke-width="1.5"/>
    <circle cx="94" cy="24" r="3.5" fill="${accent}"/>
  </g>
  <text x="400" y="392" text-anchor="middle" fill="#F4F3EE" font-family="sans-serif" font-weight="600" font-size="20">${title}</text>
  <text x="400" y="418" text-anchor="middle" fill="#A1A09A" font-family="monospace" font-size="12.5">${detail}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const laptopParts = [
  {
    part: "256GB NVMe M.2 SSD",
    estimatedValueUsd: 24,
    reuseIdea: "Install in a $10 USB-C enclosure as a fast external scratch drive",
  },
  {
    part: "16GB DDR4 SO-DIMM Module",
    estimatedValueUsd: 22,
    reuseIdea: "Upgrade an older office laptop or mini-PC homelab node",
  },
  {
    part: "13.3\" FHD IPS LCD Panel",
    estimatedValueUsd: 48,
    reuseIdea: "Pair with an eDP controller board to build a portable second monitor",
  },
  {
    part: "USB-C / DC-In Charging Daughterboard",
    estimatedValueUsd: 16,
    reuseIdea: "Replaceable modular board ($16 part restores full laptop usability)",
  },
];

const chargerParts = [
  {
    part: "Braided 2m USB-C Output Cable",
    estimatedValueUsd: 4,
    reuseIdea: "Cut clean behind strain relief for low-voltage 5V/12V bench leads",
  },
  {
    part: "Copper Transformer Winding",
    estimatedValueUsd: 2,
    reuseIdea: "High-purity enameled copper wire recovered at certified WEEE smelter",
  },
];

const routerParts = [
  {
    part: "3x Dual-Band RP-SMA Antennas (5dBi)",
    estimatedValueUsd: 14,
    reuseIdea: "Reuse on PCIe Wi-Fi cards, SDR dongles, or Zigbee coordinators",
  },
  {
    part: "Extruded Aluminum SoC Heatsinks",
    estimatedValueUsd: 6,
    reuseIdea: "Thermal cooling for Raspberry Pi clusters or LED driver builds",
  },
  {
    part: "12V 2.5A Barrel Power Supply",
    estimatedValueUsd: 10,
    reuseIdea: "Power LED strips, desktop switches, or DIY Arduino/ESP32 rigs",
  },
  {
    part: "5-Port Gigabit Ethernet Magnetics & Jacks",
    estimatedValueUsd: 8,
    reuseIdea: "Desoldered spare components for electronics repair benches",
  },
];

export const DEMO_SAMPLES: DemoSample[] = [
  {
    key: "laptop-2017",
    label: "2017 Laptop — Won't Charge",
    subtitle: "Dell XPS 13 9360 • REPAIR",
    symptom: "Laptop powers on briefly with adapter wiggled, battery stuck at 0% and won't charge.",
    previewImage: makeSchematicSvg(
      "2017 Ultrabook (Dell XPS 13 9360)",
      "LAPTOP-9360",
      "#10B981",
      "DC-IN PORT WEAR DETECTED • MODULAR CHASSIS • HIGH REPAIR ROI"
    ),
    result: {
      deviceName: "Dell XPS 13 9360 (2017 Ultrabook)",
      category: "laptop",
      confidence: 96,
      verdict: "REPAIR",
      verdictRationale:
        "Intermittent charging when the plug is moved strongly indicates a worn modular DC-in jack or depleted 4-cell battery rather than motherboard failure. A $16–$35 modular repair extends device life by 3+ years and avoids 196 kg of manufacturing CO2.",
      safetyAlert: {
        level: "MEDIUM",
        hazards: [
          "60Wh Lithium-polymer battery puncture & thermal runaway risk",
          "ESD-sensitive logic board components",
        ],
        handlingAdvice:
          "Disconnect the internal battery ribbon cable before touching any board connectors and inspect cells for swelling.",
      },
      salvageableParts: laptopParts,
      diagnosticSteps: [
        "Perform a 30-second flea-power reset: unplug AC adapter, remove bottom Torx T5 cover, disconnect battery cable, and hold power button for 30s.",
        "Inspect the modular DC-in jack cable and USB-C port with a flashlight for bent pins or loose solder joints; test with a known-good 45W+ USB-C PD charger.",
        "Boot into BIOS diagnostics (F12) to read battery health percentage; if battery reads 'Poor' or 'Failed', replace the 60Wh pack or $16 DC-in harness.",
      ],
      recyclingStream: "WEEE Cat. 6 — Small IT & Telecommunications (Only if motherboard shorted)",
      symptom: "Laptop powers on briefly with adapter wiggled, battery stuck at 0% and won't charge.",
      repairGuides: [
        {
          title: "Dell XPS 13 9360 Battery Replacement",
          url: "https://www.ifixit.com/Guide/Dell+XPS+13+9360+Battery+Replacement/103960",
        },
        {
          title: "Dell XPS 13 9360 DC-In Power Jack Replacement",
          url: "https://www.ifixit.com/Guide/Dell+XPS+13+9360+DC-In+Power+Jack+Replacement/112989",
        },
        {
          title: "Dell XPS 13 9360 Repairability & Teardown Hub",
          url: "https://www.ifixit.com/Device/Dell_XPS_13_9360",
        },
      ],
      impact: computeImpact(
        "laptop",
        "REPAIR",
        laptopParts.reduce((s, p) => s + p.estimatedValueUsd, 0)
      ),
    },
  },
  {
    key: "charger-65w",
    label: "Damaged 65W USB-C Charger",
    subtitle: "Cracked GaN Adapter • RECYCLE",
    symptom: "Dropped on concrete, plastic casing cracked open, emits faint buzzing sound when plugged in.",
    previewImage: makeSchematicSvg(
      "Damaged 65W GaN USB-C Charger",
      "PSU-65W-GAN",
      "#F43F5E",
      "ENCLOSURE BREACH • HIGH-VOLTAGE PRIMARY CAPACITOR HAZARD"
    ),
    result: {
      deviceName: "65W GaN USB-C PD Power Adapter (Cracked Housing)",
      category: "charger_adapter",
      confidence: 94,
      verdict: "RECYCLE",
      verdictRationale:
        "Ultrasonically welded switch-mode power supplies with cracked enclosures and audible arcing pose severe electrocution and fire hazards. Do not attempt repair; route immediately to certified e-waste metal recovery.",
      safetyAlert: {
        level: "HIGH",
        hazards: [
          "Lethal 320V–400V DC charge retained on primary bulk capacitors",
          "Compromised mains isolation & electrical fire risk",
          "Exposed sharp fractured polycarbonate casing",
        ],
        handlingAdvice:
          "Unplug immediately without touching exposed internals, tape over the crack, and place in a sealed WEEE drop-off bin.",
      },
      salvageableParts: chargerParts,
      diagnosticSteps: [
        "Do NOT plug the adapter back into AC mains; buzzing confirms loose transformer ferrite core or primary-side arcing.",
        "Visually verify whether the USB-C cable is detachable; keep only intact detachable cables and discard frayed leads.",
        "Tape the cracked casing shut with insulating tape and deposit at a municipal or retail WEEE collection kiosk.",
      ],
      recyclingStream: "WEEE Cat. 5 — Small Electrical Equipment (Power Supplies & Transformers)",
      symptom: "Dropped on concrete, plastic casing cracked open, emits faint buzzing sound when plugged in.",
      impact: computeImpact(
        "charger_adapter",
        "RECYCLE",
        chargerParts.reduce((s, p) => s + p.estimatedValueUsd, 0)
      ),
    },
  },
  {
    key: "router-dead",
    label: "Dead Wi-Fi Router",
    subtitle: "AC1900 Dual-Band • SALVAGE",
    symptom: "No LEDs light up after lightning storm; faint burnt smell near WAN port.",
    previewImage: makeSchematicSvg(
      "Dead AC1900 Dual-Band Wi-Fi Router",
      "NET-AC1900",
      "#F59E0B",
      "SURGE-DAMAGED WAN PHY • HIGH-VALUE EXTERNAL ANTENNAS & PSU"
    ),
    result: {
      deviceName: "AC1900 Dual-Band Gigabit Wi-Fi Router",
      category: "router_modem",
      confidence: 91,
      verdict: "SALVAGE",
      verdictRationale:
        "Surge damage across the WAN transformer and main SoC makes board-level repair uneconomical on an older Wi-Fi 5 unit. However, the external 12V PSU, RP-SMA antennas, and aluminum heatsinks are fully reusable.",
      safetyAlert: {
        level: "LOW",
        hazards: [
          "Minor sharp edges on RF EMI shielding cans",
          "Lead-free solder dust if desoldering components",
        ],
        handlingAdvice:
          "Unplug the external 12V wall adapter first and verify no burnt capacitors before unscrewing the shell.",
      },
      salvageableParts: routerParts,
      diagnosticSteps: [
        "Measure the external 12V barrel power supply with a multimeter to confirm 12.0V DC output (usually survives WAN-side lightning surges).",
        "Unscrew the 3x RP-SMA dual-band antennas and open the chassis to harvest the aluminum heatsinks and intact cooling pads.",
        "Send the stripped bare PCB with gold-plated edge contacts and copper magnetics to WEEE Cat. 6 small IT recycling.",
      ],
      recyclingStream: "WEEE Cat. 6 — Small IT & Telecommunications (PCB Precious Metal Stream)",
      symptom: "No LEDs light up after lightning storm; faint burnt smell near WAN port.",
      impact: computeImpact(
        "router_modem",
        "SALVAGE",
        routerParts.reduce((s, p) => s + p.estimatedValueUsd, 0)
      ),
    },
  },
];

export const SEED_HISTORY: TriageResult[] = [
  {
    id: "seed-thinkpad-t480",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 52).toISOString(),
    deviceName: "Lenovo ThinkPad T480 (14\" Business Laptop)",
    category: "laptop",
    confidence: 97,
    verdict: "REPAIR",
    verdictRationale:
      "Faulty Thunderbolt USB-C firmware and worn internal bridge battery are straightforward fixes on this highly modular chassis. Restoring service avoids nearly 200 kg of embodied manufacturing emissions.",
    safetyAlert: {
      level: "MEDIUM",
      hazards: ["Dual lithium-ion battery packs (internal + external)"],
      handlingAdvice: "Disable internal battery in BIOS before removing the bottom base cover.",
    },
    salvageableParts: [
      { part: "512GB NVMe SSD", estimatedValueUsd: 35, reuseIdea: "Reuse as boot drive" },
      { part: "16GB DDR4 RAM", estimatedValueUsd: 24, reuseIdea: "Upgrade secondary laptop" },
      { part: "Backlit Keyboard Module", estimatedValueUsd: 30, reuseIdea: "Direct ThinkPad spare" },
    ],
    diagnosticSteps: [
      "Boot using emergency pinhole reset button on the underside.",
      "Update Thunderbolt controller firmware to prevent EEPROM wear.",
      "Swap degraded internal 24Wh battery pack.",
    ],
    recyclingStream: "WEEE Cat. 6 — Small IT & Telecommunications",
    symptom: "Thunderbolt port intermittent and battery drains in 25 minutes.",
    impact: computeImpact("laptop", "REPAIR", 89),
  },
  {
    id: "seed-gpu-gtx1070",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    deviceName: "NVIDIA GeForce GTX 1070 8GB Desktop GPU",
    category: "desktop_component",
    confidence: 93,
    verdict: "SALVAGE",
    verdictRationale:
      "Severe VRAM artifacting after thermal paste dry-out indicates BGA memory failure that exceeds card market value. Dual axial fans, copper heatpipe cooler, and backplate retain strong salvage utility.",
    safetyAlert: {
      level: "LOW",
      hazards: ["ESD sensitivity", "Sharp aluminum fin stack"],
      handlingAdvice: "Handle by PCB edges and bag fans separately to prevent blade damage.",
    },
    salvageableParts: [
      { part: "Dual 90mm PWM Cooler Fans", estimatedValueUsd: 18, reuseIdea: "Replacement shroud fans" },
      { part: "Copper Heatpipe Fin Assembly", estimatedValueUsd: 22, reuseIdea: "High-grade copper/aluminum heatsink" },
      { part: "Anodized Metal Backplate", estimatedValueUsd: 12, reuseIdea: "Custom PC mod / spare part" },
    ],
    diagnosticSteps: [
      "Confirm artifacting persists across DisplayPort and HDMI outputs.",
      "Remove 4 spring-loaded cooler screws to harvest heatsink and PWM fan shroud.",
      "Route bare gold-fingered PCB to precious metal e-waste recovery.",
    ],
    recyclingStream: "WEEE Cat. 6 — Printed Circuit Boards (High Gold Grade)",
    symptom: "Purple horizontal artifacts on boot, Code 43 in Device Manager.",
    impact: computeImpact("desktop_component", "SALVAGE", 52),
  },
  {
    id: "seed-phone-swollen",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    deviceName: "2019 Android Smartphone (Swollen Battery)",
    category: "smartphone",
    confidence: 95,
    verdict: "RECYCLE",
    verdictRationale:
      "Severe lithium-ion pouch expansion has delaminated the OLED panel and bent the midframe, creating an acute thermal runaway hazard. Prioritize certified hazardous battery recycling over DIY disassembly.",
    safetyAlert: {
      level: "HIGH",
      hazards: [
        "Swollen lithium-ion pouch cell — fire & toxic gas venting hazard",
        "Shattered display glass splinters",
      ],
      handlingAdvice:
        "Do NOT charge, compress, or puncture; store in a fire-safe sand/metal container and deliver to a certified battery recycler.",
    },
    salvageableParts: [
      { part: "SIM Tray & External Buttons", estimatedValueUsd: 4, reuseIdea: "Small mechanical spares" },
    ],
    diagnosticSteps: [
      "Keep device powered off and completely disconnected from any charger.",
      "Place inside a non-combustible container away from flammable materials.",
      "Hand directly to a certified hazardous e-waste / Call2Recycle drop-off technician.",
    ],
    recyclingStream: "WEEE Cat. 6 + Hazardous Lithium-Ion Battery Stream (UN 3481)",
    symptom: "Back glass pushed open by expanding battery.",
    impact: computeImpact("smartphone", "RECYCLE", 4),
  },
];
