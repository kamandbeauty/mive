import * as THREE from 'three';

// Deterministic PRNG so materials always look identical
export function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function toTex(c: HTMLCanvasElement, srgb = true, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export interface PBRPair { map: THREE.CanvasTexture; bump: THREE.CanvasTexture; }

/**
 * Thin Safavid bricks (about 24 x 7 cm) with fine mortar joints and low colour contrast,
 * so the wall reads as one warm surface from afar. One tile = 3m x 3m.
 */
export function makeBrickTextures(seed = 12): PBRPair {
  const S = 1024;
  const col = canvas(S, S), bmp = canvas(S, S);
  const ctx = col.getContext('2d')!, bctx = bmp.getContext('2d')!;
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#d6c6a6'; ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#777777'; bctx.fillRect(0, 0, S, S);

  const rows = 32, rh = S / rows, bw = S / 10, joint = 4.2;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * bw * 0.5;
    for (let i = -1; i <= 10; i++) {
      // seeded per wrapped column so the tile repeats seamlessly
      const k = mulberry32(seed + r * 101 + ((i + 10) % 10) * 7);
      ctx.fillStyle = `hsl(${29 + k() * 6}, ${38 + k() * 8}%, ${50 + k() * 11}%)`;
      const x = i * bw + offset, y = r * rh;
      ctx.fillRect(x + joint / 2, y + joint / 2, bw - joint, rh - joint);
      const g = Math.floor(160 + k() * 25);
      bctx.fillStyle = `rgb(${g},${g},${g})`;
      bctx.fillRect(x + joint / 2, y + joint / 2, bw - joint, rh - joint);
    }
  }
  // fine clay grain
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(80,50,25,0.11)' : 'rgba(255,238,205,0.11)';
    ctx.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  const map = toTex(col, true), bump = toTex(bmp, false);
  map.anisotropy = bump.anisotropy = 16;
  return { map, bump };
}

/**
 * Dressed ashlar stone blocks (سنگ تراشه کرم-خاکستری) used on towers, plinths & platforms.
 * One texture tile = 4m x 4m.
 */
export function makeStoneTextures(seed = 77): PBRPair {
  const S = 512;
  const col = canvas(S, S), bmp = canvas(S, S);
  const ctx = col.getContext('2d')!, bctx = bmp.getContext('2d')!;
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#958b7b'; ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#6a6a6a'; bctx.fillRect(0, 0, S, S);

  const rows = 9; // ~0.44m stone courses (matches n1 tower blocks)
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -45 + (rnd() - 0.5) * 20;
    while (x < S + 140) {
      const bw = 90 + rnd() * 65;
      const l = 60 + rnd() * 7;
      const warm = rnd() * 8;
      ctx.fillStyle = `hsl(${40 + warm}, ${9 + rnd() * 6}%, ${l}%)`;
      bctx.fillStyle = `rgb(${195 + rnd() * 40}, ${195 + rnd() * 40}, 200)`;
      const draw = (xx: number) => {
        const bx = xx + 1.4, by = r * rh + 1.4, w = bw - 2.8, h = rh - 2.8;
        ctx.fillRect(bx, by, w, h);
        bctx.fillRect(bx, by, w, h);
        // beveled stone rim like real ashlar
        ctx.strokeStyle = 'rgba(255,250,235,0.14)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx + 1, by + h - 1); ctx.lineTo(bx + 1, by + 1); ctx.lineTo(bx + w - 1, by + 1); ctx.stroke();
        ctx.strokeStyle = 'rgba(35,28,20,0.16)';
        ctx.beginPath(); ctx.moveTo(bx + w - 1, by + 1); ctx.lineTo(bx + w - 1, by + h - 1); ctx.lineTo(bx + 1, by + h - 1); ctx.stroke();
        for (let k = 0; k < 90; k++) {
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(40,35,30,0.08)' : 'rgba(255,255,240,0.10)';
          ctx.fillRect(bx + rnd() * w, by + rnd() * h, 2 + rnd() * 4, 2 + rnd() * 3);
        }
      };
      draw(x);
      // handle wrap-around blocks cleanly for seamless tiling
      if (x + bw > S) draw(x - S);
      if (x < 0) draw(x + S);
      x += bw;
    }
  }
  return { map: toTex(col, true), bump: toTex(bmp, false) };
}

