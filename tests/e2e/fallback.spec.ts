import { expect, test } from '@playwright/test';
import { collectErrors, waitForIntro } from './helpers';

test.use({ viewport: { width: 1280, height: 800 } });

async function expectTwoDimensionalSite(page: import('@playwright/test').Page) {
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.getByTestId('journey-fallback')).toBeVisible();
  await expect(page.getByTestId('showroom-fallback')).toBeVisible();
  // All four stages are readable as text.
  for (const heading of ['Start Your Engine', 'Master the Fundamentals', 'Navigate the City', 'Drive with Confidence']) {
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
  // Business actions still work.
  await page.getByRole('button', { name: 'Start Your Driving Journey' }).click();
  await expect(page.getByTestId('enquiry-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
}

test('WebGL unavailable: a complete, usable 2D site', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/i.test(type)) return null;
      return (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto('/');
  await waitForIntro(page);
  await expect(page.locator('html')).toHaveAttribute('data-three-d', 'off');
  await expect(page.locator('html')).toHaveAttribute('data-three-d-reason', 'no-webgl');
  await expectTwoDimensionalSite(page);
  expect(errors).toEqual([]);
});

test('3D switched off by URL (?3d=off) shows the fallbacks, and the stage indicator still follows the scroll', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await expectTwoDimensionalSite(page);
  const indicator = page.getByRole('navigation', { name: 'Training stages' });
  await page.locator('[data-stage-block]').nth(2).scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await expect(indicator.locator('[aria-current=step]')).toHaveAccessibleName(/Days 15–21/);
  await page.locator('[data-stage-block]').nth(0).scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await expect(indicator.locator('[aria-current=step]')).toHaveAccessibleName(/Days 01–07/);
});

test('reduced motion: no intro sequence, no 3D journey animation, everything readable', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = collectErrors(page);
  await page.goto('/?3d=force');
  await expect.poll(() => page.evaluate(() => !document.getElementById('intro')), { timeout: 8000 }).toBe(true);
  await expect(page.getByTestId('journey-fallback')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Hero headline is not hidden behind an animation.
  const opacity = await page.locator('.hero-line').first().evaluate((element) => getComputedStyle(element).transform);
  expect(opacity === 'none' || opacity === 'matrix(1, 0, 0, 1, 0, 0)').toBe(true);
  expect(errors).toEqual([]);
  await context.close();
});

test('software-only graphics fall back to 2D automatically', async ({ page }) => {
  // Headless Chrome renders WebGL in software (SwiftShader), like very low-end devices.
  await page.goto('/');
  await waitForIntro(page);
  await expect(page.locator('html')).toHaveAttribute('data-three-d', 'off');
  await expect(page.locator('html')).toHaveAttribute('data-three-d-reason', 'software-renderer');
  await expect(page.getByTestId('journey-fallback')).toBeVisible();
});

test('the intro is skipped on the second visit in a session', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/intro-skip/);
  await expect.poll(() => page.evaluate(() => !document.getElementById('intro')), { timeout: 3000 }).toBe(true);
});
