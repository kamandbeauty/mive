/**
 * Re-capture selected frames after visual tuning (same real WebGL renderer path as screenshot.mjs).
 *   node scripts/reshoot.mjs
 */
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { makeShot } from './capture.mjs';
import { existsSync, statSync, unlinkSync } from 'node:fs';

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
const shot = await makeShot(page, OUT, { only });

await page.goto(BASE, { waitUntil: 'networkidle2', timeout: 120000 });
await page.waitForFunction('!!window.__omc && !!document.querySelector("#m-continue")', { timeout: 180000 });
await page.click('#m-continue');
await qa(() => window.__omc.qa.setPreset('medium', 0.62, 1));
await new Promise((r) => setTimeout(r, 2500));

// hero: whole pile from the lawn, corridor to the shed readable
await qa(() => { const g = window.__omc; g.qa.setTime(0.33); g.qa.setWeather('clear'); g.qa.teleport(8.6, 10.5); g.player.yaw = 0.36; g.player.pitch = 0.16; });
await shot('02-day-mountain', 2000);

// The buried barn: whole gable front in frame, cans banked against the walls on both sides, and the
// plaque + lit interior readable through the doorway in one shot. pose() drives the camera rig
// directly because teleport alone leaves it where the player last walked.
// Standing in the carved corridor 5.5 m from the door. The pile is a ring around the shed with a 12 m
// crest, so this is the only level eye-height that sees the barn at all — the crest walls hide it from
// every outside vantage, which is exactly the "buried in cans" read. 5.5 m frames the whole 4.5 m gable
// at 60 degrees FOV, keeps the shop board 6 m away (outside the 3.2 m prompt radius) and lifts the roof
// line into the upper third with a 3 degree tilt.
await qa(() => window.__omc.qa.pose(0, -3.0, 0, 0.06));
await shot('03-shed-crusher-sign', 2000);

// collecting into the bag from the pile edge
await qa(() => {
  const g = window.__omc;
  g.qa.teleport(4.2, 3.2); g.player.yaw = 0.62; g.player.pitch = 0.04;
  g.qa.collectNow(8); g.qa.holdNearVisuals(900);
});
await shot('04-collecting-bag', 500, 'Bag 8/10');

// 05 — equipment shop board. Deliberately captured BEFORE maxEquipment below, so the panel shows a
// real affordability state (bag Lv 1 -> Lv 2 at 30 coins) instead of four MAX rows.
await qa(() => { const g = window.__omc; g.qa.grantCoins(130000); g.qa.openShop(); });
await shot('05-shop', 1500, 'Equipment Shop');
await qa(() => document.querySelector('#shop-close')?.click());

// maxed workshop (motor + vacuum + conveyor models) seen from inside, standing in the carved
// footprint so the camera is at eye height on the shed floor with the press 2.7 m away
await qa(() => { const g = window.__omc; g.qa.grantCoins(200000); g.qa.maxEquipment(); g.qa.pose(0, -9.5, 0, 0); });
await shot('06-maxed-workshop', 2500);

// 16 — the hand press worked the way the genre does it: LMB held, mouse dragged down, the lever and ram
// stopped mid-stroke with the gauge needle swept. Earlier shots in this script max everything, so the
// staging forces crusher Lv 1 back and hides the vacuum/conveyor — this frame is about the pull, not the
// inventory of a finished build. Camera 2.5 m from the bench at (-0.95, -9.9): 4 m from the shop board,
// outside its 3.2 m prompt radius, so the corner prompt shows the lever instruction instead.
await qa(() => {
  const g = window.__omc;
  g.qa.setTime(0.35); g.qa.setWeather('clear');
  g.econ.s.equipment.crusher = 1; g.crusher.applyLevel(1);
  g.econ.s.equipment.vacuum = 0; g.vacuumOn = false;
  g.vacuum.group.visible = false; g.hands.setVacuumVisible(false);
  g.syncEquipmentVisuals();
  g.qa.collectNow(50); g.unloadBag();
  g.qa.pose(-0.95, -9.9, -0.37, -0.3);
  g.qa.pullLever(0.55, 10);
});
await shot('16-lever-pull', 1800);

// night + storm after the point-light shadow fix
await qa(() => { const g = window.__omc; g.qa.setTime(0.92); g.qa.setWeather('storm'); g.qa.teleport(6.0, 11); g.player.yaw = 0.25; g.player.pitch = 0.1; });
await shot('07-night-storm', 3000);

// golden hour across the lot
// Sun sets toward -x, so the plate is shot from the -x side at ~50 degrees off the sun: the pile's
// visible face catches the low light instead of silhouetting, and the warm sky still fills the frame.
// Time 0.72 puts the disc ~7 degrees up: warm enough to read as golden hour, still bright
// enough that the pile is not a silhouette (0.735 was).
await qa(() => { const g = window.__omc; g.qa.setTime(0.72); g.qa.setWeather('partly'); g.qa.teleport(-6.5, 14.5); g.player.yaw = -0.4; g.player.pitch = 0.09; });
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
await qa(() => { const g = window.__omc; g.qa.teleport(7.6, 9.5); g.player.yaw = 0.38; g.player.pitch = 0.1; });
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

// ---- UI frames -------------------------------------------------------------
// These four were previously produced only by scripts/screenshot.mjs, which meant they kept showing
// the pre-1.1.0 renderer. They are re-shot here from the same live scene as the rest of the set.

// back to English, then stage a hero camera for the menu plates
await page.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 800));
await qa(() => { const b = [...document.querySelectorAll('#pause-panel button')]; b[b.length - 1]?.click(); });
await new Promise((r) => setTimeout(r, 800));
/**
 * Set the UI language by *reading the rendered button text*, not the `lang` attribute: the attribute
 * said "en" while the menu was still drawing Persian, which silently swapped the 01 and 10 plates on
 * the first attempt. Toggles up to three times and reports what it ended up with.
 */
const wantLang = async (needle) => {
  for (let i = 0; i < 3; i++) {
    const got = await qa((n) => (document.querySelector('#m-continue')?.textContent || '').trim(), needle);
    if (got.includes(needle)) return got;
    await qa(() => document.querySelector('#m-lang')?.click());
    await new Promise((r) => setTimeout(r, 1200));
  }
  return await qa(() => (document.querySelector('#m-continue')?.textContent || '').trim());
};

// 01 — main menu over the live 3D scene (golden hour, mountain + shed behind the plate)
console.log('menu language for 01:', await wantLang('Continue'));
// `qa.pose` (not teleport): the loop is paused behind the menu, so the camera rig has to be driven explicitly
await qa(() => { const g = window.__omc; g.qa.setTime(0.73); g.qa.setWeather('partly'); g.qa.pose(9.2, 12.5, 0.42, 0.08); });
await shot('01-menu', 2000);

// 10 — Persian / RTL main menu (asserted from the rendered label, same reason)
console.log('menu language for 10:', await wantLang('ادامه'));
await shot('10-persian-rtl-menu', 1500);
console.log('menu language back to:', await wantLang('Continue'));

// 11 — statistics screen, fed by the real playthrough counters
await qa(() => document.querySelector('#m-stats')?.click());
await shot('11-statistics', 1500);
await qa(() => document.querySelector('#stats-close')?.click());
await new Promise((r) => setTimeout(r, 400));

for (const f of ['.kick1.png', '.kick2.png']) { try { unlinkSync(OUT + f); } catch { /* not present */ } }
console.log(errors.length ? 'RUNTIME ERRORS:\n' + errors.slice(0, 25).join('\n') : 'no page errors captured');
await browser.close();
