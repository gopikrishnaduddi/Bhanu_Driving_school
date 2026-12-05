import { useCallback, useRef, type MouseEvent } from 'react';
import { MessageCircle, Phone, X } from 'lucide-react';
import { navItems } from '../../data/navigation';
import { business } from '../../config/business';
import { useDialog } from '../../hooks/useDialog';
import { useEnquiry } from '../../context/EnquiryContext';
import { primaryWhatsappUrl, quickMessages } from '../../utils/whatsapp';
import { scrollToSection } from '../../utils/scroll';
import { cn } from '../../utils/cn';
import { Logo } from './Logo';
import { SoundToggle } from '../ui/SoundToggle';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  active: string | null;
}

/** Full-screen menu for phones and tablets, built on a native modal dialog. */
export function MobileMenu({ open, onClose, active }: MobileMenuProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { openEnquiry } = useEnquiry();
  const close = useCallback(() => onClose(), [onClose]);
  useDialog(ref, open, close);

  const go = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    onClose();
    // Wait for the dialog to close so the page is scrollable again.
    window.setTimeout(() => scrollToSection(id), 280);
  };

  return (
    <dialog
      ref={ref}
      id="mobile-menu"
      aria-label="Menu"
      className="m-0 h-[100dvh] max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-ink/90"
    >
      <div className="dialog-panel flex h-full flex-col overflow-y-auto bg-ink">
        <div className="shell flex h-[4.25rem] shrink-0 items-center justify-between">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[2px] border border-line-strong text-paper"
            aria-label="Close menu"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Menu" className="shell flex-1 pt-6">
          <ul className="grid border-t border-hairline">
            {navItems.map((item) => (
              <li key={item.id} className="border-b border-hairline">
                <a
                  href={`#${item.id}`}
                  onClick={(event) => go(event, item.id)}
                  aria-current={active === item.id ? 'location' : undefined}
                  className={cn(
                    'flex min-h-14 items-center justify-between py-3 font-display text-[1.6rem] font-bold tracking-[-0.02em] transition-colors sm:text-3xl',
                    active === item.id ? 'text-champagne' : 'text-paper hover:text-champagne',
                  )}
                >
                  {item.label}
                  {active === item.id ? (
                    <span aria-hidden="true" className="h-[2px] w-8 bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_6px,transparent_6px_10px)]" />
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="shell grid gap-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8">
          <button
            type="button"
            className="btn btn-gold w-full"
            onClick={() => {
              onClose();
              window.setTimeout(() => openEnquiry(), 280);
            }}
          >
            Start Your Journey
          </button>
          <div className="grid grid-cols-2 gap-3">
            <a
              className="btn btn-outline"
              href={primaryWhatsappUrl(quickMessages.general)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={18} aria-hidden="true" />
              WhatsApp
            </a>
            <a className="btn btn-outline" href={`tel:${business.primaryCall.tel}`}>
              <Phone size={18} aria-hidden="true" />
              Call
            </a>
          </div>
          <div className="flex items-center justify-between pt-2 text-sm text-muted">
            <span>
              {business.hours.days}, {business.hours.label}
            </span>
            <SoundToggle withLabel />
          </div>
        </div>
      </div>
    </dialog>
  );
}
