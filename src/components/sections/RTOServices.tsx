import { useRef } from 'react';
import { Info } from 'lucide-react';
import { rtoDisclaimer, rtoServices } from '../../data/services';
import { useEnquiry } from '../../context/EnquiryContext';
import { useReveal } from '../../animations/reveal';
import { SectionHeading } from '../ui/SectionHeading';

export function RTOServices() {
  const ref = useRef<HTMLElement>(null);
  const { openEnquiry } = useEnquiry();
  useReveal(ref);

  return (
    <section id="rto" ref={ref} aria-labelledby="rto-title" className="relative bg-ink py-24 md:py-32">
      <div className="shell grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <SectionHeading
              id="rto-title"
              label="RTO Services"
              title="Beyond Driving Lessons"
              intro="Help with the paperwork that comes with driving: learner's licence, driving licence, renewal and other RTO requirements."
            />
            <div className="mt-8 flex gap-3 border-l-2 border-gold/70 bg-ink-2 p-5 text-sm leading-relaxed text-muted" data-reveal>
              <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-gold" />
              <p>{rtoDisclaimer}</p>
            </div>
          </div>
        </div>

        <ul className="border-t border-line lg:col-span-7 lg:col-start-6">
          {rtoServices.map((service) => (
            <li key={service.id} className="grid gap-5 border-b border-line py-8 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-10">
              <div>
                <h3 className="heading-card text-paper">{service.name}</h3>
                <p className="mt-2 max-w-[30rem] text-[0.98rem] leading-relaxed text-muted">{service.description}</p>
              </div>
              <button
                type="button"
                className="btn btn-quiet btn-sm justify-self-start"
                onClick={() => openEnquiry({ courseId: service.id })}
                aria-label={`Enquire about ${service.name}`}
                data-testid={`enquire-${service.id}`}
              >
                Enquire
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
