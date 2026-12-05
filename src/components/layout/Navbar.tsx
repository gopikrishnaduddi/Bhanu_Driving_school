import { useEffect, useState, type MouseEvent } from 'react';
import { Menu } from 'lucide-react';
import { navItems } from '../../data/navigation';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import { useEnquiry } from '../../context/EnquiryContext';
import { scrollToSection } from '../../utils/scroll';
import { cn } from '../../utils/cn';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { SoundToggle } from '../ui/SoundToggle';

const sectionIds = navItems.map((item) => item.id);

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useScrollSpy(sectionIds);
  const { openEnquiry } = useEnquiry();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 24);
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

  const onNavClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    scrollToSection(id);
  };

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500',
        scrolled
          ? 'border-b border-hairline bg-ink/85 backdrop-blur-md'
          : 'border-b border-transparent bg-gradient-to-b from-ink/70 to-transparent',
      )}
    >
      <nav aria-label="Main" className="shell flex h-[4.25rem] items-center justify-between gap-6">
        <a
          href="#home"
          onClick={(event) => onNavClick(event, 'home')}
          className="shrink-0 py-2"
          aria-label="Sri Bhanu Motor Driving School, back to top"
        >
          <Logo />
        </a>

        <ul className="hidden items-center gap-1 xl:flex">
          {navItems.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(event) => onNavClick(event, item.id)}
                aria-current={active === item.id ? 'location' : undefined}
                className={cn(
                  'relative inline-flex min-h-11 items-center px-3 font-display text-[0.82rem] font-semibold tracking-[0.02em] transition-colors',
                  active === item.id ? 'text-champagne' : 'text-paper/80 hover:text-paper',
                )}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-x-3 bottom-2 h-[2px] origin-left bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_6px,transparent_6px_10px)] transition-transform duration-500',
                    active === item.id ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 sm:gap-3">
          <SoundToggle className="hidden sm:inline-flex" />
          <button type="button" className="btn btn-gold btn-sm hidden sm:inline-flex" onClick={() => openEnquiry()}>
            Start Your Journey
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-[2px] border border-line-strong px-3 text-paper xl:hidden"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={20} aria-hidden="true" />
            <span className="hidden font-display text-sm font-semibold md:inline">Menu</span>
          </button>
        </div>
      </nav>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} active={active} />
    </header>
  );
}