/** Irregular polygonal flagstone paving (سنگ‌فرش نامنظم پیاده‌روهای زاینده‌رود) */
export function makePaverTextures(): PBRPair {
  const S = 512;
  const col = canvas(S, S), bmp = canvas(S, S);
  const ctx = col.getContext('2d')!, bctx = bmp.getContext('2d')!;
  const rnd = mulberry32(901);
  ctx.fillStyle = '#2b2926'; ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#404040'; bctx.fillRect(0, 0, S, S);
  const n = 9, step = S / n;
  // Build properly indexed grid
  const grid: { x: number; y: number }[][] = [];
  for (let y = 0; y <= n; y++) {
    grid[y] = [];
    for (let x = 0; x <= n; x++) {
      grid[y][x] = { x: x * step + ((x === 0 || x === n) ? 0 : (rnd() - 0.5) * step * 0.72), y: y * step + ((y === 0 || y === n) ? 0 : (rnd() - 0.5) * step * 0.72) };
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const poly = [grid[y][x], grid[y][x + 1], grid[y + 1][x + 1], grid[y + 1][x]];
      const l = 48 + rnd() * 18;
      ctx.fillStyle = `hsl(${36 + rnd() * 10}, ${6 + rnd() * 7}%, ${l}%)`;
      ctx.beginPath(); poly.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,18,15,0.55)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = `rgb(${170 + rnd() * 55},170,170)`;
      bctx.beginPath(); poly.forEach((p, i) => i === 0 ? bctx.moveTo(p.x, p.y) : bctx.lineTo(p.x, p.y)); bctx.closePath(); bctx.fill();
    }
  }
  return { map: toTex(col, true), bump: toTex(bmp, false) };
}

/** Asphalt road with lane markings (tile = along road X) */
export function makeRoadTexture(): THREE.CanvasTexture {
  const c = canvas(512, 128), ctx = c.getContext('2d')!;
  ctx.fillStyle = '#171b24'; ctx.fillRect(0, 0, 512, 128);
  const rnd = mulberry32(3);
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(rnd() * 512, rnd() * 128, 2, 2);
  }
  ctx.fillStyle = 'rgba(240,240,235,0.7)';
  for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 62, 34, 4);
  ctx.fillStyle = 'rgba(240,200,80,0.65)'; ctx.fillRect(0, 6, 512, 3); ctx.fillRect(0, 119, 512, 3);
  const t = toTex(c, true); t.repeat.set(20, 1); return t;
}

/**
 * Building facades with separated emissive map (ONLY windows glow, never walls!).
 */
