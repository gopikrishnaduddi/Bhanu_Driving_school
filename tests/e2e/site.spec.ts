import { expect, test } from '@playwright/test';
import { collectErrors, openedUrls, stubWindowOpen, waitForIntro } from './helpers';

/**
 * Core business functionality. Runs with 3D switched off (?3d=off) so it is fast
 * and deterministic; the 3D experience has its own spec.
 */
test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(async ({ page }) => {
  await stubWindowOpen(page);
});

test('loads with the hero, business details and no errors', async ({ page }) => {
  const errors = collectErrors(page);
  const failed: string[] = [];
  page.on('response', (response) => {
    if (response.url().startsWith('http://localhost:4173') && response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/From first gear\s*to fearless driving\./i);
  await expect(page).toHaveTitle('Sri Bhanu Motor Driving School | Car Driving Classes in Chittoor');
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1000);
  expect(failed).toEqual([]);
  expect(errors).toEqual([]);
});

test('every navigation link scrolls to its section', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const [label, id] of [
    ['About', 'about'],
    ['Courses', 'courses'],
    ['Training Journey', 'journey'],
    ['Our Cars', 'vehicles'],
    ['RTO Services', 'rto'],
    ['FAQs', 'faq'],
    ['Contact', 'contact'],
    ['Home', 'home'],
  ]) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect
      .poll(async () => page.evaluate((sectionId) => Math.round(document.getElementById(sectionId)!.getBoundingClientRect().top), id), {
        timeout: 8000,
      })
      .toBeLessThan(120);
    await expect
      .poll(async () => page.evaluate((sectionId) => document.getElementById(sectionId)!.getBoundingClientRect().top, id))
      .toBeGreaterThan(-5);
  }
});

test('navigation CTA opens the enquiry form, Escape closes it and focus returns', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  const cta = page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Start Your Journey' });
  await cta.click();
  const dialog = page.getByTestId('enquiry-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Start your driving journey' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(cta).toBeFocused();
});

test('hero buttons work', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await page.getByRole('button', { name: 'Start Your Driving Journey' }).click();
  await expect(page.getByTestId('enquiry-dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Close enquiry form' }).click();
  await expect(page.getByTestId('enquiry-dialog')).toBeHidden();
  await page.getByRole('link', { name: 'Explore Our Courses' }).click();
  await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById('courses')!.getBoundingClientRect().top))).toBeLessThan(120);
});

test('course buttons preselect the course and the right transmission question', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  const dialog = page.getByTestId('enquiry-dialog');

  await page.getByTestId('enquire-manual').click();
  await expect(dialog.locator('select[name=courseId]')).toHaveValue('manual');
  await expect(dialog.getByTestId('transmission-fixed')).toHaveText('Transmission: Manual');
  await expect(dialog.getByTestId('transmission-field')).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.getByTestId('enquire-automatic').click();
  await expect(dialog.locator('select[name=courseId]')).toHaveValue('automatic');
  await expect(dialog.getByTestId('transmission-fixed')).toHaveText('Transmission: Automatic');
  await page.keyboard.press('Escape');

  await page.getByTestId('enquire-four-wheeler').click();
  await expect(dialog.locator('select[name=courseId]')).toHaveValue('four-wheeler');
  await expect(dialog.getByTestId('transmission-field')).toBeVisible();
  await expect(dialog.getByRole('radio')).toHaveCount(3);
});

test('RTO enquiries preselect the service and skip lesson-only questions', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await page.getByTestId('enquire-licence-renewal').click();
  const dialog = page.getByTestId('enquiry-dialog');
  await expect(dialog.locator('select[name=courseId]')).toHaveValue('licence-renewal');
  await expect(dialog.getByTestId('transmission-field')).toHaveCount(0);
  await expect(dialog.getByTestId('transmission-fixed')).toHaveCount(0);
  await expect(dialog.locator('select[name=preferredTime]')).toHaveCount(0);
  await expect(dialog.locator('input[name=pickupLocation]')).toHaveCount(0);
});

