import { prefersReducedMotion } from '../hooks/useMediaQuery';

/** Smoothly scrolls to a section (instantly with reduced motion) and moves focus there for keyboard users. */
export function scrollToSection(id: string, options: { focus?: boolean } = {}) {
  const target = document.getElementById(id);
  if (!target) return;
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
  if (id === 'home') {
    window.scrollTo({ top: 0, behavior });
  } else {
    target.scrollIntoView({ behavior, block: 'start' });
  }
  if (options.focus !== false) {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
}
