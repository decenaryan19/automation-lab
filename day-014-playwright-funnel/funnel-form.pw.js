// Playwright test: submit a funnel form and check the thank-you page.
// Run (needs Playwright installed in your own project):
//   FUNNEL_URL=https://example.com/my-funnel npx playwright test funnel-form.pw.js
const { test, expect } = require('@playwright/test');

const FUNNEL_URL = process.env.FUNNEL_URL || 'https://example.com/funnel';
const THANK_YOU_PATH = process.env.THANK_YOU_PATH || '/thank-you';

const lead = {
  name: 'QA Test Lead',
  email: `qa+${Date.now()}@example.com`,
  phone: '0917 123 4567',
};

test.describe('funnel form', () => {
  test('valid submit lands on the thank-you page', async ({ page }) => {
    await page.goto(FUNNEL_URL);
    await page.getByLabel(/name/i).fill(lead.name);
    await page.getByLabel(/email/i).fill(lead.email);
    await page.getByLabel(/phone/i).fill(lead.phone);
    await page.getByRole('button', { name: /submit|book|get started/i }).click();

    await expect(page).toHaveURL(new RegExp(`${THANK_YOU_PATH}`));
    await expect(page.getByText(/thank you/i)).toBeVisible();
  });

  test('empty submit stays on the form and shows an error', async ({ page }) => {
    await page.goto(FUNNEL_URL);
    await page.getByRole('button', { name: /submit|book|get started/i }).click();

    await expect(page).not.toHaveURL(new RegExp(`${THANK_YOU_PATH}`));
    await expect(page.getByText(/required|invalid|please/i).first()).toBeVisible();
  });

  test('bad email is rejected', async ({ page }) => {
    await page.goto(FUNNEL_URL);
    await page.getByLabel(/name/i).fill(lead.name);
    await page.getByLabel(/email/i).fill('not-an-email');
    await page.getByRole('button', { name: /submit|book|get started/i }).click();

    await expect(page).not.toHaveURL(new RegExp(`${THANK_YOU_PATH}`));
  });
});