test('validation rejects missing fields and invalid mobile numbers', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await page.getByRole('button', { name: 'Start Your Driving Journey' }).click();
  const dialog = page.getByTestId('enquiry-dialog');
  await dialog.getByRole('button', { name: 'Continue on WhatsApp' }).click();
  await expect(dialog.getByText('Enter your full name.')).toBeVisible();
  await expect(dialog.getByText('Enter your mobile number.')).toBeVisible();
  await expect(dialog.getByText('Choose the course or service you are interested in.')).toBeVisible();
  await expect(dialog.locator('input[name=fullName]')).toBeFocused();

  await dialog.locator('input[name=fullName]').fill('Lakshmi Devi');
  await dialog.locator('input[name=mobile]').fill('12345');
  await dialog.locator('select[name=courseId]').selectOption('manual');
  await dialog.getByRole('button', { name: 'Continue on WhatsApp' }).click();
  await expect(dialog.getByText(/Enter a 10-digit Indian mobile number/)).toBeVisible();
  await expect(dialog.locator('input[name=mobile]')).toHaveAttribute('aria-invalid', 'true');
  expect(await openedUrls(page)).toEqual([]);
});

test('submitting opens WhatsApp with a correctly encoded message to the primary number', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await page.getByTestId('enquire-four-wheeler').click();
  const dialog = page.getByTestId('enquiry-dialog');
  await dialog.locator('input[name=fullName]').fill('Lakshmi Devi');
  await dialog.locator('input[name=mobile]').fill('+91 98765-43210');
  await dialog.getByText('Automatic', { exact: true }).click();
  await dialog.locator('select[name=preferredTime]').selectOption('07:00');
  await dialog.locator('input[name=pickupLocation]').fill('Near #3-803 & temple');
  await dialog.locator('textarea[name=message]').fill('Weekend? 50% sure — నమస్కారం');
  await dialog.getByRole('button', { name: 'Continue on WhatsApp' }).click();

  await expect(dialog.getByText('Continue to WhatsApp to send your enquiry.')).toBeVisible();
  const [url] = await openedUrls(page);
  expect(url.startsWith('https://wa.me/918522810549?text=')).toBe(true);
  const text = new URL(url).searchParams.get('text');
  expect(text).toBe(
    [
      'Hello Sri Bhanu Motor Driving School,',
      '',
      'I would like to enquire about your services.',
      '',
      'Name: Lakshmi Devi',
      'Mobile Number: +91 98765 43210',
      'Course/Service: Four-Wheeler Driving Training',
      'Transmission: Automatic',
      'Preferred Time: 7:00 AM – 8:00 AM',
      'Pickup Location: Near #3-803 & temple',
      'Message: Weekend? 50% sure — నమస్కారం',
      '',
      'Please provide more information about availability and fees.',
      '',
      'Thank you.',
    ].join('\n'),
  );
  await expect(dialog.getByRole('link', { name: 'Open WhatsApp' })).toHaveAttribute('href', url);
});

test('the inline contact form works too', async ({ page }) => {
  await page.goto('/?3d=off#contact');
  await waitForIntro(page);
  const form = page.locator('#contact form');
  await form.locator('input[name=fullName]').fill('Ravi Kumar');
  await form.locator('input[name=mobile]').fill('9000656197');
  await form.locator('select[name=courseId]').selectOption('learners-licence');
  await form.getByRole('button', { name: 'Continue on WhatsApp' }).click();
  await expect(page.locator('#contact').getByText('Continue to WhatsApp to send your enquiry.')).toBeVisible();
  const [url] = await openedUrls(page);
  expect(new URL(url).searchParams.get('text')).toContain("Course/Service: Learner's Licence Assistance");
});

