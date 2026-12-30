import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import { existsSync } from 'node:fs';
const browser = await puppeteer.launch({
  protocolTimeout: 300000, executablePath: await chromium.executablePath(), headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: [existsSync('/tmp/al2023/lib') ? '/tmp/al2023/lib' : '', process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') },
  args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 400, height: 240 });
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForFunction('!!window.__omc && !!document.querySelector("#m-continue")', { timeout: 180000 });
await page.evaluate(() => { window.__omc.qa.setPreset('low', 0.5, 0); document.querySelector('#m-continue').click(); });
await new Promise((r) => setTimeout(r, 4000));
const rows = await page.evaluate(() => window.__omc.qa.probe(5, 2, 14));
const big = rows.filter((r) => r.r > 0.5);
console.log('candidates near (5,2), radius>0.5m:');
for (const r of big) console.log(JSON.stringify(r));
await browser.close();
