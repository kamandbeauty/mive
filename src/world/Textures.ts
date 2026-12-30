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
  }
  grain(ctx, 512, 512, 2500, 0.08, rng);
  return tex(c);
}

export function sidingTexture(color = '#c9b8a3'): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(7);
  ctx.fillStyle = color; ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, y, 512, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, y + 4, 512, 3);
  }
  grain(ctx, 512, 512, 1800, 0.06, rng);
  return tex(c);
}

export function grassTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(11);
  ctx.fillStyle = '#4a7c3a'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const g = rng.next();
    ctx.strokeStyle = g > 0.6 ? '#5d9b4a' : g > 0.3 ? '#3d6b30' : '#6b8f3f';
    ctx.lineWidth = 1;
    const x = rng.next() * 512, y = rng.next() * 512;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + rng.range(-2, 2), y - rng.range(2, 6)); ctx.stroke();
  }
  return tex(c, 10, 15);
}

export function asphaltTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(512, 512); const rng = new RNG(23);
  ctx.fillStyle = '#3a3a3c'; ctx.fillRect(0, 0, 512, 512);
  grain(ctx, 512, 512, 12000, 0.12, rng);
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
  ctx.fillStyle = '#9a9a94'; ctx.fillRect(0, 0, 512, 512);
  grain(ctx, 512, 512, 6000, 0.07, rng);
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
  for (let y = 0; y < 512; y += 24) {
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = `rgba(${50 + rng.int(0, 30)},${50 + rng.int(0, 30)},${60 + rng.int(0, 30)},0.9)`;
      ctx.fillRect(x + (y % 48 ? 0 : 16), y, 30, 22);
    }
  }
  grain(ctx, 512, 512, 1500, 0.08, rng);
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

/** Aggregate mountain surface texture: dense can pattern. */
export function mountainTexture(): THREE.CanvasTexture {
  const [c, ctx] = canvas(1024, 1024); const rng = new RNG(99);
  // Dull aluminium base: a crushed pile is mostly bare metal + shadow, not confetti.
  ctx.fillStyle = '#4c5054'; ctx.fillRect(0, 0, 1024, 1024);
  const silvers = ['#c9ced2', '#b6bcc2', '#a7adb3', '#d7dce0', '#8f959b'];
  for (let i = 0; i < 6200; i++) {
    const x = rng.next() * 1024, y = rng.next() * 1024, w = rng.range(12, 20), h = rng.range(16, 30);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rng.next() * Math.PI);
    // ~22% of the pile still shows a printed label, the rest is raw aluminium
    if (rng.next() < 0.22) ctx.fillStyle = CAN_DESIGNS[Math.floor(rng.next() * CAN_DESIGNS.length)].color;
    else ctx.fillStyle = silvers[Math.floor(rng.next() * silvers.length)];
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(-w / 2, -h / 2, w, 2.5); // rim highlight
    ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.fillRect(-w / 2, h / 2 - 3, w, 3);       // shadow
    ctx.restore();
  }
  // Ambient darkening so the mass has depth when seen from a distance
  for (let i = 0; i < 900; i++) {
    const x = rng.next() * 1024, y = rng.next() * 1024, r = rng.range(6, 26);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,0.30)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const t = tex(c, 9, 13);
  t.anisotropy = 4;
  return t;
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
