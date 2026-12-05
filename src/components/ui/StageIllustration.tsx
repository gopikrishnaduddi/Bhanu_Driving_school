/** Top-down line drawings of each journey stage, used by the 2D (no-WebGL / reduced-motion) journey. */

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Car({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x={-9} y={-16} width={18} height={32} rx={5} fill="currentColor" />
      <rect x={-6} y={-8} width={12} height={9} rx={2} fill="#111" />
    </g>
  );
}

function Cone({ x, y }: { x: number; y: number }) {
  return <path d={`M${x} ${y - 7} L${x + 6} ${y + 5} L${x - 6} ${y + 5} Z`} fill="#ea580c" />;
}

export function StageIllustration({ stage }: { stage: number }) {
  return (
    <svg viewBox="0 0 320 220" className="h-auto w-full text-gold" role="presentation" aria-hidden="true">
      <rect x="1" y="1" width="318" height="218" fill="#111111" stroke="rgb(212 175 55 / 0.18)" />
      {stage === 0 ? (
        <>
          <path d="M60 20 V200 M260 20 V200" {...line} strokeOpacity="0.35" />
          <path d="M160 200 C 110 170, 110 150, 160 130 S 210 90, 160 70 S 110 40, 160 20" {...line} strokeDasharray="8 8" />
          <Cone x={160} y={150} />
          <Cone x={160} y={100} />
          <Cone x={160} y={50} />
          <Car x={160} y={190} />
        </>
      ) : null}
      {stage === 1 ? (
        <>
          {[0, 1, 2, 3, 4].map((index) => (
            <path key={index} d={`M${40 + index * 50} 30 V100`} {...line} strokeOpacity="0.5" />
          ))}
          <path d="M40 30 H240" {...line} strokeOpacity="0.5" />
          <Car x={115} y={62} />
          <path d="M270 190 C 270 140, 230 110, 170 100" {...line} strokeDasharray="7 7" />
          <path d="M176 92 L166 100 L178 106" {...line} />
          <Car x={270} y={185} />
          <path d="M20 150 H300" {...line} strokeOpacity="0.2" />
        </>
      ) : null}
      {stage === 2 ? (
        <>
          <path d="M120 0 V220 M200 0 V220 M0 80 H320 M0 140 H320" {...line} strokeOpacity="0.45" />
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <rect key={index} x={126 + index * 12} y={146} width="7" height="18" fill="currentColor" fillOpacity="0.6" />
          ))}
          <path d="M160 0 V60 M160 160 V220" {...line} strokeDasharray="8 10" strokeOpacity="0.6" />
          <rect x="60" y="10" width="44" height="56" fill="none" stroke="currentColor" strokeOpacity="0.3" />
          <rect x="216" y="160" width="60" height="50" fill="none" stroke="currentColor" strokeOpacity="0.3" />
          <rect x="96" y="150" width="12" height="30" rx="3" fill="#1c1c1c" stroke="currentColor" />
          <circle cx="102" cy="158" r="3" fill="#ff3a24" />
          <circle cx="102" cy="172" r="3" fill="#2cff8a" fillOpacity="0.35" />
          <Car x={140} y={195} />
        </>
      ) : null}
      {stage === 3 ? (
        <>
          <circle cx="250" cy="70" r="20" fill="currentColor" fillOpacity="0.85" />
          <path d="M0 110 L60 60 L110 95 L170 45 L240 100 L320 70" {...line} strokeOpacity="0.5" />
          <path d="M150 110 L40 220 M170 110 L280 220" {...line} />
          <path d="M160 116 V220" {...line} strokeDasharray="10 12" />
          <path d="M0 110 H320" {...line} strokeOpacity="0.3" />
          <Car x={130} y={185} />
        </>
      ) : null}
    </svg>
  );
}
