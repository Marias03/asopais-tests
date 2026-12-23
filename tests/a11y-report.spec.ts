import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ baseURL: 'https://asocialatam.vercel.app', channel: 'chrome' });

// Prints accessibility problems with the affected elements
for (const path of ['/ru', '/ru/about', '/ru/integracion-cultural']) {
  test(`REPORT ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('status')).toHaveCount(0, { timeout: 15_000 });
    const lcp = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let last = 0;
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) last = entry.startTime;
          }).observe({ type: 'largest-contentful-paint', buffered: true });
          setTimeout(() => resolve(last), 2000);
        }),
    );
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    console.log(`\n=== ${path} | LCP ${Math.round(lcp)} ms ===`);
    for (const rule of violations) {
      console.log(`${rule.id} (${rule.impact}): ${rule.nodes.length} | ${rule.help}`);
      for (const node of rule.nodes.slice(0, 4)) {
        console.log(`   - ${node.html.slice(0, 110)}`);
        const ratio = node.any[0]?.data?.contrastRatio;
        if (ratio) console.log(`     contrast: ${ratio}`);
      }
    }
  });
}
