// Captures the real visuals the PDF slides use: a still frame of each project's live demo
// (drawn from the project's own data or reported numbers) and screenshots of the live apps.
// Needs the dev server (npm run dev, port 5173; override with DEV_URL). Run: node scripts/capture-print-assets.mjs
import { chromium } from 'playwright-core';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'public/img/print');
await mkdir(out, { recursive: true });
const { projects } = JSON.parse(await readFile(resolve(root, 'src/content/portfolio.json'), 'utf8'));
const DEV = process.env.DEV_URL || 'http://localhost:5173/';
const APPS = { 'cmre-sentra': 'https://www.sentrahub.tech/#/', 'plant-classification': 'https://jelajah-kebun.vercel.app/' };

const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

// Demo stills: switch each demo to its 'after' state, let it run, then grab a frame.
const WAIT = { 'llm-routing': 11000, 'posture-screening': 10000, 'xray-to-ct': 6500, 'cd-ter': 9000 };
const SLIDER = { mapan: '100' };
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => localStorage.setItem('refract:theme', 'light'));
for (const p of projects) {
  const page = await ctx.newPage();
  await page.goto(`${DEV}project.html?id=${p.id}`, { waitUntil: 'networkidle' });
  const stage = page.locator('[data-demo]');
  await stage.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const on = page.locator('[data-demo-ctl] .seg button').nth(1);
  if (await on.count()) await on.click();
  if (SLIDER[p.id]) await page.locator('[data-demo-ctl] input').evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input')); }, SLIDER[p.id]);
  await page.waitForTimeout(WAIT[p.id] ?? 7000);
  await stage.screenshot({ path: resolve(out, `${p.id}-demo.jpg`), type: 'jpeg', quality: 86 });
  console.log('demo', p.id);
  await page.close();
}
await ctx.close();

// Live apps, desktop and phone.
for (const [id, url] of process.env.SKIP_APPS ? [] : Object.entries(APPS)) {
  for (const [tag, vp, dpr] of [['desktop', { width: 1440, height: 900 }, 1.5], ['mobile', { width: 390, height: 844 }, 2]]) {
    const c = await browser.newContext({ viewport: vp, deviceScaleFactor: dpr, isMobile: tag === 'mobile', hasTouch: tag === 'mobile' });
    const page = await c.newPage();
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    } catch { await page.waitForTimeout(3000); }
    await page.waitForTimeout(3000);
    await page.screenshot({ path: resolve(out, `${id}-app-${tag}.jpg`), type: 'jpeg', quality: 86 });
    console.log('app', id, tag);
    await c.close();
  }
}
await browser.close();
