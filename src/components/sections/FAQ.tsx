import { useId, useRef, useState } from 'react';
import { MessageCircle, Navigation, Plus } from 'lucide-react';
import { faqs } from '../../data/faqs';
import { business } from '../../config/business';
import { primaryWhatsappUrl, quickMessages } from '../../utils/whatsapp';
import { useReveal } from '../../animations/reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { cn } from '../../utils/cn';

export function FAQ() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<string | null>(faqs[0]?.id ?? null);
  const uid = useId();
  useReveal(ref);

  return (
    <section id="faq" ref={ref} aria-labelledby="faq-title" className="relative bg-ink-2 py-24 md:py-32">
      <div className="shell grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <SectionHeading id="faq-title" label="FAQs" title="Questions learners ask us" />
            <p className="mt-6 text-muted" data-reveal>
              Can't find your answer? Ask us on WhatsApp. We're open {business.hours.days.replace('–', 'to')},{' '}
              {business.hours.label}.
            </p>
            <a
              className="btn btn-outline mt-6"
              href={primaryWhatsappUrl(quickMessages.general)}
              target="_blank"
              rel="noopener noreferrer"
              data-reveal
            >
              <MessageCircle size={18} aria-hidden="true" />
              Ask on WhatsApp
            </a>
          </div>
        </div>

        <div className="border-t border-line lg:col-span-8">
          {faqs.map((faq) => {
            const isOpen = open === faq.id;
            const buttonId = `${uid}-${faq.id}-button`;
            const panelId = `${uid}-${faq.id}-panel`;
            return (
              <div key={faq.id} className="border-b border-line">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : faq.id)}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left font-display text-[1.08rem] font-bold leading-snug text-paper transition-colors hover:text-champagne sm:text-[1.2rem]"
                  >
                    {faq.question}
                    <Plus
                      size={20}
                      aria-hidden="true"
                      className={cn('shrink-0 text-gold transition-transform duration-300', isOpen && 'rotate-45')}
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="collapse-grid"
                  data-open={isOpen}
                  inert={!isOpen}
                >
                  <div>
                    <div className="max-w-[40rem] pb-7 pr-10 text-[1rem] leading-relaxed text-muted">
                      <p>{faq.answer}</p>
                      {faq.action === 'whatsapp-fees' ? (
                        <a
                          className="mt-4 inline-flex items-center gap-2 font-display text-sm font-bold text-champagne link-underline"
                          href={primaryWhatsappUrl(quickMessages.fees)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle size={16} aria-hidden="true" />
                          Ask about fees on WhatsApp
                        </a>
                      ) : null}
                      {faq.action === 'directions' ? (
                        <a
                          className="mt-4 inline-flex items-center gap-2 font-display text-sm font-bold text-champagne link-underline"
                          href={business.maps.directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Navigation size={16} aria-hidden="true" />
                          Get directions
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
