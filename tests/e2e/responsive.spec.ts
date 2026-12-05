import { expect, test } from '@playwright/test';
import { collectErrors, waitForIntro } from './helpers';

const widths = [360, 390, 768, 1024, 1440];

for (const width of widths) {
  test(`no horizontal overflow and key content visible at ${width}px`, async ({ browser }) => {
    const mobile = width < 768;
    const context = await browser.newContext({ viewport: { width, height: mobile ? 800 : 900 }, isMobile: mobile, hasTouch: mobile });
    const page = await context.newPage();
    const errors = collectErrors(page);
    await page.goto('/?3d=off');
    await waitForIntro(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start Your Driving Journey' })).toBeVisible();
    // Walk the whole page so lazy sections and reveal animations have run.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 700) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(60);
    }
    const overflow = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      offenders: [...document.querySelectorAll('body *')]
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          return rect.right > document.documentElement.clientWidth + 1 && rect.width > 0 && getComputedStyle(element).position !== 'fixed';
        })
        .slice(0, 5)
        .map((element) => `${element.tagName.toLowerCase()}.${String(element.className).slice(0, 60)}`),
    }));
    expect(overflow.scroll, `overflowing: ${overflow.offenders.join(', ')}`).toBeLessThanOrEqual(overflow.client);
    expect(errors).toEqual([]);
    await context.close();
  });
}

test('mobile menu opens, navigates and closes with Escape', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('/?3d=off');
  await waitForIntro(page);
  const open = page.getByRole('button', { name: 'Open menu' });
  await open.click();
  const menu = page.locator('#mobile-menu');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', /wa\.me\/918522810549/);
  await expect(menu.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+918522810549');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();

  await open.click();
  await menu.getByRole('link', { name: 'FAQs' }).click();
  await expect(menu).toBeHidden();
  await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById('faq')!.getBoundingClientRect().top)), { timeout: 8000 }).toBeLessThan(120);

  await open.click();
  await menu.getByRole('button', { name: 'Start Your Journey' }).click();
  await expect(page.getByTestId('enquiry-dialog')).toBeVisible();
  await context.close();
});
