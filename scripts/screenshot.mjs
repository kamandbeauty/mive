/**
 * Real rendered screenshots (no AI images).
 * Uses a self-contained Chromium build with SwiftShader (software WebGL) so the
 * actual game renders headlessly, then drives the game via the dev-only __omc QA hooks.
 *
 *   node scripts/screenshot.mjs [baseUrl]
 */
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { execSync } from 'node:child_process';

const BASE = process.argv[2] || 'http://127.0.0.1:5173/';
const OUT = new URL('../screenshots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const errors = [];

const executablePath = await chromium.executablePath();

// The sandbox is Debian-slim without libnss3/libnspr4: unpack the AL2023 compat libs
// shipped inside @sparticuz/chromium and point the browser at them.
const compat = '/tmp/al2023/lib';
if (!existsSync(compat + '/libnspr4.so')) {
  const src = 'node_modules/@sparticuz/chromium/bin/al2023.tar.br';
  if (existsSync(src)) {
    writeFileSync('/tmp/al2023.tar', brotliDecompressSync(readFileSync(src)));
    execSync('mkdir -p /tmp/al2023 && tar -xf /tmp/al2023.tar -C /tmp/al2023');
  }
}
const extraLibs = existsSync(compat) ? compat : '';
const browser = await puppeteer.launch({
    protocolTimeout: 900000,
  executablePath,
  headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: [extraLibs, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') },
  dumpio: false,
  args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1280,720'],
});
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540, deviceScaleFactor: 1 });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

const shot = async (name, ms = 800) => {
  if (only && ![...only].some((o) => name.startsWith(o))) { console.log('- skipped ' + name); return; }
  await new Promise((r) => setTimeout(r, ms));
  await qa(() => { window.__omc.qa.freeze(); window.__omc.qa.renderOnce(); window.__omc.qa.renderOnce(); });
  await new Promise((r) => setTimeout(r, 600));
  const t0 = Date.now();
  await page.screenshot({ path: `${OUT}${name}.png`, timeout: 600000, catchErrors: true });
  await qa(() => window.__omc.qa.unfreeze());
  const hud = await qa(() => window.__omc.qa.hud ? window.__omc.qa.hud() : {});
  console.log(`✓ screenshots/${name}.png (${Date.now() - t0} ms) state=${JSON.stringify(hud)}`);
};
const qa = (fn, ...args) => page.evaluate(fn, ...args);

console.log('loading', BASE);
await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 120000 });
await page.waitForFunction('!!window.__omc && !!document.querySelector("#ui-root canvas, #app canvas")', { timeout: 120000 });
await page.waitForFunction('!!document.querySelector("#m-continue")', { timeout: 60000 });
await qa(() => window.__omc.qa.setPreset('low', 0.6, 0)); // SwiftShader has no GPU: cheap preset

// WebGL capability report from the real context
const gpu = await qa(() => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  if (!gl) return null;
  const d = gl.getExtension('WEBGL_debug_renderer_info');
  return { version: gl.getParameter(gl.VERSION), renderer: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) };
});
console.log('WebGL:', JSON.stringify(gpu));

// 1 — main menu over the live 3D scene
await shot('01-menu', 2500);

// 2 — start game: day, clear, mountain + shed + Studio Javid sign
await page.click('#m-continue');
await new Promise((r) => setTimeout(r, 1500));
await qa(() => { window.__omc.qa.setTime(0.32); window.__omc.qa.setWeather('clear'); window.__omc.qa.teleport(8.6, 10.5); const g = window.__omc; g.player.yaw = 0.36; g.player.pitch = 0.16; });
await shot('02-day-mountain', 2500);

// 3 — walk up into the cans / crusher + sign close-up
await page.evaluate(() => { const g = window.__omc; g.qa.teleport(0, -9.3); g.player.yaw = 0; g.player.pitch = 0.06; });
await shot('03-shed-crusher-sign', 2200);

// 4 — collecting into the bag (hold E)
await qa(() => { window.__omc.qa.teleport(3.2, 1.5); const g = window.__omc; g.player.yaw = 0.6; g.player.pitch = -0.05; });
await page.keyboard.down('KeyE');
await shot('04-collecting-bag', 2600);
await page.keyboard.up('KeyE');

// 5 — equipment shop board UI (coins granted by dev QA hook)
await qa(() => { window.__omc.qa.grantCoins(130000); window.__omc.qa.openShop(); });
await shot('05-shop', 1200);
await qa(() => document.querySelector('#shop-close')?.click());

// 6 — upgraded equipment (max conveyor/vacuum/crusher models)
await qa(() => { window.__omc.qa.maxEquipment(); window.__omc.qa.teleport(0, -5.9); const g = window.__omc; g.player.yaw = Math.PI; g.player.pitch = -0.06; });
await shot('06-maxed-workshop', 2200);

// 7 — night with streetlights + rain
await qa(() => { window.__omc.qa.setTime(0.92); window.__omc.qa.setWeather('storm'); window.__omc.qa.teleport(6.5, 8.5); const g = window.__omc; g.player.yaw = 2.4; g.player.pitch = 0.05; });
await shot('07-night-storm', 2600);

// 8 — golden hour, wide view of the mountain
await qa(() => { window.__omc.qa.setTime(0.73); window.__omc.qa.setWeather('partly'); window.__omc.qa.teleport(8.5, 9.5); const g = window.__omc; g.player.yaw = 0.72; g.player.pitch = 0.06; });
await shot('08-golden-hour', 2400);

// 9 — mid-game depletion (45% crushed) — mountain visibly shrinks
await qa(() => { window.__omc.qa.setTime(0.35); window.__omc.qa.setWeather('clear'); window.__omc.qa.crushForQA(450000); window.__omc.qa.teleport(8, 4); const g = window.__omc; g.player.yaw = 0.95; g.player.pitch = 0.04; });
await shot('09-45-percent-crushed', 2600);

// 10 — Persian / RTL UI (pause + menu)
await qa(() => { window.__omc.qa.crushForQA(120000); });
await page.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 600));
await qa(() => { const btns = [...document.querySelectorAll('#pause-panel button')]; btns[btns.length - 1]?.click(); });
await new Promise((r) => setTimeout(r, 500));
await qa(() => document.querySelector('#m-lang')?.click());
await shot('10-persian-rtl-menu', 1500);
await qa(() => document.querySelector('#m-lang')?.click());

// 11 — statistics screen (real values from the running game)
await page.evaluate(() => document.querySelector('#m-stats')?.click());
await shot('11-statistics', 1200);
await page.evaluate(() => document.querySelector('#stats-close')?.click());

// 12 — completion: crush to exactly 1,000,000 → cinematic, then stats card
await qa(() => window.__omc.qa.crushForQA(1000000));
await shot('12-completion-cinematic', 1500);
await shot('13-completion-stats', 8000);
const state = await qa(() => window.__omc.qa.state());
console.log('final inventory state:', JSON.stringify(state));
await shot('14-free-roam-restart-button', 2500);

console.log(errors.length ? 'RUNTIME ERRORS:\n' + errors.slice(0, 25).join('\n') : 'no page errors captured');
await browser.close();
