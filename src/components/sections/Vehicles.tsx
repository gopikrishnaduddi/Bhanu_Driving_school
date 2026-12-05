import { Suspense, lazy, useRef, useState } from 'react';
import { Check, Hand, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { vehicles, type VehicleId } from '../../data/vehicles';
import { useExperience } from '../../context/ExperienceContext';
import { useEnquiry } from '../../context/EnquiryContext';
import { useInView } from '../../hooks/useInView';
import { useReveal } from '../../animations/reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import type { ShowroomApi } from '../three/VehicleShowroom';
import { cn } from '../../utils/cn';

const VehicleShowroom = lazy(() => import('../three/VehicleShowroom'));

/** Side-view line drawing used when 3D is unavailable. Clearly an illustration. */
function VehicleSilhouette({ vehicle }: { vehicle: VehicleId }) {
  const tall = vehicle === 'wagonr';
  const roof = tall ? 62 : 82;
  return (
    <svg viewBox="0 0 400 220" className="h-full max-h-[22rem] w-full text-gold" role="img" aria-label={`Illustration of the ${vehicle === 'alto' ? 'Alto' : 'WagonR'}`}>
      <path d="M20 182 H380" stroke="rgb(212 175 55 / 0.25)" strokeWidth="2" />
      <path
        d={
          tall
            ? `M44 170 L44 128 Q46 118 62 114 L110 108 L132 ${roof} Q136 56 150 56 L300 56 Q322 56 330 76 L346 120 Q356 124 356 140 L356 170 Z`
            : `M40 170 L40 136 Q42 124 60 120 L118 112 L150 ${roof} Q156 74 170 74 L284 74 Q302 74 316 96 L342 124 Q354 128 354 144 L354 170 Z`
        }
        fill="rgb(212 175 55 / 0.08)"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d={tall ? 'M140 66 L294 66 Q312 66 318 84 L330 112 L124 112 Z' : 'M160 84 L282 84 Q296 84 306 100 L322 118 L136 116 Z'}
        fill="rgb(8 8 8 / 0.8)"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.6"
      />
      <rect x={tall ? 176 : 186} y={tall ? 40 : 58} width="64" height="14" rx="2" fill="currentColor" />
      {[110, 292].map((x) => (
        <g key={x}>
          <circle cx={x} cy="170" r="27" fill="#0b0b0b" stroke="currentColor" strokeWidth="3" />
          <circle cx={x} cy="170" r="11" fill="currentColor" fillOpacity="0.6" />
        </g>
      ))}
    </svg>
  );
}

export function Vehicles() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const { threeD } = useExperience();
  const { openEnquiry } = useEnquiry();
  const [selected, setSelected] = useState<VehicleId>('alto');
  const apiRef = useRef<ShowroomApi | null>(null);
  const [nearRef, near] = useInView<HTMLDivElement>({ rootMargin: '100% 0px', once: true });
  const [stageRef, visible] = useInView<HTMLDivElement>({ rootMargin: '0px' });
  const vehicle = vehicles.find((item) => item.id === selected) ?? vehicles[0];

  return (
    <section id="vehicles" ref={ref} aria-labelledby="vehicles-title" className="relative bg-ink py-24 md:py-32">
      <div className="shell">
        <SectionHeading
          id="vehicles-title"
          label="Our Cars"
          title="Meet Your Training Companions"
          layout="split"
          intro="Two familiar Maruti Suzuki hatchbacks, both fitted with dual controls. Drag to look around each one."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          <div
            ref={(element) => {
              nearRef.current = element;
              stageRef.current = element;
            }}
            className="relative h-[clamp(20rem,62vh,40rem)] overflow-hidden border border-line bg-ink-2 lg:col-span-8"
            data-testid="showroom"
          >
            {threeD ? (
              near ? (
                <ErrorBoundary fallback={<div className="flex h-full items-center justify-center p-8"><VehicleSilhouette vehicle={selected} /></div>}>
                  <Suspense fallback={null}>
                    <div className="absolute inset-0" role="img" aria-label={`3D model of the ${vehicle.name}. Drag to rotate.`}>
                      <VehicleShowroom vehicle={selected} active={visible} apiRef={apiRef} />
                    </div>
                  </Suspense>
                </ErrorBoundary>
              ) : null
            ) : (
              <div className="flex h-full items-center justify-center p-8" data-testid="showroom-fallback">
                <VehicleSilhouette vehicle={selected} />
              </div>
            )}

            {threeD ? (
              <p className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 text-xs text-muted">
                <Hand size={14} aria-hidden="true" className="text-gold" />
                <span className="hidden sm:inline">Drag to rotate · Ctrl/⌘ + scroll to zoom</span>
                <span className="sm:hidden">Swipe sideways to rotate · pinch to zoom</span>
              </p>
            ) : null}

            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-ink/90 to-transparent p-3 sm:p-4" data-fab-avoid>
              <fieldset className="flex rounded-[2px] border border-line bg-ink/80 p-1 backdrop-blur">
                <legend className="sr-only">Choose a car</legend>
                {vehicles.map((item) => (
                  <label
                    key={item.id}
                    className={cn(
                      'relative inline-flex min-h-10 cursor-pointer items-center px-4 font-display text-sm font-bold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-champagne',
                      selected === item.id ? 'bg-gold text-ink' : 'text-paper hover:text-champagne',
                    )}
                  >
                    <input
                      type="radio"
                      name="showroom-vehicle"
                      value={item.id}
                      checked={selected === item.id}
                      onChange={() => setSelected(item.id)}
                      className="absolute opacity-0"
                    />
                    {item.shortName}
                  </label>
                ))}
              </fieldset>
              {threeD ? (
                <div className="flex gap-1.5">
                  <button type="button" className="inline-flex h-10 w-10 items-center justify-center border border-line bg-ink/80 text-paper hover:border-gold" onClick={() => apiRef.current?.zoom(-1)} aria-label="Zoom out">
                    <ZoomOut size={17} aria-hidden="true" />
                  </button>
                  <button type="button" className="inline-flex h-10 w-10 items-center justify-center border border-line bg-ink/80 text-paper hover:border-gold" onClick={() => apiRef.current?.zoom(1)} aria-label="Zoom in">
                    <ZoomIn size={17} aria-hidden="true" />
                  </button>
                  <button type="button" className="inline-flex h-10 items-center justify-center gap-2 border border-line bg-ink/80 px-3 text-sm text-paper hover:border-gold" onClick={() => apiRef.current?.reset()} aria-label="Reset view">
                    <RotateCcw size={16} aria-hidden="true" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col border border-line bg-ink-2 p-7 sm:p-9 lg:col-span-4" aria-live="polite">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{vehicle.bodyStyle}</p>
            <h3 className="mt-3 font-display text-[clamp(1.7rem,3vw,2.3rem)] font-extrabold leading-tight tracking-[-0.03em] text-paper">
              {vehicle.name}
            </h3>
            <p className="mt-4 leading-relaxed text-paper/75">{vehicle.description}</p>
            <ul className="mt-6 grid gap-3 border-t border-hairline pt-6">
              {vehicle.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-[0.95rem] text-paper">
                  <Check size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-gold" />
                  {feature}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-8">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => openEnquiry({ courseId: 'four-wheeler' })}>
                Enquire about lessons
              </button>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                3D illustration for reference. Colours and details may differ from the school's cars.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
