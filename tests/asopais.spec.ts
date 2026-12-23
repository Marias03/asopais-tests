import { test, expect } from "@playwright/test";

test.use({ baseURL: "https://asocialatam.vercel.app", channel: "chrome" });

const locales = ["es", "en", "ru"];
const pages = ["", "/about", "/integracion-cultural"];

// TC-01: every page is available in every language
for (const locale of locales) {
  for (const path of pages) {
    test(`TC-01 page /${locale}${path} returns 200`, async ({ page }) => {
      const response = await page.goto(`/${locale}${path}`);
      expect(response?.status()).toBe(200);
    });
  }
}

// TC-02: language switch keeps the user on the same page
test("TC-02 language switch keeps the current page", async ({ page }) => {
  await page.goto("/es/about");
  await page.getByRole("button", { name: "RU", exact: true }).click();
  await expect(page).toHaveURL(/\/ru\/about$/);
});

// TC-03: detects BUG-02
test("TC-03 Russian home page has no Spanish placeholder", async ({ page }) => {
  await page.goto("/ru");
  await expect(page.getByText("Próximamente")).toHaveCount(0);
});

// TC-04: detects BUG-01
test("TC-04 chat input is translated to Russian", async ({ page }) => {
  await page.goto("/ru/about");
  await page.getByRole("button", { name: "Abrir chat" }).click();
  await expect(page.getByRole("textbox")).toHaveAttribute(
    "placeholder",
    /[а-яё]/i,
  );
});

// TC-06: detects BUG-07
test("TC-06 404 page has a link to the home page", async ({ page }) => {
  const response = await page.goto("/es/abc123");
  expect(response?.status()).toBe(404);
  await expect(page.locator('a[href="/es"]').first()).toBeVisible();
});

// TC-07: an empty message cannot be sent
test("TC-07 send button is disabled for an empty message", async ({ page }) => {
  await page.goto("/es");
  await page.getByRole("button", { name: "Abrir chat" }).click();
  await expect(page.getByRole("button", { name: "→" })).toBeDisabled();
});
