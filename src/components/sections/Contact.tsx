import { useRef } from 'react';
import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { business } from '../../config/business';
import { primaryWhatsappUrl, quickMessages } from '../../utils/whatsapp';
import { useEnquiry } from '../../context/EnquiryContext';
import { useInView } from '../../hooks/useInView';
import { useReveal } from '../../animations/reveal';
import { EnquiryForm } from '../forms/EnquiryForm';
import { Button } from '../ui/Button';

function MapEmbed() {
  const [ref, near] = useInView<HTMLDivElement>({ rootMargin: '400px 0px', once: true });
  const src = `https://maps.google.com/maps?q=${encodeURIComponent(business.maps.embedQuery)}&z=16&output=embed`;
  return (
    <div ref={ref} className="relative aspect-[4/3] w-full overflow-hidden border border-line bg-surface sm:aspect-[16/7]" data-fab-avoid>
      {near ? (
        <iframe
          title={`Map showing ${business.name}, ${business.address.locality}`}
          src={src}
          className="absolute inset-0 h-full w-full [filter:grayscale(0.35)_invert(0.9)_hue-rotate(180deg)_contrast(0.92)]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-muted">Map loads as you scroll</div>
      )}
      <a
        className="btn btn-gold btn-sm absolute bottom-4 left-4"
        href={business.maps.directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Navigation size={16} aria-hidden="true" />
        Get Directions
      </a>
    </div>
  );
}

export function Contact() {
  const ref = useRef<HTMLElement>(null);
  const { openEnquiry } = useEnquiry();
  useReveal(ref);

  return (
    <section id="contact" ref={ref} aria-labelledby="contact-title" className="relative bg-ink pb-16 pt-24 md:pt-32">
      <div className="shell">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="section-label" data-reveal>
              Contact
            </p>
            <h2 id="contact-title" className="mt-5 font-display text-[clamp(2.4rem,5.6vw,4.6rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-paper" data-reveal>
              Your Driving Journey Starts Here
            </h2>

            <address className="mt-10 grid gap-7 not-italic">
              <div className="flex gap-4">
                <MapPin size={20} aria-hidden="true" className="mt-1 shrink-0 text-gold" />
                <div>
                  <p className="font-display font-bold text-paper">{business.name}</p>
                  <p className="mt-1 leading-relaxed text-muted">
                    {business.address.lines.slice(0, 3).map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                    <span className="block">{business.address.region}.</span>
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <Phone size={20} aria-hidden="true" className="mt-1 shrink-0 text-gold" />
                <ul className="grid gap-1.5" aria-label="Contact numbers">
                  {business.phones.map((phone) => (
                    <li key={phone.supplied} className="tabular text-paper">
                      {phone.tel ? (
                        <a className="link-underline hover:text-champagne" href={`tel:${phone.tel}`}>
                          {phone.display}
                        </a>
                      ) : (
                        <span>{phone.display}</span>
                      )}
                      {phone.whatsapp ? <span className="ml-2 text-xs text-muted">Call / WhatsApp</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-4">
                <Clock size={20} aria-hidden="true" className="mt-1 shrink-0 text-gold" />
                <p className="text-paper">
                  {business.hours.days}
                  <span className="block text-muted">{business.hours.label}</span>
                </p>
              </div>
            </address>

            <div className="mt-10 grid gap-3 sm:grid-cols-2" data-fab-avoid>
              <Button href={`tel:${business.primaryCall.tel}`} icon={<Phone size={18} />}>
                Call Now
              </Button>
              <Button
                variant="outline"
                href={primaryWhatsappUrl(quickMessages.general)}
                external
                icon={<MessageCircle size={18} />}
              >
                WhatsApp Us
              </Button>
              <Button variant="outline" href={business.maps.directionsUrl} external icon={<Navigation size={18} />}>
                Get Directions
              </Button>
              <Button variant="quiet" onClick={() => openEnquiry()}>
                Start Your Journey
              </Button>
            </div>
          </div>

          <div className="lg:col-span-7" data-fab-avoid>
            <div className="border border-line bg-ink-2">
              <div className="h-[3px] bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_22px,transparent_22px_38px)]" aria-hidden="true" />
              <div className="p-6 sm:p-10">
                <h3 className="heading-card text-[1.5rem] text-paper">Send an enquiry</h3>
                <p className="mb-8 mt-2 text-muted">
                  Fill in your details, then send them to us on WhatsApp to ask about availability and fees.
                </p>
                <EnquiryForm variant="inline" />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-16">
          <MapEmbed />
        </div>
      </div>
    </section>
  );
}
