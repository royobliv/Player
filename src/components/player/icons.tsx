export function ShipWheel({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx="24" cy="24" r="12" />
      <circle cx="24" cy="24" r="4" fill="currentColor" />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i * Math.PI) / 4;
        return (
          <line
            key={i}
            x1={24 + Math.cos(a) * 4}
            y1={24 + Math.sin(a) * 4}
            x2={24 + Math.cos(a) * 21}
            y2={24 + Math.sin(a) * 21}
          />
        );
      })}
    </svg>
  );
}

export function Seek20Icon({
  direction = "back",
  className = "",
}: {
  direction?: "back" | "forward";
  className?: string;
}) {
  const isBack = direction === "back";
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
      {/* Circular arrow arc */}
      {isBack ? (
        <path
          d="M16 4C9.37 4 4 9.37 4 16c0 3.03 1.13 5.8 3 7.93l1.5-1.32A9.95 9.95 0 0 1 6 16c0-5.52 4.48-10 10-10 2.92 0 5.55 1.25 7.4 3.25L20 12.5h8V4.5l-3.2 3.2A11.95 11.95 0 0 0 16 4z"
          fill="currentColor"
        />
      ) : (
        <path
          d="M16 4c6.63 0 12 5.37 12 12 0 3.03-1.13 5.8-3 7.93l-1.5-1.32A9.95 9.95 0 0 0 26 16c0-5.52-4.48-10-10-10-2.92 0-5.55 1.25-7.4 3.25L12 12.5H4V4.5l3.2 3.2A11.95 11.95 0 0 1 16 4z"
          fill="currentColor"
        />
      )}
      {/* Tabular-nums '20' label inside */}
      <text
        x="16"
        y="19"
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="9.5"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
        fill="currentColor"
        letterSpacing="-0.5px"
      >
        20
      </text>
    </svg>
  );
}

export function BufferSpinner({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={`player-buffer-spinner h-7 w-7 ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {/* 2px white/20 full circle */}
      <circle cx="16" cy="16" r="13" stroke="rgba(255, 255, 255, 0.20)" strokeWidth="2.5" />
      {/* 2px accent arc rotating */}
      <circle
        cx="16"
        cy="16"
        r="13"
        stroke="var(--p-accent, #FF6D29)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="81.68"
        strokeDashoffset="61.26"
      />
    </svg>
  );
}

export function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative flex items-center justify-center rounded-xl border border-primary/30 bg-surface/80 p-1.5 shadow-[0_0_16px_oklch(0.70_0.19_45/0.22)] backdrop-blur-md ${className}`}
    >
      <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="brandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--color-peach, #FFC9A8)" />
            <stop offset="100%" stopColor="var(--color-primary, #FF6D29)" />
          </linearGradient>
          <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--color-peach, #FFC9A8)" stopOpacity="0.8" />
            <stop offset="100%" stopColor="var(--color-primary, #FF6D29)" stopOpacity="0.2" />
          </radialGradient>
        </defs>

        {/* Outer helm wheel spokes */}
        <g fill="none" stroke="url(#brandGrad)" strokeWidth="2.5" strokeLinecap="round">
          <circle cx="24" cy="24" r="14" strokeWidth="2.2" strokeOpacity="0.9" />
          <circle cx="24" cy="24" r="7" strokeWidth="1.8" strokeOpacity="0.75" />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <line
                key={i}
                x1={24 + Math.cos(a) * 7}
                y1={24 + Math.sin(a) * 7}
                x2={24 + Math.cos(a) * 21}
                y2={24 + Math.sin(a) * 21}
              />
            );
          })}
        </g>

        {/* Center play triangle */}
        <polygon
          points="21,17 31,24 21,31"
          fill="url(#brandGrad)"
          filter="drop-shadow(0 1px 2px rgba(0,0,0,0.5))"
        />
      </svg>
    </div>
  );
}
