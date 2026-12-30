/**
 * Dev diagnostic: ask the running game which visible meshes project onto given screen pixels.
 * Used to chase capture artefacts (e.g. the translucent white dome in the lower-left of the
 * shed frames) instead of guessing at their cause.
 *   node scripts/probe.mjs [base]
 */
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { existsSync } from 'node:fs';

const compat = '/tmp/al2023/lib';
chromium.setGraphicsMode = false;
const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: [existsSync(compat) ? compat : '', process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') },
  args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--window-size=960,540'],
  defaultViewport: { width: 960, height: 540 },
  protocolTimeout: 300000,
});
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540, deviceScaleFactor: 1 });
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });

const BASE = process.argv[2] || 'http://127.0.0.1:5173/';
await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 120000 }).catch(() => {});
const t0 = Date.now();
while (Date.now() - t0 < 200000) {
  if (await page.evaluate(() => !!window.__omc?.qa?.hud?.()).catch(() => false)) break;
  await new Promise((r) => setTimeout(r, 1000));
}
console.log('booted in', ((Date.now() - t0) / 1000).toFixed(0), 's');

const out = await page.evaluate(async () => {
  const g = window.__omc;
  g.qa.grantCoins(200000);
  g.qa.maxEquipment();
  g.qa.teleport(0, -7.1);
  g.player.yaw = 0; g.player.pitch = 0.02;
  g.qa.collectNow(8);
  g.qa.holdNearVisuals(900);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await new Promise((r) => setTimeout(r, 3000));
  const hits = [];
  // lower-left dome in the shed frames, plus the middle/lower edge for reference
  for (const [x, y] of [[265, 395], [230, 370], [300, 430], [480, 500], [720, 300]]) {
    hits.push({ at: [x, y], list: g.qa.pickScreen(x, y, 960, 540, 60) });
  }
  return { hits, hud: g.qa.hud() };
});

for (const h of out.hits) {
  console.log('\n--- screen', h.at.join(','));
  for (const o of h.list) console.log('   ', JSON.stringify(o));
}
console.log('\nhud:', JSON.stringify(out.hud));
console.log('errors:', errs.slice(0, 4).join(' | ') || 'none');
await browser.close();