export function makeFacadeMaterials(cityNight: { value: number } = { value: 1 }) {
  const palettes = ['#6c675e', '#7b6c58', '#5c5a55', '#867764', '#544e47', '#8a7a64'];
  const mats: THREE.MeshStandardMaterial[] = [];
  const seeds = [101, 202, 303, 404, 505, 606];
  seeds.forEach((seed, idx) => {
    const S = 256, H = 512;
    const col = canvas(S, H), emi = canvas(S, H);
    const ctx = col.getContext('2d')!, ectx = emi.getContext('2d')!;
    const rnd = mulberry32(seed);
    ctx.fillStyle = palettes[idx]; ctx.fillRect(0, 0, S, H);
    ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, S, H);
    // horizontal floor bands & subtle brick texture
    const floors = 12, fh = H / floors;
    for (let f = 0; f < floors; f++) {
      const isShop = f === 0 || f === 1;
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, f * fh, S, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, f * fh + 2, S, 2);
      for (let w = 0; w < 6; w++) {
        const wx = 10 + w * 41, wy = f * fh + 8, ww = isShop ? 32 : 24, wh = isShop ? fh - 10 : fh - 16;
        const lit = rnd() < (isShop ? 0.88 : 0.48);
        // window frame
        ctx.fillStyle = '#2c2926'; ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        if (lit) {
          const warm = rnd() < 0.78;
          const c = warm
            ? `rgb(${235 + Math.floor(rnd() * 20)}, ${165 + Math.floor(rnd() * 55)}, ${70 + Math.floor(rnd() * 50)})`
            : `rgb(${170 + Math.floor(rnd() * 40)}, ${205 + Math.floor(rnd() * 30)}, ${240})`;
          ctx.fillStyle = c; ctx.fillRect(wx, wy, ww, wh);
          ectx.fillStyle = c; ectx.fillRect(wx, wy, ww, wh);
          // curtain gradient (bright bottom / darker top)
          const g = ectx.createLinearGradient(0, wy, 0, wy + wh);
          g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ectx.fillStyle = g; ectx.fillRect(wx, wy, ww, wh);
        } else {
          ctx.fillStyle = '#121925'; ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = 'rgba(120,155,210,0.10)'; ctx.fillRect(wx, wy, ww * 0.4, wh);
        }
        // mullions & sill
        ctx.fillStyle = '#24211e';
        ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        if (!isShop) ctx.fillRect(wx, wy + wh * 0.45, ww, 2);
        ctx.fillStyle = 'rgba(230,225,210,0.25)'; ctx.fillRect(wx - 3, wy + wh, ww + 6, 3);
      }
    }
    const map = toTex(col, true), emap = toTex(emi, true);
    map.repeat.set(1, 1); emap.repeat.set(1, 1);
    const mat = new THREE.MeshStandardMaterial({
      map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 1.35, roughness: 0.88, metalness: 0.05,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uCityNight = cityNight;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uCityNight;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float winMask = smoothstep(0.10, 0.45, max(emissiveColor.r, max(emissiveColor.g, emissiveColor.b)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.068, 0.105), winMask * (1.0 - uCityNight));
          totalEmissiveRadiance *= uCityNight;
        `);
    };
    mats.push(mat);
  });
  return mats;
}

/**
 * Street-front elevation textures for the buildings lining Chaharbagh and the riverfront
 * roads — drawn like a real facade photo: ground-floor shopfronts with sign boards, stall
 * glass and doors, stone plinth, then three upper floors of regular windows (some lit, some
 * shuttered, some with a window AC unit) separated by floor bands and pilasters.
 * One texture spans one whole building front (~36m x ~13m), 3 colour variants.
 */
export function makeStreetFacadeMaterials(cityNight: { value: number } = { value: 1 }) {
  const variants = [
    { wall: '#8a7358', band: '#6e5a44', trim: '#cbb693', seed: 7101 },
    { wall: '#7d7468', band: '#5f574c', trim: '#b8ac98', seed: 7202 },
    { wall: '#a08b6d', band: '#82705a', trim: '#d3bf9f', seed: 7303 },
  ];
  const signColors = ['#274b52', '#5e2a2e', '#2c3a5e', '#4d3b26', '#31503a', '#3a3f4a'];
  const mats: THREE.MeshStandardMaterial[] = [];
  variants.forEach((v) => {
    const W = 1024, H = 512;
    const col = canvas(W, H), emi = canvas(W, H);
    const ctx = col.getContext('2d')!, ectx = emi.getContext('2d')!;
    const rnd = mulberry32(v.seed);
    ctx.fillStyle = v.wall; ctx.fillRect(0, 0, W, H);
    ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, W, H);
    // Brick/render grain
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,244,220,0.07)';
      ctx.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 5, 1 + rnd() * 2);
    }
    const groundTop = 340; // canvas y of shop-floor ceiling (from top); shoppers live below this line
    // Pilasters between window bays (8 bays) + floor bands
    for (let b = 0; b <= 8; b++) {
      ctx.fillStyle = 'rgba(0,0,0,0.13)'; ctx.fillRect(b * 128 - 4, 12, 8, groundTop - 12);
      ctx.fillStyle = 'rgba(255,240,210,0.08)'; ctx.fillRect(b * 128 + 4, 12, 3, groundTop - 12);
    }
    [14, 124, 234, groundTop].forEach(y => {
      ctx.fillStyle = v.band; ctx.fillRect(0, y - 3, W, 6);
      ctx.fillStyle = 'rgba(255,238,205,0.16)'; ctx.fillRect(0, y + 3, W, 2);
    });
    // Parapet band at the very top
    ctx.fillStyle = v.trim; ctx.fillRect(0, 0, W, 14);
    ctx.fillStyle = v.band; ctx.fillRect(0, 12, W, 5);
    // Upper-floor windows: 3 floors x 8 bays
    const floorTops = [14, 124, 234];
    floorTops.forEach((fy) => {
      for (let b = 0; b < 8; b++) {
        const wx = b * 128 + 37, wy = fy + 20, ww = 54, wh = 68;
        const lit = rnd() < 0.48;
        const warm = rnd() < 0.78;
        const glass = lit
          ? (warm ? `rgb(${232 + Math.floor(rnd() * 20)},${168 + Math.floor(rnd() * 45)},${82 + Math.floor(rnd() * 40)})`
            : `rgb(${165 + Math.floor(rnd() * 35)},${200 + Math.floor(rnd() * 30)},235)`)
          : '#16202e';
        // shutters on some windows
        if (rnd() < 0.22) {
          ctx.fillStyle = rnd() > 0.5 ? '#3d5a56' : '#5d4a33';
          ctx.fillRect(wx - 16, wy, 13, wh); ctx.fillRect(wx + ww + 3, wy, 13, wh);
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          for (let sLine = 4; sLine < wh; sLine += 7) {
            ctx.fillRect(wx - 16, wy + sLine, 13, 2); ctx.fillRect(wx + ww + 3, wy + sLine, 13, 2);
          }
        }
        ctx.fillStyle = '#2b2723'; ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
        ctx.fillStyle = glass; ctx.fillRect(wx, wy, ww, wh);
        if (lit) {
          ectx.fillStyle = glass; ectx.fillRect(wx, wy, ww, wh);
          const g = ectx.createLinearGradient(0, wy, 0, wy + wh);
          g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ectx.fillStyle = g; ectx.fillRect(wx, wy, ww, wh);
        } else {
          ctx.fillStyle = 'rgba(170,205,235,0.16)';
          ctx.fillRect(wx + 4, wy + 3, 10, wh - 6); // sky reflection streak
        }
        // mullions + sill
        ctx.fillStyle = '#26221e';
        ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        ctx.fillRect(wx, wy + wh * 0.45, ww, 2);
        ctx.fillStyle = v.trim; ctx.fillRect(wx - 5, wy + wh + 3, ww + 10, 5);
        // window AC unit under some windows
        if (rnd() < 0.18) {
          ctx.fillStyle = '#8b8f94'; ctx.fillRect(wx + 8, wy + wh + 9, 38, 20);
          ctx.fillStyle = '#3a3d40'; ctx.beginPath(); ctx.arc(wx + 27, wy + wh + 19, 7, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
    // Ground floor: 6 shopfronts (sign band + glass + stall shelves + door)
    ctx.fillStyle = '#4c4438'; ctx.fillRect(0, H - 18, W, 18); // stone plinth
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const sx = sIdx * 170 + 6, sw = 158;
      // sign board with pseudo-lettering bars
      ctx.fillStyle = signColors[Math.floor(rnd() * signColors.length)];
      ctx.fillRect(sx, groundTop + 6, sw, 30);
      ctx.strokeStyle = 'rgba(255,240,200,0.5)'; ctx.strokeRect(sx + 2, groundTop + 8, sw - 4, 26);
      ctx.fillStyle = 'rgba(255,244,214,0.92)';
      let lx = sx + 14;
      const words = 2 + Math.floor(rnd() * 3);
      for (let wI = 0; wI < words; wI++) {
        const wordW = 16 + rnd() * 30;
        ctx.fillRect(lx, groundTop + 17, wordW, 7);
        lx += wordW + 10;
        if (lx > sx + sw - 24) break;
      }
      ectx.fillStyle = 'rgba(255,214,140,0.35)'; ectx.fillRect(sx, groundTop + 6, sw, 30);
      // shop glass + interior
      const gy = groundTop + 42, gh = H - 18 - gy;
      ctx.fillStyle = '#241f1a'; ctx.fillRect(sx - 2, gy - 2, sw + 4, gh + 4);
      const litShop = rnd() < 0.88;
      ctx.fillStyle = litShop ? '#c98f4e' : '#5d6b74';
      ctx.fillRect(sx, gy, sw, gh);
      if (litShop) {
        ectx.fillStyle = '#ffb45e'; ectx.fillRect(sx, gy, sw, gh);
        ctx.fillStyle = 'rgba(70,42,20,0.85)';
        for (let sh = 0; sh < 3; sh++) ctx.fillRect(sx + 8, gy + 18 + sh * 26, sw - 16, 4); // shelves
        for (let it = 0; it < 7; it++) ctx.fillRect(sx + 12 + rnd() * (sw - 30), gy + 8 + rnd() * (gh - 24), 8 + rnd() * 12, 10 + rnd() * 12);
        ectx.fillStyle = 'rgba(120,60,20,0.5)';
        for (let sh = 0; sh < 3; sh++) ectx.fillRect(sx + 8, gy + 18 + sh * 26, sw - 16, 4);
      } else {
        ctx.fillStyle = 'rgba(190,220,240,0.22)'; ctx.fillRect(sx + 6, gy + 4, 18, gh - 8);
      }
      // pane mullions + door at one side
      ctx.fillStyle = '#1e1a16';
      [0.33, 0.66].forEach(f => ctx.fillRect(sx + sw * f, gy, 4, gh));
      const doorX = sx + (rnd() > 0.5 ? 6 : sw - 34);
      ctx.fillStyle = '#33291d'; ctx.fillRect(doorX, gy + 10, 28, gh - 10);
      ctx.fillStyle = '#c9a86a'; ctx.fillRect(doorX + 21, gy + gh * 0.55, 4, 3);
    }
    const map = toTex(col, true), emap = toTex(emi, true);
    const mat = new THREE.MeshStandardMaterial({
      map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.88, metalness: 0.03,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uCityNight = cityNight;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uCityNight;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float winMask = smoothstep(0.10, 0.45, max(emissiveColor.r, max(emissiveColor.g, emissiveColor.b)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.068, 0.105), winMask * (1.0 - uCityNight));
          totalEmissiveRadiance *= uCityNight;
        `);
    };
    mats.push(mat);
  });
  return mats;
}

