import { useEffect, useRef, useState } from 'react';
import { ArrowUp, MessageCircle, Phone } from 'lucide-react';
import { business } from '../../config/business';
import { quickMessages, whatsappUrl } from '../../utils/whatsapp';
import { prefersReducedMotion } from '../../hooks/useMediaQuery';
import { cn } from '../../utils/cn';

type Menu = 'whatsapp' | 'call' | null;

/**
 * Floating WhatsApp, call and back-to-top buttons.
 * They step aside whenever an element marked [data-fab-avoid] (hero CTAs, forms,
 * video players, showroom controls) reaches the bottom of the screen.
 */
export function FloatingActions() {
  const [pastHero, setPastHero] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [menu, setMenu] = useState<Menu>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setPastHero(window.scrollY > window.innerHeight * 0.75);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const intersecting = new Set<Element>();
    // Only the bottom 30% of the viewport matters, and only elements that reach the
    // right-hand corner where the buttons sit.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const reachesCorner = entry.boundingClientRect.right > window.innerWidth - 190;
          if (entry.isIntersecting && reachesCorner) intersecting.add(entry.target);
          else intersecting.delete(entry.target);
        }
        setBlocked(intersecting.size > 0);
      },
      { rootMargin: '-70% 0px 0px 0px' },
    );
    const observed = new Set<Element>();
    const scan = () => {
      document.querySelectorAll('[data-fab-avoid]').forEach((element) => {
        if (!observed.has(element)) {
          observed.add(element);
          observer.observe(element);
        }
      });
    };
    scan();
    // Some sections mount later (lazy 3D, media); pick them up as they appear.
    const mutations = new MutationObserver(scan);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const visible = pastHero && !blocked;

  useEffect(() => {
    if (!visible) setMenu(null);
  }, [visible]);

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  };

  const fab =
    'inline-flex h-12 w-12 items-center justify-center rounded-full border shadow-[0_10px_30px_-8px_rgb(0_0_0/0.8)] transition-colors focus-visible:outline-2';

  return (
    <div
      ref={rootRef}
      data-testid="floating-actions"
      data-visible={visible}
      inert={!visible}
      className={cn(
        // Phones: one compact row in the corner. Larger screens: a vertical stack in the margin.
        'fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 z-40 flex flex-row-reverse items-center gap-2 transition-all duration-500 sm:bottom-[max(1rem,env(safe-area-inset-bottom))] sm:right-6 sm:flex-col sm:items-end sm:gap-2.5',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
      )}
    >
      {menu ? (
        <div
          id="fab-menu"
          role="menu"
          aria-label={menu === 'whatsapp' ? 'Choose a WhatsApp number' : 'Choose a number to call'}
          className="absolute bottom-full right-0 mb-2 grid min-w-[15.5rem] gap-1 border border-line bg-ink-2/95 p-2 backdrop-blur"
        >
          {(menu === 'whatsapp'
            ? [
                { label: 'WhatsApp', note: business.whatsapp.primary.display, href: whatsappUrl(business.whatsapp.primary.id, quickMessages.general) },
                { label: 'WhatsApp (alternative)', note: business.whatsapp.alternative.display, href: whatsappUrl(business.whatsapp.alternative.id, quickMessages.general) },
              ]
            : [
                { label: 'Call', note: business.primaryCall.display, href: `tel:${business.primaryCall.tel}` },
                { label: 'Call (alternative)', note: business.alternativeCall.display, href: `tel:${business.alternativeCall.tel}` },
              ]
          ).map((item) => (
            <a
              key={item.href}
              role="menuitem"
              href={item.href}
              {...(menu === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="grid min-h-11 gap-0.5 px-3 py-2 text-left hover:bg-surface"
              onClick={() => setMenu(null)}
            >
              <span className="font-display text-sm font-semibold text-paper">{item.label}</span>
              <span className="text-xs text-muted tabular">{item.note}</span>
            </a>
          ))}
        </div>
      ) : null}

      <button
        type="button"
        className={cn(fab, 'border-gold bg-gold text-ink hover:bg-champagne')}
        aria-label="Chat on WhatsApp"
        aria-haspopup="menu"
        aria-expanded={menu === 'whatsapp'}
        aria-controls={menu === 'whatsapp' ? 'fab-menu' : undefined}
        onClick={() => setMenu(menu === 'whatsapp' ? null : 'whatsapp')}
      >
        <MessageCircle size={22} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={cn(fab, 'border-line-strong bg-ink-2 text-paper hover:border-gold')}
        aria-label="Call the driving school"
        aria-haspopup="menu"
        aria-expanded={menu === 'call'}
        aria-controls={menu === 'call' ? 'fab-menu' : undefined}
        onClick={() => setMenu(menu === 'call' ? null : 'call')}
      >
        <Phone size={20} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={cn(fab, 'h-10 w-10 border-hairline bg-ink-2 text-muted hover:text-paper')}
        aria-label="Back to top"
        onClick={toTop}
      >
        <ArrowUp size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
