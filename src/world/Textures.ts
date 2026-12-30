import * as THREE from 'three';
import { RNG } from '../core/RNG';
import { CAN_DESIGNS } from '../cans/CanInventory';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}
function tex(c: HTMLCanvasElement, rx = 1, ry = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function grain(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, alpha: number, rng: RNG): void {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = rng.next() > 0.5 ? `rgba(0,0,0,${alpha * rng.next()})` : `rgba(255,255,255,${alpha * rng.next()})`;
    ctx.fillRect(rng.next() * w, rng.next() * h, rng.range(1, 3), rng.range(1, 3));
  }
}

export function woodTexture(base = '#8a6a48', planks = 6): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(42);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
  const ph = 512 / planks;
  for (let p = 0; p < planks; p++) {
    ctx.fillStyle = `rgba(${60 + rng.int(0, 40)},${40 + rng.int(0, 30)},20,0.25)`;
    ctx.fillRect(0, p * ph, 512, ph);
    for (let g = 0; g < 14; g++) {
      ctx.strokeStyle = `rgba(50,30,10,${0.12 + rng.next() * 0.2})`;
      ctx.lineWidth = rng.range(0.5, 1.5);
      ctx.beginPath();
      const y = p * ph + rng.next() * ph;
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.02 + g) * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,12,5,0.8)'; ctx.fillRect(0, p * ph, 512, 2);
    ctx.fillStyle = 'rgba(255,240,210,0.07)'; ctx.fillRect(0, p * ph + 2, 512, 2); // lit top edge
    // knots
    if (rng.next() > 0.55) {
      const kx = rng.next() * 512, ky = p * ph + ph * rng.range(0.3, 0.7);
      const g = ctx.createRadialGradient(kx, ky, 0, kx, ky, rng.range(5, 11));
      g.addColorStop(0, 'rgba(40,24,10,0.85)'); g.addColorStop(0.6, 'rgba(70,44,20,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(kx, ky, 12, 0, 7); ctx.fill();
    }
  }
  grain(ctx, 512, 512, 3200, 0.10, rng);
  return tex(c);
}

export function sidingTexture(color = '#c9b8a3'): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(7);
  ctx.fillStyle = color; ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(0, y, 512, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(0, y + 4, 512, 3);
    for (let x = 0; x < 512; x += 64) { // butt joints between boards
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x + (y % 128 ? 20 : 60), y + 6, 2, 24);
    }
  }
  // chalky paint wear
  for (let i = 0; i < 18; i++) {
    const g = ctx.createRadialGradient(rng.next() * 512, rng.next() * 512, 0, rng.next() * 512, rng.next() * 512, 60);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  }
  grain(ctx, 512, 512, 2600, 0.08, rng);
  return tex(c);
}

