import type { RefObject } from 'react';
import { gsap, ScrollTrigger, useGSAP } from './gsap';
import { prefersReducedMotion } from '../hooks/useMediaQuery';

/**
 * Quiet entrance for section headings and a few key blocks marked with
 * `data-reveal`. Content is visible by default: elements are only hidden by
 * GSAP right before they animate, so nothing stays invisible if scripts fail.
 */
export function useReveal(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      if (prefersReducedMotion() || !scope.current) return;
      const targets = gsap.utils.toArray<HTMLElement>('[data-reveal]', scope.current);
      const below = targets.filter((element) => element.getBoundingClientRect().top > window.innerHeight * 0.9);
      if (!below.length) return;
      gsap.set(below, { autoAlpha: 0, y: 22 });
      ScrollTrigger.batch(below, {
        start: 'top 88%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
      });
    },
    { scope },
  );
}
