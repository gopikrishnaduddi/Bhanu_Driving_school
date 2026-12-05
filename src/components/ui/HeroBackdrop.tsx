import { cn } from '../../utils/cn';

/**
 * Illustrated night road used while the 3D hero loads and whenever 3D is
 * unavailable. Pure SVG and CSS: an illustration, not a photograph.
 */
export function HeroBackdrop({ hidden = false }: { hidden?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'absolute inset-0 overflow-hidden bg-ink transition-opacity duration-[1400ms] ease-out',
        hidden && 'opacity-0',
      )}
    >
      <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_70%_58%,rgb(212_175_55/0.16),transparent_70%)]" />
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        role="presentation"
      >
        <defs>
          <linearGradient id="hb-road" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#111" stopOpacity="0" />
            <stop offset="1" stopColor="#161616" stopOpacity="1" />
          </linearGradient>
          <radialGradient id="hb-lamp" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff4dc" stopOpacity="0.95" />
            <stop offset="0.25" stopColor="#e5c76b" stopOpacity="0.45" />
            <stop offset="1" stopColor="#e5c76b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hb-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e5c76b" stopOpacity="0.28" />
            <stop offset="1" stopColor="#e5c76b" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Horizon */}
        <line x1="0" y1="520" x2="1600" y2="520" stroke="rgb(212 175 55 / 0.14)" strokeWidth="1" />
        {/* Road in perspective, vanishing towards the right third */}
        <path d="M1080 520 L1140 520 L1600 900 L520 900 Z" fill="url(#hb-road)" />
        <path d="M1080 520 L520 900" stroke="rgb(245 243 238 / 0.25)" strokeWidth="2" fill="none" />
        <path d="M1140 520 L1600 900" stroke="rgb(245 243 238 / 0.25)" strokeWidth="2" fill="none" />
        <path
          d="M1110 520 L1060 900"
          stroke="#d4af37"
          strokeWidth="5"
          strokeDasharray="34 30"
          fill="none"
          className="hb-dash"
        />
        {/* Approaching headlights */}
        <path d="M1088 556 L960 900 L1250 900 L1132 556 Z" fill="url(#hb-beam)" />
        <circle cx="1094" cy="552" r="34" fill="url(#hb-lamp)" />
        <circle cx="1128" cy="552" r="34" fill="url(#hb-lamp)" />
      </svg>
      <style>{`
        .hb-dash { animation: hb-dash 1.6s linear infinite; }
        @keyframes hb-dash { to { stroke-dashoffset: -64; } }
        @media (prefers-reduced-motion: reduce) { .hb-dash { animation: none; } }
      `}</style>
    </div>
  );
}