export function grassTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(11);
  ctx.fillStyle = '#3f6b32'; ctx.fillRect(0, 0, 512, 512);
  // large tonal patches (sun/drought stress) so lawns are never a flat green
  for (let i = 0; i < 26; i++) {
    const x = rng.next() * 512, y = rng.next() * 512, r = rng.range(30, 130);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dry = rng.next() > 0.55;
    g.addColorStop(0, dry ? 'rgba(150,150,72,0.30)' : 'rgba(96,158,74,0.30)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  // dirt showing through
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(${80 + rng.int(0, 30)},${58 + rng.int(0, 20)},36,${0.10 + rng.next() * 0.2})`;
    ctx.beginPath(); ctx.ellipse(rng.next() * 512, rng.next() * 512, rng.range(3, 16), rng.range(2, 9), rng.next() * 6, 0, 7); ctx.fill();
  }
  // blades, 3 passes for depth
  for (let pass = 0; pass < 3; pass++) {
    ctx.lineWidth = pass === 2 ? 1.4 : 1;
    for (let i = 0; i < 5200; i++) {
      const g = rng.next();
      ctx.strokeStyle = g > 0.72 ? '#74ad52' : g > 0.42 ? '#4d8238' : g > 0.16 ? '#356026' : '#8a9c4e';
      if (pass === 2 && g < 0.55) continue;
      const x = rng.next() * 512, y = rng.next() * 512;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rng.range(-2.5, 2.5), y - rng.range(3, 8)); ctx.stroke();
    }
  }
  grain(ctx, 512, 512, 2600, 0.07, rng);
  return tex(c, 12, 18);
}

export function asphaltTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(23);
  ctx.fillStyle = '#34343a'; ctx.fillRect(0, 0, 512, 512);
  // aggregate: individual stones catching light (big contributor to the normal map)
  for (let i = 0; i < 9000; i++) {
    const v = rng.next();
    ctx.fillStyle = v > 0.75 ? `rgba(190,192,196,${0.10 + rng.next() * 0.22})`
      : v > 0.4 ? `rgba(12,12,14,${0.15 + rng.next() * 0.25})` : `rgba(90,92,98,${0.08 + rng.next() * 0.16})`;
    ctx.beginPath(); ctx.arc(rng.next() * 512, rng.next() * 512, rng.range(0.6, 2.2), 0, 7); ctx.fill();
  }
  // darker tar patch repairs
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = `rgba(22,22,26,${0.35 + rng.next() * 0.3})`;
    ctx.beginPath(); ctx.ellipse(rng.next() * 512, rng.next() * 512, rng.range(28, 90), rng.range(20, 60), rng.next() * 6, 0, 7); ctx.fill();
  }
  grain(ctx, 512, 512, 6000, 0.10, rng);
  // cracks
  ctx.strokeStyle = 'rgba(15,15,15,0.7)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); let x = rng.next() * 512, y = rng.next() * 512; ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) { x += rng.range(-30, 30); y += rng.range(-30, 30); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // oil stains
  for (let i = 0; i < 5; i++) {
    const g = ctx.createRadialGradient(rng.next() * 512, rng.next() * 512, 2, rng.next() * 512, rng.next() * 512, 40);
    g.addColorStop(0, 'rgba(10,10,12,0.35)'); g.addColorStop(1, 'rgba(10,10,12,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  }
  return tex(c, 4, 30);
}

export function concreteTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(31);
  ctx.fillStyle = '#9c9c96'; ctx.fillRect(0, 0, 512, 512);
  // tonal blotches + weathering streaks
  for (let i = 0; i < 30; i++) {
    const x = rng.next() * 512, y = rng.next() * 512, r = rng.range(24, 110);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rng.next() > 0.5 ? 'rgba(120,120,116,0.22)' : 'rgba(196,196,190,0.20)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  // control joints (saw-cut lines) with dirt + moss
  for (const p of [170, 340]) {
    ctx.fillStyle = 'rgba(52,52,50,0.65)'; ctx.fillRect(0, p, 512, 3);
    ctx.fillStyle = 'rgba(96,104,66,0.30)'; ctx.fillRect(0, p + 3, 512, 2);
  }
  grain(ctx, 512, 512, 9000, 0.09, rng);
  ctx.strokeStyle = 'rgba(60,60,58,0.5)'; ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); let x = rng.next() * 512, y = rng.next() * 512; ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) { x += rng.range(-40, 40); y += rng.range(-40, 40); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  return tex(c);
}

export function roofTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(47);
  ctx.fillStyle = '#4a4a52'; ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 26) {
    for (let x = -16; x < 536; x += 34) {
      const j = rng.int(-14, 14);
      ctx.fillStyle = `rgba(${62 + j},${62 + j},${72 + j},0.95)`;
      ctx.fillRect(x + (y % 52 ? 0 : 17), y, 32, 24);
      ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(x + (y % 52 ? 0 : 17), y + 22, 32, 3); // tab shadow
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x + (y % 52 ? 0 : 17), y, 32, 2);
      for (let s2 = 0; s2 < 14; s2++) { // granule speckle
        ctx.fillStyle = `rgba(${rng.int(30, 160)},${rng.int(30, 160)},${rng.int(35, 170)},0.35)`;
        ctx.fillRect(x + (y % 52 ? 0 : 17) + rng.next() * 30, y + rng.next() * 22, 1.6, 1.6);
      }
    }
  }
  grain(ctx, 512, 512, 2500, 0.10, rng);
  return tex(c);
}

export function corrugatedTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 256); const rng = new RNG(53);
  ctx.fillStyle = '#8a8d90'; ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g; ctx.fillRect(x, 0, 16, 256);
  }
  for (let i = 0; i < 12; i++) { // rust
    ctx.fillStyle = `rgba(140,70,30,${0.15 + rng.next() * 0.3})`;
    ctx.beginPath(); ctx.ellipse(rng.next() * 512, rng.next() * 256, rng.range(4, 20), rng.range(3, 10), 0, 0, 7); ctx.fill();
  }
  return tex(c, 3, 2);
}

/** Can label atlas: 128 designs in a grid; instanced cans sample via UV offset per instance is complex,
 *  so we bake 8 representative labels into one texture and tint instances. Full per-design labels are
 *  used on the near-field detailed cans (see CanGeometry). */
export function canAtlasTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(1024, 1024);
  const cols = 8, rows = 16, cw = 1024 / cols, ch = 1024 / rows;
  for (let i = 0; i < CAN_DESIGNS.length; i++) {
    const d = CAN_DESIGNS[i];
    const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
    ctx.fillStyle = d.color; ctx.fillRect(x, y, cw, ch);
    ctx.fillStyle = d.accent; ctx.fillRect(x, y + ch * 0.35, cw, ch * 0.12);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.floor(cw * 0.14)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(d.brand.slice(0, 12), x + cw / 2, y + ch * 0.55);
    ctx.font = `${Math.floor(cw * 0.1)}px sans-serif`;
    ctx.fillText('330ml', x + cw / 2, y + ch * 0.75);
  }
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/**
 * One can's wrap-around skin: mostly bare aluminium with a printed band, so the
 * per-instance brand tint multiplies into a believable label.
 */
export function canSkinTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(256, 256); const rng = new RNG(71);
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, '#6e7378'); g.addColorStop(0.22, '#d9dee3'); g.addColorStop(0.42, '#f6f8fa');
  g.addColorStop(0.62, '#cbd1d6'); g.addColorStop(1, '#5d6266');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  // printed band
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(0, 78, 256, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(0, 132, 256, 12);
  // lid + base rims
  ctx.fillStyle = 'rgba(90,96,102,0.85)'; ctx.fillRect(0, 0, 256, 12);
  ctx.fillStyle = 'rgba(230,235,240,0.7)'; ctx.fillRect(0, 12, 256, 4);
  ctx.fillStyle = 'rgba(70,74,80,0.85)'; ctx.fillRect(0, 240, 256, 16);
  ctx.fillStyle = 'rgba(200,206,212,0.5)'; ctx.fillRect(0, 232, 256, 4);
  // scuffs + condensation rings give the derived normal map something to bite on
  for (let i = 0; i < 260; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + rng.next() * 0.16})`;
    ctx.lineWidth = rng.range(0.4, 1.2);
    const x = rng.next() * 256, y = rng.next() * 256;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rng.range(-14, 14), y + rng.range(-4, 4)); ctx.stroke();
  }
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = `rgba(40,44,48,${0.05 + rng.next() * 0.12})`;
    ctx.beginPath(); ctx.ellipse(rng.next() * 256, rng.next() * 256, rng.range(1, 5), rng.range(1, 3), 0, 0, 7); ctx.fill();
  }
  return tex(c);
}

