import type { MouseEvent } from 'react';
import { Camera, MonitorPlay, ThumbsUp } from 'lucide-react';
import { business } from '../../config/business';
import { navItems } from '../../data/navigation';
import { scrollToSection } from '../../utils/scroll';
import { Logo } from './Logo';

/**
 * Social profiles have not been supplied, so these are non-interactive placeholders
 * with generic icons. Add URLs in src/config/business.ts and swap in official brand
 * icons when the accounts exist.
 */
const socials = [
  { key: 'instagram', label: 'Instagram', icon: Camera, url: business.social.instagram },
  { key: 'facebook', label: 'Facebook', icon: ThumbsUp, url: business.social.facebook },
  { key: 'youtube', label: 'YouTube', icon: MonitorPlay, url: business.social.youtube },
] as const;

export function Footer() {
  const year = new Date().getFullYear();
  const go = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    scrollToSection(id);
  };

  return (
    <footer className="relative border-t border-line bg-ink-2 pb-10 pt-16" aria-labelledby="footer-title">
      <h2 id="footer-title" className="sr-only">
        Site footer
      </h2>
      <div className="shell grid gap-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo size="footer" />
          <p className="mt-5 font-display text-lg font-semibold text-paper">{business.tagline}</p>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            {business.address.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
        </div>

        <div className="md:col-span-3">
          <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold">Contact</h3>
          <ul className="mt-4 grid gap-2 text-sm">
            {business.phones.map((phone) => (
              <li key={phone.supplied} className="tabular text-paper/85">
                {phone.tel ? (
                  <a className="link-underline hover:text-champagne" href={`tel:${phone.tel}`}>
                    {phone.display}
                  </a>
                ) : (
                  phone.display
                )}
              </li>
            ))}
          </ul>
          <h3 className="mt-8 font-display text-xs font-bold uppercase tracking-[0.2em] text-gold">Opening hours</h3>
          <p className="mt-4 text-sm text-paper/85">
            {business.hours.days}
            <span className="block text-muted">{business.hours.label}</span>
          </p>
        </div>

        <nav className="md:col-span-3" aria-label="Footer">
          <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold">Explore</h3>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm md:grid-cols-1">
            {navItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={(event) => go(event, item.id)}
                  className="inline-flex min-h-8 items-center text-paper/85 link-underline hover:text-champagne"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-2">
          <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-gold">Follow</h3>
          <ul className="mt-4 grid gap-3" aria-label="Social media (links coming soon)">
            {socials.map(({ key, label, icon: Icon, url }) =>
              url ? (
                <li key={key}>
                  <a
                    className="inline-flex items-center gap-3 text-sm text-paper/85 hover:text-champagne"
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </a>
                </li>
              ) : (
                <li key={key} className="inline-flex items-center gap-3 text-sm text-muted" data-testid={`social-${key}`}>
                  <Icon size={18} aria-hidden="true" />
                  <span>
                    {label}
                    <span className="sr-only"> (link coming soon)</span>
                  </span>
                </li>
              ),
            )}
          </ul>
          <p className="mt-3 text-xs text-muted" aria-hidden="true">
            Links coming soon
          </p>
        </div>
      </div>

      <div className="shell mt-14">
        <div className="lane-divider" aria-hidden="true" />
        <div className="mt-6 flex flex-col gap-3 text-xs leading-relaxed text-muted md:flex-row md:items-start md:justify-between md:gap-10">
          <p>
            © {year} {business.name}. All rights reserved.
          </p>
          <p className="max-w-[36rem] md:text-right">
            Privacy: enquiries are sent directly through WhatsApp and are not stored by this website. 3D cars and
            illustrations on this site are artistic representations, not photographs of the school's fleet.
          </p>
        </div>
      </div>
    </footer>
  );
}