/**
 * Emissive map for inner parapet wall visible inside the 99 small arches.
 * Drawn in EXACT 1:1 alignment with the 99 arch holes (local meters).
 */
export function makeAlcoveGlowTexture(L: number, yMin: number, yMax: number, centers: number[], halfW: number, sillY: number, springY: number, rise: number) {
  const W = 4096, H = 256;
  const c = canvas(W, H), ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);
  const tx = (x: number) => ((x + L / 2) / L) * W;
  const ty = (y: number) => ((yMax - y) / (yMax - yMin)) * H; // canvas y goes down

  centers.forEach((cx, idx) => {
    const cxp = tx(cx), wpx = (halfW * 2 / L) * W, hpx = (springY + rise - sillY) / (yMax - yMin) * H;
    const topY = ty(springY + rise), botY = ty(sillY), springPY = ty(springY);
    ctx.save();
    ctx.beginPath();
    // pointed arch silhouette matching geometry closely
    ctx.moveTo(cxp - wpx / 2, botY);
    ctx.lineTo(cxp - wpx / 2, springPY);
    ctx.quadraticCurveTo(cxp - wpx * 0.45, topY + hpx * 0.08, cxp, topY);
    ctx.quadraticCurveTo(cxp + wpx * 0.45, topY + hpx * 0.08, cxp + wpx / 2, springPY);
    ctx.lineTo(cxp + wpx / 2, botY);
    ctx.closePath();
    ctx.clip();
    const g = ctx.createRadialGradient(cxp, springPY - hpx * 0.15, 4, cxp, (botY + springPY) * 0.5, wpx * 1.35);
    g.addColorStop(0, '#ffb252');
    g.addColorStop(0.45, '#fa7418');
    g.addColorStop(1, '#b83808');
    ctx.fillStyle = g;
    ctx.fillRect(cxp - wpx, topY - 10, wpx * 2, hpx + 20);
    // occasional dark cross-doorway / window silhouette inside the alcove (like real photos!)
    if (idx % 4 === 1 || idx % 11 === 0) {
      const dw = wpx * 0.34, dh = hpx * 0.42;
      ctx.fillStyle = 'rgba(12, 5, 2, 0.92)';
      ctx.fillRect(cxp - dw / 2, botY - dh, dw, dh);
    }
    ctx.restore();
  });

  const t = toTex(c, true, false);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function makeGlowTexture(): THREE.CanvasTexture {
  const c = canvas(128, 128), ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,244,215,0.82)');
  g.addColorStop(0.45, 'rgba(255,215,150,0.22)');
  g.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return toTex(c, true, false);
}