/** Aggregate mountain surface texture: dense can pattern. */
/**
 * Round, soft-edged alpha sprite for every Points system (leaves, rain droplets, dust).
 * Without a map, THREE.PointsMaterial draws an axis-aligned *square* per point, so a mote a few
 * centimetres from the eye appeared as a hard coloured tile floating over the sky.
 */
export function softDot(inner = 0.0, mid = 0.55, size = 32): THREE.CanvasTexture {
  const [c, ctx] = canvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * inner * 0.5, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(mid, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function mountainTexture(rx = 1, ry = 1): THREE.CanvasTexture {
  const [c, ctx] = canvas(1024, 1024); const rng = new RNG(99);
  // Dark gaps between cans. A crushed heap is mostly shadow; if the base is light the whole
  // mountain reads as one pale blob once the texels fall below a pixel.
  ctx.fillStyle = '#2c2f33'; ctx.fillRect(0, 0, 1024, 1024);
  const silvers = ['#b9c0c6', '#a3aab1', '#8e959c', '#cbd2d8', '#7c838a'];
  // One tile covers ~5.5 m of pile, so a 60 px can is ~0.32 m on the ground: far larger than a
  // real can, but the pile is 12 m tall and viewed from 25 m+ — legibility beats literal scale,
  // and the instanced layer supplies the true-size cans when you walk up to it.
  for (let i = 0; i < 950; i++) {
    const x = rng.next() * 1024, y = rng.next() * 1024;
    const w = rng.range(40, 78), h = rng.range(52, 104);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rng.next() * Math.PI);
    // ~34% of the surface still shows a printed label
    if (rng.next() < 0.34) ctx.fillStyle = CAN_DESIGNS[Math.floor(rng.next() * CAN_DESIGNS.length)].color;
    else ctx.fillStyle = silvers[Math.floor(rng.next() * silvers.length)];
    ctx.fillRect(-w / 2, -h / 2, w, h);
    const gg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); // cylindrical shading
    gg.addColorStop(0, 'rgba(0,0,0,0.6)'); gg.addColorStop(0.4, 'rgba(255,255,255,0.30)');
    gg.addColorStop(0.6, 'rgba(255,255,255,0.06)'); gg.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = gg; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(-w / 2, -h / 2, w, h * 0.09); // rim
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-w / 2, h / 2 - h * 0.1, w, h * 0.1); // contact shade
    ctx.restore();
  }
  // Ambient darkening so the mass has depth when seen from a distance
  for (let i = 0; i < 240; i++) {
    const x = rng.next() * 1024, y = rng.next() * 1024, r = rng.range(28, 96);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,0.34)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  return tex(c, rx, ry);
}

