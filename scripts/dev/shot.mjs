// Dev helper: screenshots with the installed Chrome. Usage: node scripts/dev/shot.mjs <outDir> <width> <url> [url...]
import { chromium } from 'playwright-core';
const [out, width, ...urls] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
await Promise.all(urls.map(async (url, i) => {
  const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'load', timeout: 20000 });
  await page.waitForTimeout(1200);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await page.screenshot({ path: `${out}/${width}-${i}.png`, fullPage: process.env.FULL === '1' });
  console.log(`${i} ${url} overflow=${overflow} errors=${JSON.stringify(errors.slice(0, 3))}`);
}));
await browser.close();
