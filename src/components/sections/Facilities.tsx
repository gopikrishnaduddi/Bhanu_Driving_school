import { useRef } from 'react';
import {
  Building2,
  CircleParking,
  Clock,
  IdCard,
  MapPinHouse,
  Mountain,
  Route,
  ShieldCheck,
  SteeringWheel,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { facilities, type FacilityIcon } from '../../data/facilities';
import { useReveal } from '../../animations/reveal';
import { SectionHeading } from '../ui/SectionHeading';

const icons: Record<FacilityIcon, LucideIcon> = {
  pickup: MapPinHouse,
  clock: Clock,
  'one-to-one': UserRound,
  city: Building2,
  highway: Route,
  parking: CircleParking,
  hill: Mountain,
  safety: ShieldCheck,
  licence: IdCard,
  'dual-control': SteeringWheel,
};

/** Dotted route from a home pin to the car: illustrates doorstep pickup. */
function PickupRoute() {
  return (
    <svg viewBox="0 0 360 120" className="h-auto w-full max-w-[26rem] text-gold" aria-hidden="true">
      <path
        d="M30 92 C 110 92, 120 28, 200 28 S 300 70, 330 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray="10 9"
        strokeLinecap="round"
        className="pickup-route"
      />
      <g transform="translate(14 74)">
        <path d="M2 16 L16 4 L30 16 V34 H2 Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        <rect x="12" y="22" width="8" height="12" fill="currentColor" />
      </g>
      <g transform="translate(306 16)" fill="currentColor">
        <rect x="0" y="10" width="44" height="16" rx="5" />
        <path d="M8 10 L14 1 H30 L37 10 Z" />
        <circle cx="10" cy="27" r="5" fill="#111" stroke="currentColor" strokeWidth="2" />
        <circle cx="34" cy="27" r="5" fill="#111" stroke="currentColor" strokeWidth="2" />
      </g>
      <style>{`
        .pickup-route { animation: pickup-dash 2.4s linear infinite; }
        @keyframes pickup-dash { to { stroke-dashoffset: -38; } }
        @media (prefers-reduced-motion: reduce) { .pickup-route { animation: none; } }
      `}</style>
    </svg>
  );
}

export function Facilities() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  const lead = facilities.find((item) => item.weight === 'lead');
  const majors = facilities.filter((item) => item.weight === 'major');
  const minors = facilities.filter((item) => item.weight === 'minor');

  return (
    <section id="facilities" ref={ref} aria-labelledby="facilities-title" className="relative bg-ink-2 py-24 md:py-32">
      <div className="shell">
        <SectionHeading
          id="facilities-title"
          label="Facilities"
          title="Everything You Need to Drive Confidently"
          layout="split"
          intro="Practical support around every lesson, from the moment you're picked up to the day of your test."
        />

        <div className="mt-14 grid gap-4 lg:grid-cols-12">
          {lead ? (
            <article
              className="relative flex flex-col justify-between overflow-hidden border border-line bg-ink p-7 sm:p-10 lg:col-span-6 lg:row-span-2"
              aria-labelledby="facility-lead"
              data-reveal
            >
              <div>
                <MapPinHouse size={30} strokeWidth={1.5} aria-hidden="true" className="text-gold" />
                <h3 id="facility-lead" className="mt-6 font-display text-[clamp(1.8rem,3.2vw,2.6rem)] font-bold leading-[1.05] tracking-[-0.03em] text-paper">
                  {lead.title}
                </h3>
                <p className="mt-4 max-w-[26rem] text-[1.02rem] leading-relaxed text-paper/75">{lead.description}</p>
              </div>
              <div className="mt-10">
                <PickupRoute />
              </div>
            </article>
          ) : null}

          {majors.map((item) => {
            const Icon = icons[item.icon];
            return (
              <article key={item.id} className="border border-hairline bg-ink p-6 sm:p-7 lg:col-span-3" aria-labelledby={`facility-${item.id}`}>
                <Icon size={24} strokeWidth={1.6} aria-hidden="true" className="text-gold" />
                <h3 id={`facility-${item.id}`} className="heading-card mt-5 text-paper">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[0.95rem] leading-relaxed text-muted">{item.description}</p>
              </article>
            );
          })}
        </div>

        <ul className="mt-4 grid border-y border-hairline sm:grid-cols-2 lg:grid-cols-5" aria-label="Also included">
          {minors.map((item, index) => {
            const Icon = icons[item.icon];
            return (
              <li
                key={item.id}
                className={`flex gap-4 py-6 pr-5 ${index > 0 ? 'border-t border-hairline sm:border-t-0' : ''} lg:border-l lg:border-hairline lg:pl-5 lg:first:border-l-0 lg:first:pl-0 ${index % 2 === 1 ? 'sm:border-l sm:pl-5' : ''} ${index >= 2 ? 'sm:border-t lg:border-t-0' : ''}`}
              >
                <Icon size={22} strokeWidth={1.6} aria-hidden="true" className="mt-0.5 shrink-0 text-gold" />
                <div>
                  <h3 className="font-display text-[1rem] font-bold leading-snug text-paper">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
