/**
 * Shared frame-capture helper.
 * Page.captureScreenshot with the default options is unreliable under SwiftShader
 * (it re-lays-out the surface and the renderer gets killed mid-capture), so we drive
 * CDP directly with fromSurface:false and retry, falling back to canvas.toDataURL
 * (the dev renderer is created with preserveDrawingBuffer for exactly this reason).
 */
import { writeFileSync } from 'node:fs';

export async function makeShot(page, outDir, { only = null, ms = 800 } = {}) {
  const cdp = await page.createCDPSession();
  let seq = 0;
  const grab = async (file) => {
    const errs = [];
    for (const opts of [
      { format: 'png', fromSurface: false },
      { format: 'png', fromSurface: true, captureBeyondViewport: false },
    ]) {
      try {
        const r = await cdp.send('Page.captureScreenshot', opts);
        writeFileSync(file, Buffer.from(r.data, 'base64'));
        return { method: `cdp:${opts.fromSurface ? 'surface' : 'view'}` };
      } catch (e) { errs.push(String(e).slice(0, 60)); }
    }
    // last resort: canvas pixels only (no DOM overlay)
    const du = await page.evaluate(() => { try { return document.querySelector('canvas').toDataURL('image/png'); } catch { return null; } });
    if (du) { writeFileSync(file, Buffer.from(du.split(',')[1], 'base64')); return { method: 'canvas:toDataURL' }; }
    throw new Error('capture failed: ' + errs.join(' / '));
  };

  return async function shot(name, waitMs = ms) {
    if (only && ![...only].some((o) => name.startsWith(o))) { console.log('- skipped ' + name); return; }
    await new Promise((r) => setTimeout(r, waitMs));
    const t0 = Date.now();
    let res;
    for (let attempt = 0; attempt < 3; attempt++) {
      try { res = await grab(`${outDir}${name}.png`); break; }
      catch (e) { console.log(`  capture retry ${attempt + 1} for ${name}: ${String(e.message).slice(0, 80)}`); await new Promise((r) => setTimeout(r, 4000)); }
    }
    const hud = await page.evaluate(() => (window.__omc?.qa?.hud ? window.__omc.qa.hud() : {}));
    const hudText = await page.evaluate(() => document.querySelector('.hud-bottom')?.textContent || '');
    console.log(`✓ screenshots/${name}.png (${Date.now() - t0} ms, ${res?.method || 'FAILED'}) state=${JSON.stringify(hud)}`);
    console.log(`   hud: ${hudText}`);
    seq++;
  };
}
