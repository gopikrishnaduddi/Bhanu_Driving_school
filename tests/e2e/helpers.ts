import type { Page } from '@playwright/test';

/** Console messages that come from the headless software GPU, not from the site. */
const IGNORED = [/GPU stall due to ReadPixels/, /THREE\.Clock/, /PCFSoftShadowMap/, /WebGL-0x/, /Automatic fallback to software WebGL/, /maps\.google|gstatic|google\.com/i, /ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|net::ERR/];

export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (IGNORED.some((pattern) => pattern.test(text))) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

/** Records window.open calls instead of opening WhatsApp. */
export async function stubWindowOpen(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __opened: string[] }).__opened = [];
    window.open = ((url?: string | URL) => {
      (window as unknown as { __opened: string[] }).__opened.push(String(url));
      return { opener: null } as Window;
    }) as typeof window.open;
  });
}

export async function openedUrls(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
}

/** Waits until the opening screen has gone. */
export async function waitForIntro(page: Page) {
  await page.waitForFunction(() => !document.getElementById('intro'), undefined, { timeout: 15_000 });
}

/** Scrolls the 3D journey track to a progress value between 0 and 1. */
export async function scrollJourney(page: Page, progress: number) {
  await page.evaluate((value) => {
    const track = document.querySelector<HTMLElement>('[data-testid=journey-track]');
    if (!track) throw new Error('journey track missing');
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (track.offsetHeight - window.innerHeight) * value, behavior: 'instant' });
  }, progress);
}
