interface ETriageLogoProps {
  size?: number;
  className?: string;
}

export function ETriageLogo({ size = 36, className = "" }: ETriageLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Crisp technical frame */}
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="6"
        fill="var(--bg-subtle)"
        stroke="var(--border)"
        strokeWidth="1.5"
      />

      {/* Top-right circular recycling arrow merging into circuit trace */}
      <path
        d="M 11.5 21.5 A 13 13 0 0 1 35 15.2"
        stroke="var(--text-primary)"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M 31.8 11.5 L 36.2 15.8 L 30.8 17.6"
        stroke="var(--text-primary)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Bottom-left circular recycling arrow */}
      <path
        d="M 36.5 26.5 A 13 13 0 0 1 13 32.8"
        stroke="var(--text-primary)"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M 16.2 36.5 L 11.8 32.2 L 17.2 30.4"
        stroke="var(--text-primary)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Microchip perimeter pins (N, S, E, W) */}
      <line x1="24" y1="6.5" x2="24" y2="11" stroke="var(--text-primary)" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="24" y1="37" x2="24" y2="41.5" stroke="var(--text-primary)" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="6.5" y1="24" x2="11" y2="24" stroke="var(--text-primary)" strokeWidth="1.7" strokeLinecap="round" />
      <line x1="37" y1="24" x2="41.5" y2="24" stroke="var(--text-primary)" strokeWidth="1.7" strokeLinecap="round" />

      {/* Inner microchip square die */}
      <rect
        x="15.5"
        y="15.5"
        width="17"
        height="17"
        rx="2.5"
        fill="var(--bg-surface)"
        stroke="var(--border-strong)"
        strokeWidth="1.4"
      />

      {/* Center leaf-trace node */}
      <path
        d="M 20.2 28.2 C 20.2 22.5 23.8 19.6 28.4 19.4 C 28.2 24.1 25.4 28.2 20.2 28.2 Z"
        fill="var(--repair-bg)"
        stroke="var(--repair-dot)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Leaf central circuit vein */}
      <path
        d="M 20.2 28.2 L 25.4 22.8"
        stroke="var(--repair-dot)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="25.8" cy="22.4" r="1.5" fill="var(--accent)" />
    </svg>
  );
}