export function makeSoftTexture(): THREE.CanvasTexture {
  const c = canvas(256, 128), ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 64, 0, 128, 64, 126);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.32)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 128);
  return toTex(c, true, false);
}

export function makeMoonTexture(): THREE.CanvasTexture {
  const c = canvas(512, 512), ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(210, 200, 15, 256, 256, 255);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.65, '#eef3ff'); g.addColorStop(0.95, '#c8d7f2'); g.addColorStop(1, '#b3c4e4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  const rnd = mulberry32(551);
  for (let i = 0; i < 140; i++) {
    const x = 80 + rnd() * 352, y = 80 + rnd() * 352, r = 4 + rnd() * rnd() * 48;
    const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
    cg.addColorStop(0, `rgba(135,152,185,${0.12 + rnd() * 0.18})`);
    cg.addColorStop(0.8, `rgba(135,152,185,${0.06 + rnd() * 0.08})`);
    cg.addColorStop(1, 'rgba(135,152,185,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  return toTex(c, true, false);
}

/** Turquoise Persian mosaic tile texture for domes */
export function makeTurquoiseTileTexture(): THREE.CanvasTexture {
  const S = 256, c = canvas(S, S), ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1f8f9e'; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(245,235,205,0.35)'; ctx.lineWidth = 2;
  for (let y = 0; y < S; y += 32) {
    for (let x = 0; x < S; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 16, y); ctx.lineTo(x + 32, y + 16); ctx.lineTo(x + 16, y + 32); ctx.lineTo(x, y + 16); ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = ((x + y) % 64 === 0) ? 'rgba(20,65,120,0.35)' : 'rgba(60,200,205,0.25)';
      ctx.fill();
    }
  }
  return toTex(c, true);
}

/**
 * High-resolution Safavid dome glazing inspired by Shah Mosque (Masjid-e Shah) in Isfahan:
 * turquoise ceramic tile grid overlaid with spiraling white & golden-yellow arabesque motifs
 * radiating seamlessly around the dome perimeter from collar (v=0) up to the apex sunburst (v=1).
 */
export function makeSafavidDomeTexture(): PBRPair {
  const W = 1024, H = 512;
  const col = canvas(W, H), bmp = canvas(W, H);
  const ctx = col.getContext('2d')!, bctx = bmp.getContext('2d')!;

  // Vertical turquoise ceramic glaze gradient (richer deep turquoise near base, luminous cyan higher up)
  const bg = ctx.createLinearGradient(0, H, 0, 0);
  bg.addColorStop(0, '#0f738a');
  bg.addColorStop(0.18, '#1797ab');
  bg.addColorStop(0.65, '#19a9ba');
  bg.addColorStop(1, '#1f9bb0');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#909090'; bctx.fillRect(0, 0, W, H);

  // Subtle fine glazed tile grid for ceramic authenticity
  ctx.strokeStyle = 'rgba(7, 58, 72, 0.25)'; ctx.lineWidth = 1;
  bctx.strokeStyle = '#555555'; bctx.lineWidth = 1;
  for (let y = 0; y < H; y += 8) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(W, y); bctx.stroke();
  }
  for (let x = 0; x < W; x += 12) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }

  // Deep lapis border band along base collar (v near 0 -> canvas y near H)
  ctx.fillStyle = '#123a85'; ctx.fillRect(0, H - 24, W, 24);
  ctx.fillStyle = '#f2cc3a'; ctx.fillRect(0, H - 28, W, 4);
  ctx.fillStyle = '#f5f2e6'; ctx.fillRect(0, H - 31, W, 2);

  // Repeat 16 symmetrical eslimi/arabesque spiral panels seamlessly across width W
  const petals = 16;
  const pw = W / petals;

  for (let i = 0; i < petals; i++) {
    const cx = (i + 0.5) * pw;
    const drawMotif = (offsetX: number) => {
      const mx = cx + offsetX;
      // Main sweeping cobalt-outlined S-scroll vine pair climbing toward the apex
      ctx.save();
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(mx, H - 32);
        ctx.bezierCurveTo(mx + dir * pw * 0.48, H * 0.78, mx + dir * pw * 0.54, H * 0.52, mx, H * 0.34);
        ctx.bezierCurveTo(mx - dir * pw * 0.36, H * 0.21, mx + dir * pw * 0.28, H * 0.11, mx, 24);
        ctx.strokeStyle = '#0f2f6d'; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = '#f6f2e2'; ctx.lineWidth = 3.2; ctx.stroke();

        // Mirror curve in bump
        bctx.beginPath();
        bctx.moveTo(mx, H - 32);
        bctx.bezierCurveTo(mx + dir * pw * 0.48, H * 0.78, mx + dir * pw * 0.54, H * 0.52, mx, H * 0.34);
        bctx.bezierCurveTo(mx - dir * pw * 0.36, H * 0.21, mx + dir * pw * 0.28, H * 0.11, mx, 24);
        bctx.strokeStyle = '#d4d4d4'; bctx.lineWidth = 4; bctx.stroke();

        // Golden interlaced secondary scroll tendrils
        ctx.beginPath();
        ctx.moveTo(mx + dir * pw * 0.25, H - 34);
        ctx.quadraticCurveTo(mx - dir * pw * 0.15, H * 0.74, mx + dir * pw * 0.3, H * 0.58);
        ctx.quadraticCurveTo(mx + dir * pw * 0.42, H * 0.46, mx + dir * pw * 0.1, H * 0.32);
        ctx.strokeStyle = '#0f2f6d'; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = '#f2cc3a'; ctx.lineWidth = 2.6; ctx.stroke();

        // Small golden floral leaf/blossom medallions along the ribs
        const nodes: [number, number, number][] = [
          [mx + dir * pw * 0.28, H * 0.80, 6.5],
          [mx + dir * pw * 0.34, H * 0.58, 5.5],
          [mx + dir * pw * 0.18, H * 0.40, 4.5],
          [mx + dir * pw * 0.12, H * 0.22, 3.6],
        ];
        nodes.forEach(([nx, ny, nr]) => {
          ctx.fillStyle = '#0f2f6d';
          ctx.beginPath(); ctx.arc(nx, ny, nr + 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f2c938';
          ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff9df';
          ctx.beginPath(); ctx.arc(nx, ny, nr * 0.42, 0, Math.PI * 2); ctx.fill();
        });
      }

      // Bold golden shamseh / tulip-palmette anchors along the base frieze
      ctx.fillStyle = '#0f2f6d';
      ctx.beginPath();
      ctx.moveTo(mx, H - 80); ctx.quadraticCurveTo(mx + 22, H - 56, mx + 12, H - 30);
      ctx.lineTo(mx - 12, H - 30); ctx.quadraticCurveTo(mx - 22, H - 56, mx, H - 80);
      ctx.fill();
      ctx.fillStyle = '#f2cc3a';
      ctx.beginPath();
      ctx.moveTo(mx, H - 72); ctx.quadraticCurveTo(mx + 15, H - 52, mx + 8, H - 32);
      ctx.lineTo(mx - 8, H - 32); ctx.quadraticCurveTo(mx - 15, H - 52, mx, H - 72);
      ctx.fill();
      ctx.fillStyle = '#f5f1e4';
      ctx.beginPath(); ctx.arc(mx, H - 48, 4, 0, Math.PI * 2); ctx.fill();

      // Secondary diamond rosette at mid height
      const my = H * 0.65;
      ctx.fillStyle = '#0f2f6d';
      ctx.beginPath();
      ctx.moveTo(mx, my - 16); ctx.lineTo(mx + 13, my); ctx.lineTo(mx, my + 16); ctx.lineTo(mx - 13, my); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#20b6c4';
      ctx.beginPath();
      ctx.moveTo(mx, my - 11); ctx.lineTo(mx + 8.5, my); ctx.lineTo(mx, my + 11); ctx.lineTo(mx - 8.5, my); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2cc3a';
      ctx.beginPath(); ctx.arc(mx, my, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    drawMotif(0);
    if (i === 0) drawMotif(W);
    if (i === petals - 1) drawMotif(-W);
  }

  // Sunburst golden collar at apex
  ctx.fillStyle = '#123a85'; ctx.fillRect(0, 0, W, 28);
  ctx.fillStyle = '#f2cc3a'; ctx.fillRect(0, 24, W, 8);
  for (let i = 0; i < petals * 2; i++) {
    const sx = (i + 0.5) * (W / (petals * 2));
    ctx.fillStyle = i % 2 === 0 ? '#f2cc3a' : '#f7f3e4';
    ctx.beginPath();
    ctx.moveTo(sx - 10, 28); ctx.lineTo(sx, 50); ctx.lineTo(sx + 10, 28); ctx.closePath(); ctx.fill();
  }

  const map = toTex(col, true, true);
  map.wrapT = THREE.ClampToEdgeWrapping;
  const bump = toTex(bmp, false, true);
  bump.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bump };
}

