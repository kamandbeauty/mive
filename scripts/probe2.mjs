import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { existsSync } from 'node:fs';
const browser = await puppeteer.launch({
  protocolTimeout: 300000, executablePath: await chromium.executablePath(), headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: [existsSync('/tmp/al2023/lib') ? '/tmp/al2023/lib' : '', process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') },
  args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 540 });
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForFunction('!!window.__omc && !!document.querySelector("#m-continue")', { timeout: 180000 });
await page.evaluate(() => {
  const g = window.__omc; g.qa.setPreset('low', 0.5, 0); g.qa.grantCoins(200000); g.qa.maxEquipment();
  document.querySelector('#m-continue').click(); g.qa.crushForQA(1000000);
  g.player.position.set(0, 1.7, 3.5); g.player.yaw = 0.1; g.player.pitch = 0; g.qa.setTime(0.35); g.qa.setWeather('clear');
});
await new Promise((r) => setTimeout(r, 5000));
for (const [px, py, label] of [[640, 380, 'black capsule'], [600, 315, 'black ball']]) {
  const hits = await page.evaluate((x, y) => window.__omc.qa.pickScreen(x, y, 960, 540, 70), px, py);
  console.log('=== ' + label + ' @' + px + ',' + py + ' ===');
  console.log(hits.sort((a, b) => a.dist - b.dist).slice(0, 4).map((h) => JSON.stringify(h)).join('\n') || '(nothing within tolerance)');
}
await browser.close();
