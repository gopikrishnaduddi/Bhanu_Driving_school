import { useRef } from 'react';
import { CalendarDays, Clock, Languages, SteeringWheel, UserRound, Users } from 'lucide-react';
import { business } from '../../config/business';
import { assets } from '../../config/assets';
import { useReveal } from '../../animations/reveal';
import { SectionHeading } from '../ui/SectionHeading';

const highlights = [
  { icon: CalendarDays, text: `Established in ${business.established}` },
  { icon: Users, text: `${business.stats.studentsTrained.toLocaleString('en-IN')}+ students trained` },
  { icon: UserRound, text: 'Personalized instruction' },
  { icon: Clock, text: 'Flexible learning schedules' },
  { icon: SteeringWheel, text: 'Dual-control training vehicles' },
  { icon: Languages, text: 'Telugu, English and Tamil instruction' },
];

export function About() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  return (
    <section id="about" ref={ref} aria-labelledby="about-title" className="relative bg-ink py-24 md:py-32">
      <div className="shell grid gap-14 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <SectionHeading id="about-title" label="About" title="Building Confident Drivers Since 2010" />
          <div className="mt-10 grid max-w-[38rem] gap-5 text-[1.05rem] leading-relaxed text-paper/80">
            <p data-reveal>
              Sri Bhanu Motor Driving School has been helping learners in Chittoor develop practical driving skills and
              road confidence since 2010.
            </p>
            <p data-reveal>
              With personalized driving instruction, dual-control training vehicles and flexible learning schedules, the
              school focuses on helping students become responsible and confident drivers.
            </p>
            <p data-reveal>
              From complete beginners to individuals looking to refresh their driving skills, we provide training tailored
              to different learning needs.
            </p>
          </div>

          <ul className="mt-12 grid gap-x-8 border-t border-hairline sm:grid-cols-2" aria-label="Highlights">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-4 border-b border-hairline py-4 text-[0.98rem] text-paper">
                <Icon size={20} strokeWidth={1.6} aria-hidden="true" className="shrink-0 text-gold" />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <aside className="lg:col-span-4 lg:col-start-9 lg:pt-28" aria-labelledby="owner-name">
          <figure className="border border-line bg-ink-2" data-reveal>
            <div className="relative aspect-[4/4.4] overflow-hidden border-b border-line bg-surface">
              {assets.ownerPortrait ? (
                <img
                  src={assets.ownerPortrait}
                  alt={`${business.owner.name}, owner of ${business.name}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-muted">
                  <SteeringWheel size={56} strokeWidth={1} aria-hidden="true" className="text-gold/70" />
                  <span className="text-xs uppercase tracking-[0.2em]">Owner photograph to follow</span>
                </div>
              )}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[3px] bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_18px,transparent_18px_30px)]"
              />
            </div>
            <figcaption className="p-6 sm:p-7">
              <p id="owner-name" className="heading-card text-paper">
                {business.owner.name}
              </p>
              <p className="mt-1 text-sm text-gold">{business.owner.role}</p>
              <p className="mt-4 text-[0.95rem] leading-relaxed text-muted">
                {business.owner.name} is the owner of {business.name}, which has been teaching learners in Chittoor to
                drive since {business.established}. Lessons are available in Telugu, English and Tamil.
              </p>
            </figcaption>
          </figure>
        </aside>
      </div>
    </section>
  );
}