/**
 * Drum texture for Shah Mosque dome: deep cobalt lapis calligraphic frieze (upper band),
 * alternating framed inscription cartouches and warm-lit pierced lattice windows.
 */
export function makeDomeDrumTexture(): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const W = 1024, H = 256;
  const col = canvas(W, H), emi = canvas(W, H);
  const ctx = col.getContext('2d')!, ectx = emi.getContext('2d')!;

  ctx.fillStyle = '#153b82'; ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, W, H);

  // Turquoise & gold divider bands
  const band = (y: number, h: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(0, y, W, h); };
  band(0, 10, '#f2cc3a');
  band(10, 6, '#1ba2b2');
  band(16, 48, '#0f3074'); // upper Thuluth inscription ribbon
  band(64, 6, '#f6f2e2');
  band(70, 8, '#179ab0');
  band(78, 128, '#154491'); // main window & cartouche register
  band(206, 8, '#179ab0');
  band(214, 6, '#f2cc3a');
  band(220, 36, '#1c6c82'); // lower geometric border above 16-sided brick base

  // Stylized white calligraphic stroke ribbon across upper frieze (authentic silhouette!)
  const rnd = mulberry32(414);
  ctx.strokeStyle = '#f8f5ea'; ctx.fillStyle = '#f8f5ea';
  for (let x = 6; x < W; x += 9) {
    // tall alif/lam stems
    if (rnd() > 0.45) {
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x, 22 + rnd() * 6); ctx.lineTo(x + (rnd() - 0.5) * 2, 54); ctx.stroke();
    }
    // horizontal sweeping baseline strokes
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 3, 46 + (rnd() - 0.5) * 12);
    ctx.quadraticCurveTo(x + 2, 56 - rnd() * 14, x + 7, 42 + (rnd() - 0.5) * 12);
    ctx.stroke();
    if (rnd() > 0.65) {
      ctx.beginPath(); ctx.arc(x + 2, 26 + rnd() * 12, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 8 bays alternating between framed calligraphic cartouche and pierced glowing arched lattice window
  const bays = 8;
  const bw = W / bays;
  for (let i = 0; i < bays; i++) {
    const bx = i * bw;
    // Window opening centered at bx + bw*0.26
    const wx = bx + bw * 0.25, ww = bw * 0.34, wyTop = 94, wyBot = 192;
    // Pointed arch frame
    ctx.strokeStyle = '#f2cc3a'; ctx.lineWidth = 3;
    ctx.fillStyle = '#18130d';
    const drawArch = (target: CanvasRenderingContext2D, fill: string, shrink = 0) => {
      target.fillStyle = fill;
      target.beginPath();
      target.moveTo(wx - ww / 2 + shrink, wyBot - shrink);
      target.lineTo(wx - ww / 2 + shrink, 134);
      target.quadraticCurveTo(wx - ww * 0.42 + shrink, 106 + shrink, wx, wyTop + shrink);
      target.quadraticCurveTo(wx + ww * 0.42 - shrink, 106 + shrink, wx + ww / 2 - shrink, 134);
      target.lineTo(wx + ww / 2 - shrink, wyBot - shrink);
      target.closePath(); target.fill();
    };
    drawArch(ctx, '#0c1c36', -5);
    drawArch(ctx, '#ffb85a', 0);
    drawArch(ectx, '#ffaa44', 0);

    // Intricate turquoise-cobalt moarraq latticework silhouette across window
    ctx.strokeStyle = '#125a72'; ectx.strokeStyle = '#090909';
    ctx.lineWidth = 3.2; ectx.lineWidth = 3.2;
    for (let lx = wx - ww / 2; lx <= wx + ww / 2; lx += 9) {
      for (const target of [ctx, ectx]) {
        target.beginPath(); target.moveTo(lx, wyTop); target.lineTo(lx + 18, wyBot); target.stroke();
        target.beginPath(); target.moveTo(lx + 18, wyTop); target.lineTo(lx, wyBot); target.stroke();
      }
    }
    // Re-stroke golden border cleanly
    ctx.strokeStyle = '#f6e8b8'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(wx - ww / 2, wyBot); ctx.lineTo(wx - ww / 2, 134);
    ctx.quadraticCurveTo(wx - ww * 0.42, 106, wx, wyTop);
    ctx.quadraticCurveTo(wx + ww * 0.42, 106, wx + ww / 2, 134);
    ctx.lineTo(wx + ww / 2, wyBot); ctx.closePath(); ctx.stroke();

    // Cartouche inscription panel beside window
    const cx = bx + bw * 0.52, cw = bw * 0.42, cy = 96, ch = 96;
    ctx.fillStyle = '#0f3074'; ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#6fe0eb'; ctx.lineWidth = 2.5; ctx.strokeRect(cx + 2, cy + 2, cw - 4, ch - 4);
    ctx.strokeStyle = '#f2cc3a'; ctx.lineWidth = 1.4; ctx.strokeRect(cx + 6, cy + 6, cw - 12, ch - 12);
    // Decorative inscription glyphs inside cartouche
    ctx.strokeStyle = '#f8f5ea'; ctx.lineWidth = 1.8;
    for (let row = 0; row < 2; row++) {
      const ry = cy + 32 + row * 38;
      for (let gx = cx + 12; gx < cx + cw - 12; gx += 7) {
        if (rnd() > 0.4) { ctx.beginPath(); ctx.moveTo(gx, ry - 14); ctx.lineTo(gx, ry + 6); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(gx - 2, ry + (rnd() - 0.5) * 6); ctx.lineTo(gx + 5, ry + (rnd() - 0.5) * 6); ctx.stroke();
      }
    }
  }

  // Lower geometric turquoise-gold tile lozenges
  for (let x = 0; x < W; x += 24) {
    ctx.fillStyle = '#f2cc3a';
    ctx.beginPath();
    ctx.moveTo(x + 12, 224); ctx.lineTo(x + 21, 238); ctx.lineTo(x + 12, 252); ctx.lineTo(x + 3, 238); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#123a85';
    ctx.beginPath(); ctx.arc(x + 12, 238, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  const map = toTex(col, true, true);
  const emissiveMap = toTex(emi, true, true);
  return { map, emissiveMap };
}

/** Banna'i diamond geometric tile texture for Safavid minaret shafts */
export function makeMinaretTileTexture(): THREE.CanvasTexture {
  const S = 256, c = canvas(S, S), ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1f95a6'; ctx.fillRect(0, 0, S, S);
  const step = 32;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      ctx.strokeStyle = '#f2e8cf'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + step / 2, y); ctx.lineTo(x + step, y + step / 2);
      ctx.lineTo(x + step / 2, y + step); ctx.lineTo(x, y + step / 2); ctx.closePath();
      ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#113a84' : '#26afc0';
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2cc3a';
      ctx.beginPath(); ctx.arc(x + step / 2, y + step / 2, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  const t = toTex(c, true, true);
  t.repeat.set(2, 6);
  return t;
}

/** Layered sculpted feather texture for swan pedal boat wings */
export function makeSwanWingTexture(accentHex = '#ffffff'): THREE.CanvasTexture {
  const W = 512, H = 256;
  const c = canvas(W, H), ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#fcfdff');
  grad.addColorStop(0.55, '#eef3f8');
  grad.addColorStop(1, accentHex === '#ffffff' ? '#dde5ee' : accentHex);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  // Scalloped feather rows sweeping back toward the wingtip
  for (let row = 0; row < 4; row++) {
    const y = 40 + row * 48;
    const count = 6 - row * 0.5;
    for (let i = 0; i < count; i++) {
      const fx = 55 + i * 76 + row * 22;
      ctx.beginPath();
      ctx.ellipse(fx, y, 48, 22, -0.22, 0, Math.PI * 2);
      ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(225,235,245,0.5)';
      ctx.fill();
      ctx.strokeStyle = accentHex === '#ffffff' ? 'rgba(130,150,175,0.42)' : 'rgba(20,50,65,0.35)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
  }
  return toTex(c, true, false);
}
