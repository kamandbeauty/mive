import * as THREE from 'three';
import { makeBrickTextures, makeStoneTextures, makePaverTextures, makeAlcoveGlowTexture } from './textures';
import { addBridgeOrnaments } from './ornaments';

export interface BridgeHandle {
  group: THREE.Group;
  setGlow: (level: number) => void;
  dims: { L: number; deckY: number; galleryInnerZ: number; galleryOuterZ: number; roadHalfW: number; smallCenters: number[]; smallSill: number; galleryStepY: number; slabY: number; pierCenters: number[] };
}

const TILE = 4; // brick/stone/paver texture tile size in meters

/** Exact two-centered Persian pointed arch curve: array of (x,y) from (-halfW,ySpring) over apex (0,ySpring+rise) to (halfW,ySpring) */
function archCurvePoints(halfW: number, ySpring: number, rise: number, seg = 12): THREE.Vector2[] {
  const c = Math.max(0, (rise * rise - halfW * halfW) / (2 * halfW));
  const R = halfW + c;
  const thMax = Math.acos(Math.min(1, Math.max(-1, c / R)));
  const pts: THREE.Vector2[] = [];
  // Left half (center at +c): angle t from PI down to PI - thMax
  for (let i = 0; i <= seg; i++) {
    const t = Math.PI - (i / seg) * thMax;
    pts.push(new THREE.Vector2(c + R * Math.cos(t), ySpring + R * Math.sin(t)));
  }
  // Right half (center at -c): angle t from thMax down to 0
  for (let i = 1; i <= seg; i++) {
    const t = thMax * (1 - i / seg);
    pts.push(new THREE.Vector2(-c + R * Math.cos(t), ySpring + R * Math.sin(t)));
  }
  return pts;
}

/** Closed hole Path (from bottom-left around arch back to bottom-right) */
function holePath(cx: number, halfW: number, yBottom: number, ySpring: number, rise: number): THREE.Path {
  const curve = archCurvePoints(halfW, ySpring, rise);
  const p = new THREE.Path();
  p.moveTo(cx - halfW, yBottom);
  p.lineTo(cx - halfW, ySpring);
  curve.forEach(v => p.lineTo(cx + v.x, v.y));
  p.lineTo(cx + halfW, yBottom);
  p.closePath();
  return p;
}

/**
 * Re-maps the inner faces of the arch openings (ExtrudeGeometry side group) so brick
 * courses follow the vault: u = depth, v = distance climbed along the arch.
 */
function vaultUVs(g: THREE.BufferGeometry, pitch: number) {
  const pos = g.attributes.position, uv = g.attributes.uv, nor = g.attributes.normal;
  g.groups.filter(gr => gr.materialIndex === 1).forEach(gr => {
    for (let i = gr.start; i < gr.start + gr.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (Math.abs(x) > 147.45) uv.setXY(i, z, y);                 // bridge end faces
      else if (Math.abs(nor.getY(i)) > 0.999) uv.setXY(i, x, z);   // flat top / bottom
      else uv.setXY(i, z, y + Math.abs(x - Math.round(x / pitch) * pitch));
    }
  });
  uv.needsUpdate = true;
  return g;
}

/** Voussoir brickwork: bricks radiate from the arch centres, like the real arches */
function archRingGeo(halfW: number, ySpring: number, rise: number, bandW: number, depth: number): THREE.BufferGeometry {
  const scale = (halfW + bandW) / halfW;
  const inner = archCurvePoints(halfW, ySpring, rise, 12); // (-halfW,ySpring)..apex..(halfW,ySpring)
  const yB = -0.04;
  const shapePts: THREE.Vector2[] = [];
  // outer: right bottom -> right spring -> over apex (reversed inner) -> left spring -> left bottom
  shapePts.push(new THREE.Vector2(halfW * scale, yB), new THREE.Vector2(halfW * scale, ySpring));
  for (let i = inner.length - 1; i >= 0; i--) {
    const p = inner[i];
    shapePts.push(new THREE.Vector2(p.x * scale, ySpring + (p.y - ySpring) * scale));
  }
  shapePts.push(new THREE.Vector2(-halfW * scale, yB));
  // inner back from left bottom up over apex to right bottom
  shapePts.push(new THREE.Vector2(-halfW, yB));
  inner.forEach(p => shapePts.push(new THREE.Vector2(p.x, p.y)));
  shapePts.push(new THREE.Vector2(halfW, yB));
  const s = new THREE.Shape(shapePts);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  const c = Math.max(0, (rise * rise - halfW * halfW) / (2 * halfW)), R = halfW + c;
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    if (y <= ySpring) uv.setXY(i, Math.abs(x) - halfW, y);
    else {
      const ax = Math.abs(x) + c, dy = y - ySpring;
      uv.setXY(i, Math.hypot(ax, dy) - R, ySpring + Math.atan2(dy, ax) * R);
    }
  }
  return g;
}

