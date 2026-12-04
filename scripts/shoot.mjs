// Drives the page in headless Chromium and takes screenshots of each phase.
// Usage: node scripts/shoot.mjs [url] [outdir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
void require;

const url = process.argv[2] ?? 'http://localhost:5173/?debug';
const out = process.argv[3] ?? 'shots';
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-gpu'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

await page.goto(url, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 400));

// canvas occupies the full viewport; click in CSS pixels
const click = async (x, y) => {
  await page.mouse.click(x, y);
  await new Promise((r) => setTimeout(r, 250));
};
const shot = async (name) => {
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log('shot', name);
};

// The game canvas is 960x640 letterboxed into the viewport.
// letterbox: scale = min(1280/960, 800/640) = 1.25; ox = (1280-1200)/2 = 40, oy = 0
const mapX = (x) => x * 1.25 + 40;
const mapY = (y) => y * 1.25;
const probe = async (label) => {
  const s = await page.evaluate(() => {
    const g = window.__cookies;
    if (g === undefined) return 'n/a (no ?debug)';
    return `${g.phase} cookies=${g.cookies.length} ptr=${Math.round(g.pointer.x)},${Math.round(g.pointer.y)}`;
  });
  console.log(label.padEnd(14), s);
};
const gameClick = async (x, y) => {
  await click(mapX(x), mapY(y));
  await probe(`click(${x},${y})`);
};

await shot('01-intro');
await gameClick(480, 480); // start baking
await shot('02-cutter');
await gameClick(480 + (1 - 2.5) * 145, 320); // pick tree (2nd of 6)
await shot('03-cut');
// stamp cookies on the dough
await gameClick(400, 300);
await gameClick(560, 300);
await gameClick(400, 420);
await gameClick(560, 420);
await shot('04-cut-done');
await gameClick(480, 640 - 62); // to decorate
await shot('05-decorate');
// pick green icing, drizzle, apply to cookies
await gameClick(785, 226); // icing index 1 (green)
await gameClick(776, 432); // zigzag tool
// decorate all four cookies: row 0 slots at x=130,300,470 y=220; row 1 at x=300 y=410
for (const [sx, sy] of [[130, 220], [130, 250], [300, 220], [300, 250], [470, 220], [470, 250], [300, 410], [300, 440]]) {
  await gameClick(sx, sy);
}
await shot('06-decorated');
await gameClick(480, 640 - 62); // into the oven
await shot('07-bake-early');
await new Promise((r) => setTimeout(r, 4200));
await shot('08-bake-golden');
await gameClick(480, 640 - 50); // pull out
await shot('09-serve');

console.log('page errors:', errors.length ? errors : 'none');
await browser.close();