/** The sign's exact wording — referenced by tests so a typo can never ship. */
export const STUDIO_SIGN = { name: 'Studio Javid', url: 'javiiid.ir', tagline: 'Every Can Counts' } as const;

/** Studio Javid vintage sign — physical 3D plaque texture (exact spelling: javiiid.ir). */
export function studioSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(1024, 512); const rng = new RNG(5);
  // weathered dark green metal
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#2e4a3a'); g.addColorStop(1, '#1e3328');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 10; ctx.strokeRect(24, 24, 976, 464);
  ctx.strokeStyle = 'rgba(212,175,55,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(44, 44, 936, 424);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5e6c4';
  ctx.font = 'bold 120px Georgia, serif';
  ctx.fillText(STUDIO_SIGN.name, 512, 210);
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillStyle = '#d4af37';
  ctx.fillText(STUDIO_SIGN.url, 512, 340);
  ctx.font = 'italic 40px Georgia, serif';
  ctx.fillStyle = '#f5e6c4';
  ctx.fillText(STUDIO_SIGN.tagline, 512, 420);
  // wear: scratches, rust, dust
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = `rgba(200,190,160,${0.05 + rng.next() * 0.12})`;
    ctx.lineWidth = rng.range(0.5, 2);
    ctx.beginPath(); const x = rng.next() * 1024, y = rng.next() * 512;
    ctx.moveTo(x, y); ctx.lineTo(x + rng.range(-60, 60), y + rng.range(-10, 10)); ctx.stroke();
  }
  for (let i = 0; i < 25; i++) {
    ctx.fillStyle = `rgba(140,70,30,${0.1 + rng.next() * 0.25})`;
    ctx.beginPath(); ctx.ellipse(rng.next() * 1024, rng.next() * 512, rng.range(3, 14), rng.range(2, 8), 0, 0, 7); ctx.fill();
  }
  grain(ctx, 1024, 512, 3000, 0.05, rng);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function shopBoardTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 640); const rng = new RNG(8);
  ctx.fillStyle = '#5a4230'; ctx.fillRect(0, 0, 512, 640);
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, 492, 620);
  ctx.textAlign = 'center'; ctx.fillStyle = '#f5e6c4';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('EQUIPMENT', 256, 110);
  ctx.fillText('SHOP', 256, 170);
  ctx.font = '36px Georgia, serif';
  ctx.fillText('Press E to open', 256, 260);
  ctx.font = '28px Georgia, serif';
  ctx.fillText('Bags · Vacuums', 256, 340);
  ctx.fillText('Conveyors · Crushers', 256, 390);
  grain(ctx, 512, 640, 2000, 0.06, rng);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
