/**
 * Re-capture selected frames after visual tuning (same real WebGL renderer path as screenshot.mjs).
 *   node scripts/reshoot.mjs
 */
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { existsSync } from 'node:fs';

const argv = process.argv.slice(2);
const BASE = argv.find((a) => a.startsWith('http')) || 'http://127.0.0.1:5173/';
// optional: node scripts/reshoot.mjs only=03,06,14
const onlyArg = argv.find((a) => a.startsWith('only='));
const only = onlyArg ? new Set(onlyArg.slice(5).split(',')) : null;
const OUT = new URL('../screenshots/', import.meta.url).pathname;
const errors = [];
const executablePath = await chromium.executablePath();
const compat = '/tmp/al2023/lib';

const browser = await puppeteer.launch({
  protocolTimeout: 900000,
  executablePath,
  headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: [existsSync(compat) ? compat : '', process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') },
  args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--window-size=960,540'],
});
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540, deviceScaleFactor: 1 });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const qa = (fn, ...a) => page.evaluate(fn, ...a);
// SwiftShader needs 60-100 s per frame: a capture is only trustworthy once the state
// change has actually been drawn, so wait for real rendered frames before freezing.
const shot = async (name, ms = 500, expectHud = null) => {
  if (only && ![...only].some((o) => name.startsWith(o))) { console.log('- skipped ' + name); return; }
  await new Promise((r) => setTimeout(r, ms));
  // Synchronise on the DOM: the HUD is rewritten inside frame(), so a matching HUD proves a
  // frame containing the new state has actually been rendered (the frame counter alone can race).
  if (expectHud) {
    // Headless Chromium starves rAF until the compositor asks for a frame: two throwaway captures
    // force two renders, so the third one actually contains the current state.
    await page.screenshot({ path: `${OUT}.kick1.png`, timeout: 600000, catchErrors: true });
    await new Promise((r) => setTimeout(r, 1500));
    await page.screenshot({ path: `${OUT}.kick2.png`, timeout: 600000, catchErrors: true });
    const hudText = await qa(() => document.querySelector('.hud-bottom')?.textContent || '');
    console.log('   hud after 2 kicks: ' + hudText);
  }
  const hudDom = () => qa(() => document.querySelector('.hud-bottom')?.textContent || '');
  const before = await hudDom();
  const t0 = Date.now();
  await page.screenshot({ path: `${OUT}${name}.png`, timeout: 600000, catchErrors: true });
  const hud = await qa(() => window.__omc.qa.hud ? window.__omc.qa.hud() : {});
  const after = await hudDom();
  console.log(`✓ screenshots/${name}.png (${Date.now() - t0} ms) state=${JSON.stringify(hud)}`);
  console.log(`   hud-before-capture: ${before} | hud-after: ${after}`);
};

await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 120000 });
await page.waitForFunction('!!window.__omc && !!document.querySelector("#m-continue")', { timeout: 180000 });
await page.click('#m-continue');
await qa(() => window.__omc.qa.setPreset('low', 0.6, 0));
await new Promise((r) => setTimeout(r, 2500));

// hero: whole pile from the lawn, corridor to the shed readable
await qa(() => { const g = window.__omc; g.qa.setTime(0.33); g.qa.setWeather('clear'); g.qa.teleport(8.6, 10.5); g.player.yaw = 0.36; g.player.pitch = 0.16; });
await shot('02-day-mountain', 2000);

// shed interior: crusher + Studio Javid sign, out of range of the shop board so no prompt covers it
await qa(() => { const g = window.__omc; g.qa.teleport(-1.3, -9.7); g.player.yaw = -0.3; g.player.pitch = 0.05; });
await shot('03-shed-crusher-sign', 2000);

// collecting into the bag from the pile edge
await qa(() => {
  const g = window.__omc;
  g.qa.teleport(4.2, 3.2); g.player.yaw = 0.62; g.player.pitch = 0.04;
  g.qa.collectNow(8); g.qa.holdNearVisuals(900);
});
await shot('04-collecting-bag', 500, 'Bag 8/10');

// maxed workshop (motor + vacuum + conveyor models) from the corridor
// stand in the flat front corridor and look into the open shed (the pile walls are 11 m tall, so
// any spot outside the corridor puts the camera on top of the mountain instead of in front of it)
await qa(() => { const g = window.__omc; g.qa.grantCoins(200000); g.qa.maxEquipment(); g.qa.teleport(0.4, -4.2); g.player.yaw = 0.02; g.player.pitch = -0.02; });
await shot('06-maxed-workshop', 2500);

// night + storm after the point-light shadow fix
await qa(() => { const g = window.__omc; g.qa.setTime(0.92); g.qa.setWeather('storm'); g.qa.teleport(6.0, 11); g.player.yaw = 0.25; g.player.pitch = 0.1; });
await shot('07-night-storm', 3000);

// golden hour across the lot
await qa(() => { const g = window.__omc; g.qa.setTime(0.735); g.qa.setWeather('partly'); g.qa.teleport(9.4, 8.5); g.player.yaw = 0.5; g.player.pitch = 0.1; });
await shot('08-golden-hour', 2500);

// 45% depleted pile
await qa(() => { const g = window.__omc; g.qa.setTime(0.35); g.qa.setWeather('clear'); g.qa.crushForQA(450000); g.qa.teleport(9.6, 10.5); g.player.yaw = 0.36; g.player.pitch = 0.1; });
await shot('09-45-percent-crushed', 3000);

// completion sequence: 12 cinematic -> 13 stats card -> 14 free roam + Restart Game
await qa(() => { const g = window.__omc; g.qa.setTime(0.35); g.qa.setWeather('clear'); document.querySelector('#m-continue')?.click(); g.qa.teleport(0, -9.7); g.qa.crushForQA(1000000); });
await shot('12-completion-cinematic', 2500);
if (!only || [...only].some((o) => '13'.startsWith(o))) {
  await page.waitForFunction("!document.querySelector('#completion-panel').classList.contains('hidden')", { timeout: 600000, polling: 2000 });
}
await shot('13-completion-stats', 2000);
await page.evaluate(() => document.querySelector('#comp-close')?.click());
await shot('14-free-roam-restart-button', 2500);
const st = await qa(() => window.__omc.qa.state());
console.log('final inventory state:', JSON.stringify(st));

// Persian / RTL HUD in-game
await page.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 800));
await qa(() => { const b = [...document.querySelectorAll('#pause-panel button')]; b[b.length - 1]?.click(); });
await new Promise((r) => setTimeout(r, 800));
await qa(() => document.querySelector('#m-lang')?.click());
await page.evaluate(() => document.querySelector('#m-continue')?.click());
await shot('15-persian-rtl-hud', 2000);

console.log(errors.length ? 'RUNTIME ERRORS:\n' + errors.slice(0, 25).join('\n') : 'no page errors captured');
await browser.close();
