import { test, expect } from '@playwright/test';

test.use({ baseURL: 'https://asocialatam.vercel.app', channel: 'chrome' });

// Visual regression: compares each page with its approved screenshot
for (const [name, path] of [['home', '/ru'], ['integration', '/ru/integracion-cultural']]) {
  for (const width of [390, 1440]) {
    test(`VISUAL ${name} ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.getByRole('status')).toHaveCount(0, { timeout: 15_000 });
      await expect(page).toHaveScreenshot(`${name}-${width}.png`, {
        animations: 'disabled',
        maxDiffPixelRatio: 0.03,
        timeout: 15_000,
      });
    });
  }
}