function uvMetersBox(geo: THREE.BoxGeometry, w: number, h: number, d: number) {
  const uv = geo.attributes.uv;
  const sizes: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [fw, fh] = sizes[f];
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * fw, uv.getY(i) * fh);
    }
  }
  return geo;
}

function mBox(w: number, h: number, d: number) {
  return uvMetersBox(new THREE.BoxGeometry(w, h, d), w, h, d);
}

function mCyl(rt: number, rb: number, h: number, segs = 32) {
  const g = new THREE.CylinderGeometry(rt, rb, h, segs, 1);
  const circ = Math.PI * (rt + rb);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ, uv.getY(i) * h);
  return g;
}

function extrudeMeters(shape: THREE.Shape, depth: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
  g.translate(0, 0, -depth / 2);
  return g; // default ExtrudeGeometry UVs are already in shape meters!
}

function setTile(pair: { map: THREE.Texture; bump: THREE.Texture }, tile = TILE) {
  pair.map.repeat.set(1 / tile, 1 / tile);
  pair.bump.repeat.set(1 / tile, 1 / tile);
}

export function buildBridge(): BridgeHandle {
  const group = new THREE.Group();
  group.name = 'SiOSEPOL';

  const bP = makeBrickTextures(12); setTile(bP, 3);
  const sP = makeStoneTextures(77); setTile(sP);
  const pP = makePaverTextures(); setTile(pP);

  const brickMat = new THREE.MeshStandardMaterial({
    map: bP.map, bumpMap: bP.bump, bumpScale: 0.5, roughness: 0.92, metalness: 0, color: 0xdccfc0,
  });
  const uBridgeGlow = { value: 0 };
  const vaultMat = new THREE.MeshStandardMaterial({
    map: bP.map, bumpMap: bP.bump, bumpScale: 0.16, roughness: 0.88, color: 0xe8c89c,
    emissive: new THREE.Color(0xffffff), emissiveIntensity: 1,
  });
  vaultMat.onBeforeCompile = (sh) => {
    sh.uniforms.uBridgeGlow = uBridgeGlow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocalP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBridgeGlow; varying vec3 vLocalP;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float hh = clamp((vLocalP.y - 1.2) / 6.5, 0.0, 1.0);
        float topBias = mix(0.22, 1.35, pow(hh, 1.15));
        float bvar = clamp(pow(diffuseColor.r * 2.7, 1.5), 0.25, 1.35);
        float depthFade = 1.0 - 0.28 * abs(vLocalP.z) / 7.375;
        totalEmissiveRadiance = vec3(1.0, 0.19, 0.015) * uBridgeGlow * topBias * bvar * depthFade;
      `);
  };
  const stoneMat = new THREE.MeshStandardMaterial({
    map: sP.map, bumpMap: sP.bump, bumpScale: 0.13, roughness: 0.88, metalness: 0.02, color: 0xe8dec9,
  });
  const paverMat = new THREE.MeshStandardMaterial({
    map: pP.map, bumpMap: pP.bump, bumpScale: 0.12, roughness: 0.9, color: 0xdad2c4,
  });
  // Large-scale weathering in bridge space: hides texture repetition and darkens the damp base
  brickMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAge;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 ageP = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          ageP = instanceMatrix * ageP;
        #endif
        vAge = ageP.xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAge;
        float aH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float aN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(aH(i), aH(i+vec2(1,0)), f.x), mix(aH(i+vec2(0,1)), aH(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float age = aN(vAge.xy * 0.33) * 0.6 + aN(vAge.xy * 1.4) * 0.4;
        float streak = aN(vec2(vAge.x * 2.2, vAge.y * 0.18));
        diffuseColor.rgb *= 0.8 + 0.34 * age;
        diffuseColor.rgb *= 1.0 - 0.14 * smoothstep(0.55, 0.9, streak);
        diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.2, 3.2, vAge.y));`);
  };
  const voussoirMat = brickMat.clone();
  voussoirMat.onBeforeCompile = brickMat.onBeforeCompile;
  voussoirMat.color.setHex(0xd2bea6);
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb49e80, roughness: 0.9 });
  const darkWindowMat = new THREE.MeshStandardMaterial({ color: 0x0d1117, roughness: 0.5, metalness: 0.3 });
  // Recessed pier/tower windows: dark by day, warm lamplit glow when bridge lights are on
  const litWindowMat = new THREE.MeshStandardMaterial({
    color: 0x2a1e10, roughness: 0.6, metalness: 0.1,
    emissive: new THREE.Color(0xff9a3d), emissiveIntensity: 0,
  });
  const frameWoodMat = new THREE.MeshStandardMaterial({ color: 0x4c3a27, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x282b30, roughness: 0.5, metalness: 0.7 });

  const L = 295, halfL = L / 2, W = 14.75, halfW = W / 2;
  const N = 33, pitch = 8.85, archHalf = 2.78; // 5.56m spans, 3.29m piers — real proportions!
  const m4 = new THREE.Matrix4();

  // ------------------------------------------------------------------
  // 1. LOWER STORY: 33 pointed vaults
  // ------------------------------------------------------------------
  const lowShape = new THREE.Shape();
  lowShape.moveTo(-halfL, -1.4); lowShape.lineTo(halfL, -1.4); lowShape.lineTo(halfL, 8.6); lowShape.lineTo(-halfL, 8.6); lowShape.closePath();
  const lowerCenters: number[] = [];
  for (let i = 0; i < N; i++) {
    const cx = (i - 16) * pitch;
    lowerCenters.push(cx);
    lowShape.holes.push(holePath(cx, archHalf, -0.6, 3.45, 4.15)); // apex 7.60m above water
  }
  const lowGeo = vaultUVs(extrudeMeters(lowShape, W), pitch);
  const lowBody = new THREE.Mesh(lowGeo, [brickMat, vaultMat]);
  lowBody.castShadow = true; lowBody.receiveShadow = true;
  group.add(lowBody);

  const lowRingGeo = archRingGeo(archHalf, 3.45, 4.15, 0.48, 0.16);
  const lowRingInst = new THREE.InstancedMesh(lowRingGeo, voussoirMat, N * 2);
  let ri = 0;
  lowerCenters.forEach(cx => [1, -1].forEach(s => {
    m4.makeTranslation(cx, 0, s * (halfW + 0.03));
    lowRingInst.setMatrixAt(ri++, m4);
  }));
  lowRingInst.castShadow = true; lowRingInst.receiveShadow = true;
  group.add(lowRingInst);

  // Pier pilasters (rectangular brick frames enclosing lower arches)
  const pierCenters: number[] = [];
  for (let m = -16; m <= 15; m++) pierCenters.push((m + 0.5) * pitch);
  const allPierPos = [-halfL + 1.56, ...pierCenters, halfL - 1.56]; // 34 pier lines

  const pilGeo = mBox(0.55, 6.95, 0.18);
  const pilInst = new THREE.InstancedMesh(pilGeo, brickMat, allPierPos.length * 2);
  let pi = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    m4.makeTranslation(xp, 1.45 + 3.475, s * (halfW + 0.09));
    pilInst.setMatrixAt(pi++, m4);
  }));
  pilInst.castShadow = true; pilInst.receiveShadow = true;
  group.add(pilInst);

  [1, -1].forEach(s => {
    const band = new THREE.Mesh(mBox(L, 0.28, 0.22), brickMat);
    band.position.set(0, 8.44, s * (halfW + 0.11));
    group.add(band);
  });

  // ------------------------------------------------------------------
  // 2. Stone plinths, platforms, steps & upstream cutwaters (سه‌سگ)
  // ------------------------------------------------------------------
  const plinthGeo = mBox(3.7, 2.6, 3.4), slabGeo = mBox(4.5, 0.28, 4.4), stepGeo = mBox(4.2, 0.24, 0.85);
  const plinthInst = new THREE.InstancedMesh(plinthGeo, stoneMat, allPierPos.length * 2);
  const slabInst = new THREE.InstancedMesh(slabGeo, stoneMat, allPierPos.length * 2);
  const stepInst = new THREE.InstancedMesh(stepGeo, stoneMat, allPierPos.length * 2);
  let sl = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    m4.makeTranslation(xp, 0.05, s * (halfW + 0.9)); plinthInst.setMatrixAt(sl, m4);
    m4.makeTranslation(xp, 1.34, s * (halfW + 1.15)); slabInst.setMatrixAt(sl, m4);
    m4.makeTranslation(xp, 1.06, s * (halfW + 3.0)); stepInst.setMatrixAt(sl, m4);
    sl++;
  }));
  [plinthInst, slabInst, stepInst].forEach(m => { m.castShadow = true; m.receiveShadow = true; group.add(m); });

  // Triangular cutwater wedge on upstream side (local -z = world -X)
  const ws = new THREE.Shape();
  ws.moveTo(0, 0); ws.lineTo(3.3, 0); ws.lineTo(0, 2.2); ws.closePath();
  const wg = new THREE.ExtrudeGeometry(ws, { depth: 2.6, bevelEnabled: false });
  wg.translate(0, 0, -1.3);
  wg.rotateY(Math.PI / 2); // shape x (+3.3) now points along -z
  const cutInst = new THREE.InstancedMesh(wg, stoneMat, allPierPos.length);
  allPierPos.forEach((xp, i) => {
    m4.makeTranslation(xp, 1.2, -halfW);
    cutInst.setMatrixAt(i, m4);
  });
  cutInst.castShadow = true; cutInst.receiveShadow = true;
  group.add(cutInst);

  // 10 chamber piers with small mullioned windows (exact detail from real facade!)
  const chamberPiers = allPierPos.slice(1, allPierPos.length - 1).filter((_, i) => i % 3 === 1).slice(0, 10);
  chamberPiers.forEach(xp => [1, -1].forEach(s => {
    const wg2 = new THREE.Group();
    wg2.position.set(xp, 3.6, s * (halfW + 0.05));
    const fr = new THREE.Mesh(mBox(1.32, 1.95, 0.08), trimMat); wg2.add(fr);
    const rec = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.68, 0.12), litWindowMat); rec.position.z = s * 0.02; wg2.add(rec);
    [-0.26, 0.26].forEach(dx => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.68, 0.06), frameWoodMat); b.position.set(dx, 0, s * 0.08); wg2.add(b); });
    [-0.42, 0, 0.42].forEach(dy => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.045, 0.06), frameWoodMat); b.position.set(0, dy, s * 0.08); wg2.add(b); });
    group.add(wg2);
  }));

  // ------------------------------------------------------------------
  // 3. Cornice & central 9m paved road
  // ------------------------------------------------------------------
  const midCornice = new THREE.Mesh(mBox(L + 0.6, 0.36, W + 0.9), brickMat);
  midCornice.position.set(0, 8.78, 0); midCornice.castShadow = true; midCornice.receiveShadow = true;
  group.add(midCornice);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(L + 0.7, 0.07, W + 1.02), trimMat);
  lip.position.set(0, 8.98, 0); group.add(lip);

  const deckY = 9.0;
  const roadHalfW = 4.5; // 9m central road
  const roadGeo = new THREE.PlaneGeometry(L, roadHalfW * 2);
  {
    const uv = roadGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * (roadHalfW * 2));
  }
  const roadMesh = new THREE.Mesh(roadGeo, paverMat);
  roadMesh.rotation.x = -Math.PI / 2; roadMesh.position.set(0, deckY + 0.02, 0);
  roadMesh.receiveShadow = true; group.add(roadMesh);

  // Stone kerbs along both road edges + transverse paving joints aligned with the piers below
  [1, -1].forEach(s => {
    const kerb = new THREE.Mesh(mBox(L, 0.18, 0.3), trimMat);
    kerb.position.set(0, deckY + 0.09, s * (roadHalfW - 0.18));
    kerb.castShadow = true; kerb.receiveShadow = true;
    group.add(kerb);
  });
  const jointGeo = new THREE.BoxGeometry(0.14, 0.02, roadHalfW * 2 - 0.5);
  const jointMat = new THREE.MeshStandardMaterial({ color: 0x6f6152, roughness: 0.95 });
  const jointInst = new THREE.InstancedMesh(jointGeo, jointMat, allPierPos.length);
  allPierPos.forEach((xp, i) => {
    m4.makeTranslation(xp, deckY + 0.035, 0);
    jointInst.setMatrixAt(i, m4);
  });
  jointInst.receiveShadow = true;
  group.add(jointInst);

  // ------------------------------------------------------------------
  // 4. 99 small pointed arches + high parapet walls + vaulted side galleries
  // ------------------------------------------------------------------
  const s99 = L / 99;
  const smallCenters: number[] = [];
  for (let j = 0; j < 99; j++) smallCenters.push(-halfL + (j + 0.5) * s99); // symmetric about 0!
  const smallHalf = 1.02, smallSill = 9.5, smallSpring = 11.75, smallRise = 1.7; // wide 2.04m openings, apex 13.45
  const upTop = 14.55, innerTop = 14.35;

  const upShape = new THREE.Shape();
  upShape.moveTo(-halfL, deckY - 0.05); upShape.lineTo(halfL, deckY - 0.05); upShape.lineTo(halfL, upTop); upShape.lineTo(-halfL, upTop); upShape.closePath();
  smallCenters.forEach(cx => upShape.holes.push(holePath(cx, smallHalf, smallSill, smallSpring, smallRise)));
  const upGeo = vaultUVs(extrudeMeters(upShape, 1.0), s99);
  const alcoveJambMat = new THREE.MeshStandardMaterial({
    map: bP.map, bumpMap: bP.bump, bumpScale: 0.13, roughness: 0.88, color: 0xf0d3a8,
    emissive: new THREE.Color(0xffffff), emissiveIntensity: 1,
  });
  alcoveJambMat.onBeforeCompile = (sh) => {
    sh.uniforms.uBridgeGlow = uBridgeGlow;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBridgeGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance = vec3(1.0, 0.24, 0.025) * uBridgeGlow * (0.4 + diffuseColor.r * 2.2);
      `);
  };
  [1, -1].forEach(s => {
    const wall = new THREE.Mesh(upGeo, [brickMat, alcoveJambMat]);
    wall.position.z = s * (halfW - 0.5); // outer face at ±7.375, inner face at ±6.375
    wall.castShadow = true; wall.receiveShadow = true;
    group.add(wall);
  });

  // 99 small brick arch rings
  const smallRingGeo = archRingGeo(smallHalf, smallSpring - smallSill, smallRise, 0.11, 0.09);
  const smallRingInst = new THREE.InstancedMesh(smallRingGeo, voussoirMat, 99 * 2);
  let sri = 0;
  smallCenters.forEach(cx => [1, -1].forEach(s => {
    m4.makeTranslation(cx, smallSill, s * (halfW + 0.02));
    smallRingInst.setMatrixAt(sri++, m4);
  }));
  smallRingInst.receiveShadow = true;
  group.add(smallRingInst);

  // Thin brick ribs between arches (every arch boundary — grouped rhythmically by width of pilasters above piers)
  const ribGeo = mBox(0.16, innerTop - deckY, 0.09);
  const ribInst = new THREE.InstancedMesh(ribGeo, brickMat, 100 * 2);
  let rbi = 0;
  for (let j = 0; j <= 99; j++) {
    const rx = -halfL + j * s99;
    [1, -1].forEach(s => {
      m4.makeTranslation(rx, (deckY + innerTop) / 2, s * (halfW + 0.055));
      ribInst.setMatrixAt(rbi++, m4);
    });
  }
  group.add(ribInst);

  // Two high parapet walls (z from 4.5 to 5.15 and mirrored) — gallery space between 5.15 and 6.375 (~1.2m)
  const crossDoorXs: number[] = [];
  for (let k = 0; k < 8; k++) crossDoorXs.push(-halfL + 24 + k * ((L - 48) / 7)); // 8 cross entrances (real count!)
  const innerShape = new THREE.Shape();
  innerShape.moveTo(-halfL, deckY - 0.05); innerShape.lineTo(halfL, deckY - 0.05); innerShape.lineTo(halfL, innerTop); innerShape.lineTo(-halfL, innerTop); innerShape.closePath();
  crossDoorXs.forEach(cx => innerShape.holes.push(holePath(cx, 0.46, deckY + 0.03, deckY + 1.65, 0.7)));
  // Small rectangular cross windows at rhythm positions (visible as dark rectangles inside small arches)
  smallCenters.forEach((cx, j) => {
    if (j % 3 === 0 && !crossDoorXs.some(dx => Math.abs(dx - cx) < 2.2)) {
      const h = new THREE.Path();
      h.moveTo(cx - 0.36, deckY + 1.35); h.lineTo(cx - 0.36, deckY + 2.18); h.lineTo(cx + 0.36, deckY + 2.18); h.lineTo(cx + 0.36, deckY + 1.35); h.closePath();
      innerShape.holes.push(h);
    }
  });
  const innerWallGeo = extrudeMeters(innerShape, 0.65);
  const innerGlowMap = makeAlcoveGlowTexture(L, deckY, innerTop, smallCenters, smallHalf, smallSill, smallSpring, smallRise);
  const innerGlowMat = new THREE.MeshStandardMaterial({
    color: 0x6b5038, roughness: 0.95, emissive: new THREE.Color(0xffffff), emissiveMap: innerGlowMap, emissiveIntensity: 0,
  });

  const galleryCeilMats: THREE.MeshStandardMaterial[] = [];
  [1, -1].forEach(s => {
    const wall = new THREE.Mesh(innerWallGeo, brickMat);
    wall.position.z = s * (roadHalfW + 0.325);
    wall.castShadow = true; wall.receiveShadow = true;
    group.add(wall);

    // Glow surface facing outward into the gallery (at local z = ±5.165)
    const gGeo = new THREE.PlaneGeometry(L, innerTop - deckY);
    const pos = gGeo.attributes.position, uv = gGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + halfL) / L, (pos.getY(i) + (innerTop - deckY) / 2) / (innerTop - deckY));
    }
    gGeo.translate(0, (deckY + innerTop) / 2, 0);
    const glowPlane = new THREE.Mesh(gGeo, innerGlowMat);
    glowPlane.position.set(0, 0, s * (roadHalfW + 0.65 + 0.02));
    group.add(glowPlane);

    // Gallery floor from z=5.15 to 6.375 (slightly raised step so standing people show above 9.5m sill like real photos)
    const galFloor = new THREE.Mesh(mBox(L, 0.4, 1.35), paverMat);
    galFloor.position.set(0, deckY + 0.15, s * (5.15 + 0.65)); galFloor.receiveShadow = true;
    group.add(galFloor);

    // Gallery vaulted ceiling slab + warm inner soffit liner + flat roof terrace + outer parapet coping
    const roofW = halfW - roadHalfW; // 2.875m
    const roof = new THREE.Mesh(mBox(L, 0.35, roofW), brickMat);
    roof.position.set(0, innerTop + 0.175, s * (roadHalfW + roofW / 2));
    roof.castShadow = true; roof.receiveShadow = true;
    group.add(roof);

    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xc99a68, emissive: new THREE.Color(0xff6a12), emissiveIntensity: 0, roughness: 0.85 });
    galleryCeilMats.push(ceilMat);
    const ceilLiner = new THREE.Mesh(new THREE.BoxGeometry(L - 0.6, 0.05, 1.18), ceilMat);
    ceilLiner.position.set(0, innerTop - 0.02, s * 5.76); group.add(ceilLiner);

    // Flat upper walkway floor above roof
    const walk = new THREE.Mesh(mBox(L, 0.05, 2.2), paverMat);
    walk.position.set(0, innerTop + 0.37, s * 6.1); group.add(walk);

    const rim = new THREE.Mesh(mBox(L, 0.34, 0.36), brickMat);
    rim.position.set(0, innerTop + 0.35 + 0.17, s * (halfW - 0.18)); rim.castShadow = true;
    group.add(rim);
    const cap = new THREE.Mesh(mBox(L, 0.07, 0.44), trimMat);
    cap.position.set(0, innerTop + 0.35 + 0.36, s * (halfW - 0.18)); group.add(cap);

    const corn = new THREE.Mesh(mBox(L + 0.15, 0.2, 0.2), brickMat);
    corn.position.set(0, innerTop + 0.08, s * (halfW + 0.09)); group.add(corn);
  });

  // Thin handrails inside small arches (people stand behind them in real photos)
  const hrGeo = new THREE.BoxGeometry(s99 * 0.78, 0.04, 0.04);
  const hrInst = new THREE.InstancedMesh(hrGeo, ironMat, smallCenters.length * 2);
  let hri = 0;
  smallCenters.forEach(cx => [1, -1].forEach(s => {
    m4.makeTranslation(cx, smallSill + 0.78, s * (halfW - 0.55));
    hrInst.setMatrixAt(hri++, m4);
  }));
  group.add(hrInst);

  // Drainage spouts (ناودانی‌های آجری)
  const spoutGeo = mBox(0.22, 0.18, 1.0);
  for (let i = -7; i <= 7; i++) {
    if (i % 2 !== 0) continue;
    [1, -1].forEach(s => {
      const sp = new THREE.Mesh(spoutGeo, brickMat);
      sp.position.set(i * pitch + 1.2, 8.42, s * (halfW + 0.5));
      group.add(sp);
    });
  }

  // ------------------------------------------------------------------
  // 5. Half-cylindrical buttress turrets & 4 big round ashlar end towers
  // ------------------------------------------------------------------
  const bastionX = [-101.775, -39.825, 39.825, 101.775]; // exact interior pier centers (±4.5, ±11.5 pitch)
  bastionX.forEach(bx => [1, -1].forEach(sz => {
    const g = new THREE.Group(); g.position.set(bx, 0, sz * (halfW + 0.1));
    const drum = new THREE.Mesh(mCyl(1.52, 1.62, 9.0, 24), stoneMat); drum.position.y = 5.8; drum.castShadow = true; drum.receiveShadow = true; g.add(drum);
    const upDrum = new THREE.Mesh(mCyl(1.5, 1.52, 3.55, 24), brickMat); upDrum.position.y = 12.05; upDrum.castShadow = true; upDrum.receiveShadow = true; g.add(upDrum);
    const cap2 = new THREE.Mesh(mCyl(1.72, 1.6, 0.34, 24), stoneMat); cap2.position.y = 13.95; g.add(cap2);
    const base = new THREE.Mesh(mCyl(1.85, 2.0, 1.5, 24), stoneMat); base.position.y = 1.1; base.receiveShadow = true; g.add(base);
    const niche = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.3, 0.12), litWindowMat);
    niche.position.set(0, 11.85, sz * 1.48); g.add(niche);
    // Stone ball-and-spike finial crowning the turret cap
    const finNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.22, 12), trimMat);
    finNeck.position.y = 14.22; g.add(finNeck);
    const finBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), stoneMat);
    finBall.position.y = 14.52; finBall.castShadow = true; g.add(finBall);
    const finSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 12), trimMat);
    finSpike.position.y = 14.9; g.add(finSpike);
    group.add(g);

    // 4 subtle raised crown pediments on top roofline (visible bumps in panorama)
    const ped = new THREE.Shape();
    ped.moveTo(-2.0, 0); ped.lineTo(2.0, 0); ped.lineTo(2.0, 0.45); ped.lineTo(0, 1.05); ped.lineTo(-2.0, 0.45); ped.closePath();
    const pg = new THREE.ExtrudeGeometry(ped, { depth: 0.8, bevelEnabled: false }); pg.translate(0, 0, -0.4);
    const pm = new THREE.Mesh(pg, brickMat);
    pm.position.set(bx, innerTop + 0.35, sz * (halfW - 0.25)); pm.castShadow = true;
    group.add(pm);
  }));

  const cornerTowers: [number, number][] = [];
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => cornerTowers.push([sx * 147.4, sz * 5.0])));
  cornerTowers.forEach(([tx, tz]) => {
    const r = 2.88, g = new THREE.Group(); g.position.set(tx, 0, tz);
    const cyl = new THREE.Mesh(mCyl(r, r * 1.03, 16.2, 36), stoneMat);
    cyl.position.y = 7.1; cyl.castShadow = true; cyl.receiveShadow = true; g.add(cyl);
    const base = new THREE.Mesh(mCyl(r + 1.1, r + 1.35, 2.6, 36), stoneMat);
    base.position.y = 0.2; base.castShadow = true; base.receiveShadow = true; g.add(base);
    const belt = new THREE.Mesh(mCyl(r + 0.16, r + 0.16, 0.34, 36), trimMat); belt.position.y = 8.85; g.add(belt);
    const topRing = new THREE.Mesh(mCyl(r + 0.2, r + 0.1, 0.4, 36), brickMat); topRing.position.y = 15.1; g.add(topRing);
    const roof = new THREE.Mesh(new THREE.CircleGeometry(r, 32), stoneMat); roof.rotation.x = -Math.PI / 2; roof.position.y = 15.3; g.add(roof);
    // Ball finial at the centre of the flat tower roof
    const tBall = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), trimMat);
    tBall.position.y = 15.55; tBall.castShadow = true; g.add(tBall);
    const tSpike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 12), trimMat);
    tSpike.position.y = 16.05; g.add(tSpike);
    // Little recessed windows with brick pointed hoods on towers (like crop_upper!)
    const outDir = tz > 0 ? 1 : -1;
    [11.8, 5.0].forEach((wy, idx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.45, 0.14), litWindowMat);
      win.position.set(0, wy, outDir * (r - 0.02)); g.add(win);
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.45, 0.18), frameWoodMat); bar1.position.set(0, wy, outDir * r); g.add(bar1);
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.18), frameWoodMat); bar2.position.set(0, wy, outDir * r); g.add(bar2);
      if (idx === 1) void bar2;
    });
    group.add(g);
  });

  // ------------------------------------------------------------------
  // 6. Bank approaches & stone stairways at both ends (lands on riverbanks)
  // ------------------------------------------------------------------
  [-1, 1].forEach(endSign => {
    const ex = endSign * (halfL + 12);
    const causeway = new THREE.Mesh(mBox(24, deckY + 1.2, W + 1.2), stoneMat);
    causeway.position.set(ex, (deckY - 1.2) / 2, 0);
    causeway.castShadow = true; causeway.receiveShadow = true; group.add(causeway);
    [1, -1].forEach(sz => {
      const wall = new THREE.Mesh(mBox(24, 1.1, 0.5), brickMat);
      wall.position.set(ex, deckY + 0.55, sz * (halfW - 0.05)); wall.castShadow = true; group.add(wall);
      const cap2 = new THREE.Mesh(mBox(24.2, 0.12, 0.65), trimMat);
      cap2.position.set(ex, deckY + 1.14, sz * (halfW - 0.05)); group.add(cap2);

      // Stairway descending along bridge axis from causeway top down to promenade
      const stepsN = 20, runL = 15;
      const runD = runL / stepsN, riseH = (deckY - 1.2) / stepsN;
      for (let s = 0; s < stepsN; s++) {
        const h = deckY - (s + 1) * riseH;
        const st = new THREE.Mesh(mBox(runD + 0.05, h + 0.4, 3.4), stoneMat);
        st.position.set(endSign * (halfL + 24 + (s + 0.5) * runD), h / 2 - 0.2, sz * (halfW + 2.4));
        st.castShadow = true; st.receiveShadow = true;
        group.add(st);
      }
    });
  });

  // Rich Safavid architectural ornamentation (chevron spandrels, capitals, dentils, sill copings, turquoise accents)
  const ornaments = addBridgeOrnaments({
    group, L, halfW, halfL, pitch, archHalf, lowSpring: 3.45, lowRise: 4.15, upTop,
    smallCenters, smallSill, smallSpring, smallRise, allPierPos, lowerCenters, s99,
    brickMat, voussoirMat, trimMat, darkWindowMat, ironMat, uBridgeGlow, mBox,
  });

  // Rotate bridge so local X (length) -> world -Z and local Z (width) -> world X
  group.rotation.y = Math.PI / 2;

  function setGlow(level: number) {
    uBridgeGlow.value = level;
    galleryCeilMats.forEach(m => (m.emissiveIntensity = level * 0.85));
    innerGlowMat.emissiveIntensity = level * 1.4;
    litWindowMat.emissiveIntensity = level * 1.35;
    ornaments.setGlow(level);
  }

  return {
    group,
    setGlow,
    dims: { L, deckY, galleryInnerZ: 5.28, galleryOuterZ: 6.15, roadHalfW, smallCenters, smallSill, galleryStepY: deckY + 0.35, slabY: 1.48, pierCenters: allPierPos },
  };
}
