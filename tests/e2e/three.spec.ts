import { expect, test, type Locator, type Page } from '@playwright/test';
import { collectErrors, scrollJourney, waitForIntro } from './helpers';

/**
 * The 3D experience, forced on with ?3d=force because test browsers render WebGL
 * in software. Generous timeouts: software rendering is slow.
 */
test.use({ viewport: { width: 1280, height: 800 } });
test.describe.configure({ timeout: 180_000 });

async function currentStage(page: Page) {
  return page.getByRole('navigation', { name: 'Training stages' }).locator('[aria-current=step]').getAttribute('aria-label');
}

async function canvasPixels(locator: Locator) {
  return locator.screenshot({ animations: 'disabled' });
}

function differentPixels(a: Buffer, b: Buffer) {
  if (a.length !== b.length) return true;
  let different = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) different += 1;
  return different > a.length * 0.01;
}

test('hero renders the 3D car', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?3d=force');
  await waitForIntro(page);
  await expect(page.locator('html')).toHaveAttribute('data-three-d', 'on');
  await expect(page.locator('#home canvas')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('scroll drives the journey forwards and backwards, in sync with the stage indicator', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/?3d=force');
  await waitForIntro(page);
  const expectations: Array<[number, RegExp]> = [
    [0.15, /Days 01–07/],
    [0.4, /Days 08–14/],
    [0.62, /Days 15–21/],
    [0.88, /Days 22–30/],
    [0.4, /Days 08–14/],
    [0.15, /Days 01–07/],
  ];
  for (const [progress, stage] of expectations) {
    await scrollJourney(page, progress);
    await expect.poll(() => currentStage(page)).toMatch(stage);
  }
  await expect(page.getByTestId('journey-track').locator('canvas')).toHaveCount(1);
  // Day counter
  await scrollJourney(page, 1);
  await expect(page.getByRole('navigation', { name: 'Training stages' })).toContainText('Day 30/30');
  expect(errors).toEqual([]);
});

test('stage buttons jump to their stage', async ({ page }) => {
  await page.goto('/?3d=force');
  await waitForIntro(page);
  await scrollJourney(page, 0.02);
  await page.getByRole('button', { name: /Days 15–21/ }).click();
  await expect.poll(() => currentStage(page), { timeout: 10_000 }).toMatch(/Days 15–21/);
});

test('the car picture changes as the journey moves (scene responds to scroll)', async ({ page }) => {
  await page.goto('/?3d=force');
  await waitForIntro(page);
  const canvas = page.getByTestId('journey-track').locator('canvas');
  await scrollJourney(page, 0.18);
  await page.waitForTimeout(5000);
  const first = await canvasPixels(canvas);
  await scrollJourney(page, 0.42);
  await page.waitForTimeout(5000);
  const second = await canvasPixels(canvas);
  expect(differentPixels(first, second)).toBe(true);
});

test.describe('showroom', () => {
  test.use({ reducedMotion: 'reduce' }); // no auto-rotation, so only our drag moves the camera

  test('switch cars, drag to rotate, zoom and reset', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/?3d=force');
    await waitForIntro(page);
    const showroom = page.getByTestId('showroom');
    await showroom.scrollIntoViewIfNeeded();
    const canvas = showroom.locator('canvas');
    await expect(canvas).toHaveCount(1, { timeout: 30_000 });
    await page.waitForTimeout(6000);

    await page.locator('label', { hasText: 'WagonR' }).click();
    await expect(page.locator('#vehicles h3')).toHaveText('Maruti Suzuki WagonR');
    await page.waitForTimeout(3000);
    await page.locator('label', { hasText: 'Alto' }).click();
    await expect(page.locator('#vehicles h3')).toHaveText('Maruti Suzuki Alto');
    await page.waitForTimeout(3000);

    const before = await canvasPixels(canvas);
    const box = await canvas.boundingBox();
    if (!box) throw new Error('no canvas');
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.5, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(2500);
    const rotated = await canvasPixels(canvas);
    expect(differentPixels(before, rotated)).toBe(true);

    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.waitForTimeout(2000);
    const zoomed = await canvasPixels(canvas);
    expect(differentPixels(rotated, zoomed)).toBe(true);

    await page.getByRole('button', { name: 'Reset view' }).click();
    await page.waitForTimeout(2500);
    const reset = await canvasPixels(canvas);
    expect(differentPixels(zoomed, reset)).toBe(true);
    expect(errors).toEqual([]);
  });
});
