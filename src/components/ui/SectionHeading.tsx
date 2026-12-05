import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface SectionHeadingProps {
  id: string;
  label: string;
  title: ReactNode;
  intro?: ReactNode;
  className?: string;
  /** Visually larger intro column next to the title on wide screens. */
  layout?: 'stacked' | 'split';
}

/** Section label (mirrors the navigation name), h2 and optional introduction. */
export function SectionHeading({ id, label, title, intro, className, layout = 'stacked' }: SectionHeadingProps) {
  return (
    <header
      className={cn(
        layout === 'split'
          ? 'grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10'
          : 'grid gap-5',
        className,
      )}
    >
      <div className={cn('grid gap-5', layout === 'split' && 'lg:col-span-7')}>
        <p className="section-label" data-reveal>
          {label}
        </p>
        <h2 id={id} className="heading-section" data-reveal>
          {title}
        </h2>
      </div>
      {intro ? (
        <div className={cn('lead', layout === 'split' && 'lg:col-span-5 lg:pb-2')} data-reveal>
          {intro}
        </div>
      ) : null}
    </header>
  );
}
