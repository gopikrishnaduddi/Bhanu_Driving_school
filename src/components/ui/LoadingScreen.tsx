import { useEffect } from 'react';
import { loader, markIntroFinished } from '../../utils/loader';
import { prefersReducedMotion } from '../../hooks/useMediaQuery';

/** Longest the intro waits for the hero scene before revealing the page anyway. */
const MAX_WAIT_MS = 4500;
/** Lets the title reveal (started at first paint) finish when everything loads very fast. */
const MIN_VISIBLE_MS = 1150;

/**
 * Drives the opening screen that index.html paints before the app loads:
 * shows real loading progress, then fades into the hero. Skipped on repeat
 * visits in the same session.
 */
export function LoadingScreen() {
  useEffect(() => {
    const intro = document.getElementById('intro');
    const remember = () => {
      try {
        sessionStorage.setItem('sb-intro-seen', '1');
      } catch {
        /* private mode */
      }
    };

    if (!intro || getComputedStyle(intro).display === 'none') {
      intro?.remove();
      remember();
      markIntroFinished();
      return;
    }

    const bar = intro.querySelector<HTMLElement>('.intro-bar');
    const value = intro.querySelector<HTMLElement>('.intro-pct-value');
    let leaving = false;
    const timers: number[] = [];
    timers.push(window.setTimeout(() => loader.finish(), MAX_WAIT_MS));

    const unsubscribe = loader.subscribe(({ progress, done }) => {
      if (bar) bar.style.width = `${progress}%`;
      if (value) value.textContent = String(progress);
      if (!done || leaving) return;
      leaving = true;
      const wait = prefersReducedMotion() ? 0 : Math.max(0, MIN_VISIBLE_MS - performance.now());
      timers.push(
        window.setTimeout(() => {
          intro.classList.add('is-leaving');
          intro.setAttribute('aria-hidden', 'true');
          remember();
          markIntroFinished();
          timers.push(window.setTimeout(() => intro.remove(), 800));
        }, wait),
      );
    });

    return () => {
      unsubscribe();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  return null;
}
