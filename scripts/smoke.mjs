/** Fast smoke test: does the new render stack actually draw, and are there shader/GL errors? */
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { existsSync } from 'node:fs';

const errors = [];
const browser = await puppeteer.launch({
  protocolTimeout: 600000, executablePath: await chromium.executablePath(), headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: [existsSync('/tmp/al2023/lib') ? '/tmp/al2023/lib' : '', process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') },
  args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
await page.setViewport({ width: 480, height: 270 });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
const t0 = Date.now();
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForFunction('!!window.__omc && !!document.querySelector("#m-continue")', { timeout: 180000 });
console.log('booted in', Date.now() - t0, 'ms');
await page.evaluate(() => {
  const g = window.__omc; g.qa.setPreset('medium', 0.6, 1);
  document.querySelector('#m-continue').click(); g.qa.teleport(8.6, 10.5); g.player.yaw = 0.36; g.player.pitch = 0.16;
});
await new Promise((r) => setTimeout(r, 12000));
const stats = await page.evaluate(() => ({ frames: window.__omc.qa.frameCount(), hud: window.__omc.qa.hud() }));
console.log('frames drawn:', JSON.stringify(stats));

// sample the framebuffer for a non-flat image (black screen / white screen detector)
const px = await page.evaluate(() => {
  const c = document.querySelector('canvas');
  const o = document.createElement('canvas'); o.width = 64; o.height = 36;
  const ctx = o.getContext('2d'); ctx.drawImage(c, 0, 0, 64, 36);
  const d = ctx.getImageData(0, 0, 64, 36).data;
  let sum = 0, min = 255, max = 0, uniq = new Set();
  for (let i = 0; i < d.length; i += 4) {
    const l = (d[i] + d[i + 1] + d[i + 2]) / 3;
    sum += l; min = Math.min(min, l); max = Math.max(max, l);
    uniq.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
  }
  return { mean: +(sum / (d.length / 4)).toFixed(1), min, max, distinctColors: uniq.size };
});
console.log('framebuffer:', JSON.stringify(px));
await page.screenshot({ path: 'screenshots/_smoke.png', timeout: 600000, catchErrors: true });
console.log(errors.length ? 'GL/PAGE MESSAGES:\n' + errors.slice(0, 20).join('\n') : 'no page errors / warnings');
await browser.close();
