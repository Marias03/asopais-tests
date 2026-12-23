import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.use({ baseURL: "https://asocialatam.vercel.app", channel: "chrome" });

const pages = ["/ru", "/ru/about", "/ru/integracion-cultural"];
const widths = [390, 768, 1440];

// Opens a page and waits until the splash screen disappears
async function openPage(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("status")).toHaveCount(0, { timeout: 15_000 });
}

// Combinatorial layout testing: page x screen width
for (const path of pages) {
  for (const width of widths) {
    test(`LAYOUT ${path} fits a ${width}px screen`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openPage(page, path);
      const extra = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(extra, "extra horizontal pixels").toBeLessThanOrEqual(0);
    });
  }
}

// Boundary check for a long Russian word
test("LAYOUT Russian title is not cut at 1440px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openPage(page, "/ru");
  const extra = await page
    .locator("h1")
    .evaluate((title) => title.scrollWidth - title.clientWidth);
  expect(extra, "title overflow in pixels").toBeLessThanOrEqual(0);
});

// Accessibility testing with axe (WCAG 2 A and AA)
for (const path of pages) {
  test(`ACCESSIBILITY ${path}`, async ({ page }) => {
    await openPage(page, path);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const found = violations.map(
      (v) => `${v.id} (${v.impact}): ${v.nodes.length}`,
    );
    expect(found).toEqual([]);
  });
}

// Negative API testing
test("API chat rejects GET with 405", async ({ request }) => {
  const response = await request.get("/api/chat");
  expect(response.status()).toBe(405);
});

test("API chat rejects an empty request with a 4xx code", async ({
  request,
}) => {
  const response = await request.post("/api/chat", { data: {} });
  expect(response.status()).toBeGreaterThanOrEqual(400);
  expect(response.status()).toBeLessThan(500);
});

// Performance: Largest Contentful Paint, "good" is up to 2500 ms
test("PERFORMANCE home page LCP is up to 2500 ms", async ({ page }) => {
  await openPage(page, "/ru");
  const lcp = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let last = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) last = entry.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        setTimeout(() => resolve(last), 2000);
      }),
  );
  console.log(`LCP: ${Math.round(lcp)} ms`);
  expect(lcp).toBeGreaterThan(0);
  expect(lcp).toBeLessThanOrEqual(2500);
});