test('phone, WhatsApp and map links are correct', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  const contact = page.locator('#contact');
  await expect(contact.getByRole('link', { name: 'Call Now' })).toHaveAttribute('href', 'tel:+918522810549');
  await expect(contact.getByRole('link', { name: '+91 85228 10549' })).toHaveAttribute('href', 'tel:+918522810549');
  await expect(contact.getByRole('link', { name: '+91 90006 56197' })).toHaveAttribute('href', 'tel:+919000656197');
  await expect(contact.getByText('91777740549', { exact: true })).toBeVisible();
  await expect(contact.locator('a[href*="91777740549"]')).toHaveCount(0);
  await expect(contact.getByRole('link', { name: 'WhatsApp Us' })).toHaveAttribute('href', /^https:\/\/wa\.me\/918522810549\?text=/);
  const directions = contact.getByRole('link', { name: 'Get Directions' }).first();
  await expect(directions).toHaveAttribute('href', 'https://maps.app.goo.gl/5MXPWAR7dMWzruo8A');
  await expect(directions).toHaveAttribute('target', '_blank');
  // The map only loads when it comes near the screen.
  await expect(contact.locator('iframe')).toHaveCount(0);
  await page.locator('#contact').evaluate((element) => element.scrollIntoView({ block: 'end' }));
  await expect(contact.locator('iframe')).toHaveAttribute('src', /maps\.google\.com\/maps\?q=.*output=embed/);
  await expect(contact.locator('iframe')).toHaveAttribute('title', /Map showing Sri Bhanu Motor Driving School/);
});

test('floating actions offer both WhatsApp numbers and both phone numbers', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await page.locator('#facilities').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 300));
  const actions = page.getByTestId('floating-actions');
  await expect(actions).toHaveAttribute('data-visible', 'true');
  await actions.getByRole('button', { name: 'Chat on WhatsApp' }).click();
  await expect(actions.getByRole('menuitem')).toHaveCount(2);
  await expect(actions.getByRole('menuitem').nth(0)).toHaveAttribute('href', /wa\.me\/918522810549/);
  await expect(actions.getByRole('menuitem').nth(1)).toHaveAttribute('href', /wa\.me\/919000656197/);
  await page.keyboard.press('Escape');
  await actions.getByRole('button', { name: 'Call the driving school' }).click();
  await expect(actions.getByRole('menuitem').nth(0)).toHaveAttribute('href', 'tel:+918522810549');
  await expect(actions.getByRole('menuitem').nth(1)).toHaveAttribute('href', 'tel:+919000656197');
  await page.keyboard.press('Escape');
  await actions.getByRole('button', { name: 'Back to top' }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
});

test('floating actions step aside over the contact form', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  await page.locator('#contact form').scrollIntoViewIfNeeded();
  await expect(page.getByTestId('floating-actions')).toHaveAttribute('data-visible', 'false');
});

test('FAQ accordion works with mouse and keyboard', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  const question = page.getByRole('button', { name: 'What are the driving course fees?' });
  await question.scrollIntoViewIfNeeded();
  await expect(question).toHaveAttribute('aria-expanded', 'false');
  await question.click();
  await expect(question).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('link', { name: 'Ask about fees on WhatsApp' })).toBeVisible();
  await question.focus();
  await page.keyboard.press('Enter');
  await expect(question).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#faq h3 button')).toHaveCount(13);
});

test('placeholders are honest: no fake social links, media and sound wait for real files', async ({ page }) => {
  await page.goto('/?3d=off');
  await waitForIntro(page);
  for (const name of ['instagram', 'facebook', 'youtube']) {
    await expect(page.getByTestId(`social-${name}`).locator('a')).toHaveCount(0);
  }
  await expect(page.getByTestId('media-empty')).toBeVisible();
  await expect(page.getByRole('button', { name: /sound effects/i })).toHaveCount(0);
  await expect(page.locator('footer')).toContainText(`© ${new Date().getFullYear()} Sri Bhanu Motor Driving School. All rights reserved.`);
  await expect(page.locator('footer')).toContainText('not stored by this website');
});

test('generated robots.txt is served', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain('User-agent: *');
});
