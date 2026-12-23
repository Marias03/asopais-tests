import { test, chromium, firefox, webkit } from '@playwright/test';

const site = 'https://asocialatam.vercel.app';
const browsers = [
  { name: 'Chrome', type: chromium, channel: 'chrome' },
  { name: 'Firefox', type: firefox, channel: undefined },
  { name: 'Safari (WebKit)', type: webkit, channel: undefined },
];

// Opens the main pages in 3 browsers and prints the console messages
for (const { name, type, channel } of browsers) {
  test(`REPORT ${name}`, async () => {
    test.setTimeout(120_000);
    const browser = await type.launch({ channel });
    const page = await browser.newPage();
    const messages: string[] = [];
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) messages.push(`${m.type()}: ${m.text()}`);
    });
    page.on('pageerror', (e) => messages.push(`page error: ${e.message}`));

    for (const path of ['/ru', '/ru/about', '/ru/integracion-cultural']) {
      messages.length = 0;
      const response = await page.goto(site + path);
      await page.waitForTimeout(5000);
      await page.getByRole('button', { name: 'Abrir chat' }).click();
      await page.waitForTimeout(1000);
      const chatOpens = await page.getByRole('textbox').isVisible();
      console.log(`\n=== ${name} ${path} | status ${response?.status()} | chat opens: ${chatOpens}`);
      for (const text of new Set(messages)) console.log(`   ${text.slice(0, 250)}`);
    }
    await browser.close();
  });
}
