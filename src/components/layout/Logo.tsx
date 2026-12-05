import { assets } from '../../config/assets';
import { business } from '../../config/business';
import { cn } from '../../utils/cn';

interface LogoProps {
  className?: string;
  size?: 'nav' | 'footer';
}

/**
 * Temporary typographic logo. To use a real logo, add
 * public/assets/branding/logo.svg (or .png/.webp) and rebuild: it replaces the text automatically.
 */
export function Logo({ className, size = 'nav' }: LogoProps) {
  if (assets.logo) {
    return (
      <img
        src={assets.logo}
        alt={business.name}
        className={cn(size === 'nav' ? 'h-9 w-auto sm:h-10' : 'h-14 w-auto', className)}
        decoding="async"
      />
    );
  }

  return (
    <span className={cn('inline-grid leading-none', className)} aria-label={business.name} role="img">
      <span
        aria-hidden="true"
        className={cn(
          'font-display font-extrabold uppercase text-paper',
          size === 'nav' ? 'text-[1.05rem] tracking-[0.2em] sm:text-[1.15rem]' : 'text-2xl tracking-[0.2em]',
        )}
      >
        {business.wordmark.primary}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'mt-1.5 flex items-center gap-2 font-display font-semibold uppercase text-gold',
          size === 'nav' ? 'text-[0.52rem] tracking-[0.32em]' : 'text-[0.68rem] tracking-[0.32em]',
        )}
      >
        <span className="h-px w-3 bg-gold" />
        {business.wordmark.secondary}
      </span>
    </span>
  );
}
