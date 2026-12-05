import type { CourseId } from '../../data/courses';

/** Gold line drawings for each course: steering wheel, manual gear gate, automatic selector, speedometer. */

const stroke = {
  stroke: 'currentColor',
  fill: 'none',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

function SteeringWheelArt() {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full">
      <circle cx="60" cy="60" r="46" {...stroke} />
      <circle cx="60" cy="60" r="38" {...stroke} strokeOpacity="0.35" />
      <circle cx="60" cy="62" r="11" {...stroke} />
      <path d="M49 64 L22 72 M71 64 L98 72 M60 73 L60 104" {...stroke} />
      <path d="M30 40 Q60 26 90 40" {...stroke} strokeOpacity="0.35" />
    </svg>
  );
}

function ManualGateArt() {
  const labels: Array<[string, number, number]> = [
    ['1', 24, 12],
    ['2', 24, 112],
    ['3', 60, 12],
    ['4', 60, 112],
    ['5', 96, 12],
    ['R', 96, 112],
  ];
  return (
    <svg viewBox="0 0 120 124" className="h-full w-full">
      <path d="M24 22 V102 M60 22 V102 M96 22 V102 M24 62 H96" {...stroke} />
      <circle cx="24" cy="24" r="7" fill="currentColor" />
      {labels.map(([label, x, y]) => (
        <text key={label} x={x} y={y + 4} textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="700" fontFamily="var(--font-display)">
          {label}
        </text>
      ))}
    </svg>
  );
}

function AutomaticGateArt() {
  const positions: Array<[string, number]> = [
    ['P', 18],
    ['R', 44],
    ['N', 70],
    ['D', 96],
  ];
  return (
    <svg viewBox="0 0 120 124" className="h-full w-full">
      <path d="M52 14 V106" {...stroke} />
      <path d="M52 44 H62 M52 70 H62" {...stroke} strokeOpacity="0.5" />
      <circle cx="52" cy="96" r="7" fill="currentColor" />
      {positions.map(([label, y]) => (
        <text key={label} x={82} y={y + 4} textAnchor="middle" fill="currentColor" fontSize="13" fontWeight="700" fontFamily="var(--font-display)">
          {label}
        </text>
      ))}
    </svg>
  );
}

function SpeedometerArt() {
  const ticks = Array.from({ length: 11 }, (_, index) => {
    const angle = (-210 + index * 24) * (Math.PI / 180);
    const inner = index % 5 === 0 ? 34 : 39;
    return {
      x1: 60 + Math.cos(angle) * inner,
      y1: 66 + Math.sin(angle) * inner,
      x2: 60 + Math.cos(angle) * 46,
      y2: 66 + Math.sin(angle) * 46,
    };
  });
  const needle = (-210 + 7 * 24) * (Math.PI / 180);
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full">
      <path d="M22 96 A46 46 0 1 1 98 96" {...stroke} />
      {ticks.map((tick, index) => (
        <line key={index} {...tick} {...stroke} strokeOpacity={index % 5 === 0 ? 1 : 0.5} />
      ))}
      <line x1="60" y1="66" x2={60 + Math.cos(needle) * 32} y2={66 + Math.sin(needle) * 32} {...stroke} strokeWidth="3" />
      <circle cx="60" cy="66" r="5" fill="currentColor" />
    </svg>
  );
}

export function CourseIllustration({ course }: { course: CourseId }) {
  switch (course) {
    case 'manual':
      return <ManualGateArt />;
    case 'automatic':
      return <AutomaticGateArt />;
    case 'refresher':
      return <SpeedometerArt />;
    default:
      return <SteeringWheelArt />;
  }
}
