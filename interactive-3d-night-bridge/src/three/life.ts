import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from './textures';
import { createSwanBoat, createSwanBoatAssets } from './swanBoat';
import type { BridgeHandle } from './bridge';

interface Walker {
  palette: number;
  axis: 'x' | 'z';
  min: number;
  max: number;
  x: number;
  y: number;
  z: number;
  dir: number; speed: number; phase: number;
}

export interface LifeHandle {
  update: (t: number, dt: number) => void;
  setDay: (d: number) => void;
}

function colorGeo(geo: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count;
  const c = new THREE.Color(hex), arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

type PersonStyle = 'man' | 'hijab' | 'woman' | 'child';
interface PersonDef {
  cloth: number; pants: number; style: PersonStyle;
  skin: number; hair: number; scarf?: number; shoe: number;
  bag?: boolean; phone?: boolean; bun?: boolean; bald?: boolean;
  /** For 'woman' defs: fixed 0..1 roll — values < 0.3 render this figure with a headscarf
      (same def always resolves the same way, so walk-cycle phases never flicker scarf on/off). */
  scarfRoll?: number;
}
type Pose =
  | { kind: 'stand' }
  | { kind: 'walk'; swing: number } // +1 left leg fully forward, -1 right leg forward, 0 passing
  | { kind: 'sit' }
  | { kind: 'photo' };

type V3 = [number, number, number];
function limb(parts: THREE.BufferGeometry[], a: V3, b: V3, r1: number, r2: number, hex: number) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const len = Math.max(0.001, dir.length());
  const g = new THREE.CylinderGeometry(r2, r1, len, 7);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  const mid = va.add(vb).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  parts.push(colorGeo(g, hex));
}
function ball(parts: THREE.BufferGeometry[], hex: number, x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.SphereGeometry(r, 10, 8);
  g.scale(sx, sy, sz); g.translate(x, y, z);
  parts.push(colorGeo(g, hex));
}
function boxP(parts: THREE.BufferGeometry[], hex: number, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  parts.push(colorGeo(g, hex));
}
function cylP(parts: THREE.BufferGeometry[], hex: number, rt: number, rb: number, h: number, x: number, y: number, z: number, sx = 1, sz = 1, rx = 0, rz = 0, seg = 10) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.scale(sx, 1, sz);
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  parts.push(colorGeo(g, hex));
}

/** Head with nose, ears and culturally-accurate hair variants: hijab+drape, long hair, bun, bald, short cap. Faces +Z. */
function addHead(parts: THREE.BufferGeometry[], def: PersonDef, cy: number, cz: number) {
  const hs = def.style === 'child' ? 1.22 : 1;
  const R = 0.115 * hs;
  const hz = def.style === 'hijab' ? cz + 0.02 : cz;
  limb(parts, [0, cy - 0.15 * hs, cz], [0, cy - 0.04 * hs, cz], 0.05 * hs, 0.045 * hs, def.skin); // neck
  ball(parts, def.skin, 0, cy, hz, R, 0.92, 1.16, 0.98); // head
  { // nose
    const g = new THREE.ConeGeometry(0.027 * hs, 0.075 * hs, 6);
    g.rotateX(Math.PI / 2); g.translate(0, cy - 0.02 * hs, hz + R * 0.98 + 0.018 * hs);
    parts.push(colorGeo(g, def.skin));
  }
  ball(parts, def.skin, -R * 0.92, cy - 0.01, hz, 0.032 * hs, 0.6, 1, 0.8); // ears
  ball(parts, def.skin, R * 0.92, cy - 0.01, hz, 0.032 * hs, 0.6, 1, 0.8);
  if (def.style === 'hijab') {
    const sc = def.scarf ?? 0x2a3040;
    ball(parts, sc, 0, cy + 0.008, cz - 0.03, R * 1.2, 1, 1.24, 1.06); // scarf shell (face protrudes in front)
    cylP(parts, sc, R * 1.08, 0.21 * hs, 0.36 * hs, 0, cy - 0.25 * hs, cz - 0.012, 1.12, 0.86, 0.1); // drape over shoulders/chest
  } else if (def.bald) {
    ball(parts, def.hair, -R * 0.95, cy + 0.04, cz - 0.01, 0.05, 0.55, 0.9, 0.9); // grey side hair
    ball(parts, def.hair, R * 0.95, cy + 0.04, cz - 0.01, 0.05, 0.55, 0.9, 0.9);
  } else {
    const cap = new THREE.SphereGeometry(R * 1.07, 10, 8, 0, Math.PI * 2, 0, def.style === 'child' ? 2.1 : 1.85);
    cap.scale(0.99, 1.12, 1.02); cap.rotateX(-0.36); cap.translate(0, cy + 0.014 * hs, hz - 0.018);
    parts.push(colorGeo(cap, def.hair));
    if (def.style === 'woman') {
      cylP(parts, def.hair, 0.105 * hs, 0.082 * hs, 0.46 * hs, 0, cy - 0.25 * hs, cz - R - 0.012, 1, 0.42, 0.07); // long hair down the back
    }
    if (def.bun) ball(parts, def.hair, 0, cy + 0.11 * hs, cz - R - 0.02, 0.06 * hs); // hair bun
  }
}

/** Detailed articulated person (merged primitives with vertex colours). Faces local +Z, ground/seat at y=0. */
function buildPerson(def: PersonDef, pose: Pose, seed: number): THREE.BufferGeometry {
  // Random headscarf assignment for women: most keep their hair loose/open,
  // a minority (scarfRoll < 0.3) wear a scarf with matching drape over the manteau.
  if (def.style === 'woman' && def.scarfRoll !== undefined && def.scarfRoll < 0.3) {
    def = { ...def, style: 'hijab', scarf: def.scarf ?? 0x37415e };
  }
  const parts: THREE.BufferGeometry[] = [];
  const r = mulberry32(seed);
  const darkCloth = new THREE.Color(def.cloth).multiplyScalar(0.62).getHex();
  const walk = pose.kind === 'walk' ? pose.swing : 0;
  const legL = walk * 0.55, legR = -walk * 0.55;
  const armL = -walk * 0.42 + (r() - 0.5) * 0.08, armR = walk * 0.42 + (r() - 0.5) * 0.08;
  const leanZ = (y: number) => Math.max(0, y - 0.95) * (pose.kind === 'walk' ? 0.09 : 0.015);

  if (pose.kind === 'sit') {
    // Seated on a bench / step / parapet sill, origin at seat surface
    const hipY = 0.1;
    ball(parts, def.pants, 0, hipY, -0.02, 0.16, 1.05, 0.78, 0.8); // pelvis
    cylP(parts, def.cloth, 0.175, 0.145, 0.5, 0, 0.37, -0.03, 1.2, 0.74, -0.05); // torso
    ball(parts, def.cloth, 0, 0.6, -0.035, 0.165, 1.42, 0.72, 0.82); // shoulders
    if (def.style === 'hijab' || def.style === 'woman') {
      boxP(parts, def.cloth, 0.38, 0.09, 0.46, 0, 0.07, 0.22, 0.16); // coat/dress skirt over thighs
    }
    [-1, 1].forEach(s => {
      const hip: V3 = [s * 0.1, 0.08, 0.03], knee: V3 = [s * 0.115, 0.03, 0.44], ank: V3 = [s * 0.115, -0.4, 0.46];
      limb(parts, hip, knee, 0.075, 0.055, def.pants);
      limb(parts, knee, ank, 0.055, 0.038, def.pants);
      boxP(parts, def.shoe, 0.09, 0.06, 0.24, ank[0], -0.44, ank[2] + 0.07);
      const sho: V3 = [s * 0.235, 0.58, -0.02], elb: V3 = [s * 0.27, 0.32, 0.07], hand: V3 = [s * 0.13, 0.13, 0.32];
      limb(parts, sho, elb, 0.056, 0.046, def.cloth);
      limb(parts, elb, hand, 0.046, 0.036, def.cloth);
      ball(parts, def.skin, hand[0], hand[1], hand[2], 0.045, 0.85, 1.05, 1);
    });
    if (def.phone) { // cup / phone held in both hands on the lap
      cylP(parts, 0xe8e2d4, 0.04, 0.032, 0.09, 0, 0.17, 0.34, 1, 1, 0, 0, 8);
    }
    addHead(parts, def, 0.84, -0.03);
  } else {
    const hipY = 0.92;
    // Legs with knee bend, then shoes (heel lifts when the leg trails in walk cycle)
    [[-1, legL], [1, legR]].forEach(([s, a]) => {
      const hip: V3 = [s * 0.1, hipY, 0];
      const knee: V3 = [s * 0.1, hipY - 0.44 * Math.cos(a), 0.44 * Math.sin(a)];
      const shinA = a * 0.45 + Math.max(0, -a) * 0.35;
      const ank: V3 = [knee[0], knee[1] - 0.42 * Math.cos(shinA), knee[2] + 0.42 * Math.sin(shinA)];
      limb(parts, hip, knee, 0.076, 0.056, def.pants);
      limb(parts, knee, ank, 0.056, 0.04, def.pants);
      const heelLift = a < -0.18 ? 0.45 : 0;
      boxP(parts, def.shoe, 0.09, 0.06, 0.24, ank[0], Math.max(0.04, ank[1] - 0.02), ank[2] + 0.065, -heelLift);
    });
    // Coat skirt / jacket over hips (long manteau for hijab & women, shorter jacket for men)
    const coatLen = def.style === 'hijab' ? 0.62 : def.style === 'woman' ? 0.5 : def.style === 'child' ? 0.3 : 0.34;
    cylP(parts, def.cloth, 0.158, 0.208, coatLen, 0, 0.98 - coatLen / 2, 0.01, 1.16, 0.78);
    ball(parts, def.cloth, 0, 0.94, 0, 0.16, 1.05, 0.75, 0.78); // pelvis under coat
    // Tapered elliptical torso + shoulders
    cylP(parts, def.cloth, 0.175, 0.145, 0.54, 0, 1.2, leanZ(1.2), 1.22, 0.74, -0.05);
    ball(parts, def.cloth, 0, 1.42, leanZ(1.42), 0.165, 1.45, 0.72, 0.82);
    // Belt + coat buttons (close-up detail)
    {
      const belt = new THREE.TorusGeometry(0.168, 0.026, 6, 14);
      belt.rotateX(Math.PI / 2); belt.scale(1.18, 1, 0.78); belt.translate(0, 0.99, 0.01);
      parts.push(colorGeo(belt, darkCloth));
      [1.3, 1.16, 1.02].forEach(y => ball(parts, darkCloth, 0, y, 0.145, 0.018));
    }
    if (def.style !== 'hijab') cylP(parts, darkCloth, 0.095, 0.12, 0.09, 0, 1.505, leanZ(1.5), 1, 1, -0.06, 0, 10); // collar
    // Cross-body strap + shoulder bag on some figures
    if (def.bag) {
      boxP(parts, 0x4a3520, 0.05, 0.54, 0.02, 0.02, 1.22, 0.152, 0, 0, 0.62);
    }
    // Arms: shoulder -> elbow -> hand (skin), with phone-in-hand and camera-to-face pose variants
    [-1, 1].forEach(s => {
      const a = s < 0 ? armL : armR;
      const sho: V3 = [s * 0.235, 1.4, leanZ(1.4)];
      let elb: V3 = [s * 0.275, 1.12, leanZ(1.12) + 0.30 * Math.sin(a) + 0.02];
      let hand: V3 = [s * 0.26, 1.12 - 0.27 * Math.cos(a * 0.6), elb[2] + 0.24 * Math.sin(a + 0.35)];
      if (pose.kind === 'photo') {
        elb = [s * 0.24, 1.3, 0.16];
        hand = [s * 0.07, 1.58, 0.3];
      } else if (def.phone && s > 0) {
        elb = [0.27, 1.14, 0.1];
        hand = [0.19, 1.13, 0.24];
        boxP(parts, 0x14161a, 0.085, 0.15, 0.02, hand[0], hand[1] + 0.05, hand[2] + 0.03, -0.3);
      }
      limb(parts, sho, elb, 0.057, 0.047, def.cloth);
      limb(parts, elb, hand, 0.047, 0.036, def.cloth);
      ball(parts, def.skin, hand[0], hand[1], hand[2], 0.046, 0.82, 1.08, 1);
      if (def.bag && s < 0 && pose.kind !== 'photo') {
        boxP(parts, 0x5a4028, 0.24, 0.3, 0.1, hand[0] - 0.03, hand[1] - 0.2, hand[2] + 0.01, 0, 0.15);
      }
    });
    if (pose.kind === 'photo') boxP(parts, 0x14161a, 0.17, 0.1, 0.025, 0, 1.61, 0.325, -0.12); // phone held up
    addHead(parts, def, 1.63, leanZ(1.63));
  }

  const merged = mergeGeometries(parts)!;
  if (def.style === 'child') merged.scale(0.72, 0.72, 0.72);
  return merged;
}

const PERSON_DEFS: PersonDef[] = [
  { cloth: 0x2b3a55, pants: 0x22252d, style: 'man', skin: 0xecc39b, hair: 0x1d1713, shoe: 0x1c1a18 },
  { cloth: 0x37415e, pants: 0x2a2d36, style: 'hijab', scarf: 0x232a3d, skin: 0xdfa878, hair: 0x1d1713, shoe: 0x201d1a },
  { cloth: 0x7a2832, pants: 0x2e2a30, style: 'woman', skin: 0xecc39b, hair: 0x3a2418, shoe: 0x3a241c, bag: true, scarfRoll: 0.85 },
  { cloth: 0x3d4a35, pants: 0x3c3833, style: 'man', skin: 0xc98a5f, hair: 0x151313, shoe: 0x2c2620 },
  { cloth: 0x584030, pants: 0x33302c, style: 'woman', skin: 0xe6b98d, hair: 0x2a1c12, shoe: 0x2c2620, bag: true, scarfRoll: 0.62 },
  { cloth: 0xb6452f, pants: 0x2c3e63, style: 'child', skin: 0xecc39b, hair: 0x2a1c12, shoe: 0xf0ece2 },
  { cloth: 0x2b636e, pants: 0x24262c, style: 'woman', skin: 0xdfa878, hair: 0x1d1713, shoe: 0x1c1a18, bag: true, scarfRoll: 0.75 },
  { cloth: 0x4a4d55, pants: 0x2b2d33, style: 'man', skin: 0xecc39b, hair: 0x9a958c, shoe: 0x2c2620, bald: true },
  { cloth: 0x242936, pants: 0x1f2126, style: 'woman', scarf: 0x17181c, skin: 0xd9a678, hair: 0x17130f, shoe: 0x17181c, phone: true, scarfRoll: 0.18 },
  { cloth: 0xa68235, pants: 0x3a3542, style: 'man', skin: 0xc98a5f, hair: 0x1d1713, shoe: 0xf0ece2, phone: true },
  { cloth: 0x9e5d68, pants: 0x33302c, style: 'woman', skin: 0xecc39b, hair: 0x8a6a45, shoe: 0x8a5a4a, bag: true, scarfRoll: 0.92 },
  { cloth: 0x3c6e91, pants: 0x4a4038, style: 'child', skin: 0xdfa878, hair: 0x151313, shoe: 0xb6452f },
  { cloth: 0x5d2f3e, pants: 0x2a2d36, style: 'woman', scarf: 0x9a5a68, skin: 0xecc39b, hair: 0x2a1c12, shoe: 0x201d1a, bag: true, scarfRoll: 0.24 },
  { cloth: 0xc2ad8a, pants: 0x5a5148, style: 'man', skin: 0xe6b98d, hair: 0x3a2c1e, shoe: 0x4a3520 },
];


export function buildLife(scene: THREE.Scene, bridge: BridgeHandle, benchSpots: [number, number, number][] = []): LifeHandle {
  const rnd = mulberry32(2024);
  const lifeGroup = new THREE.Group(); scene.add(lifeGroup);
  const peopleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });

  // Detailed people: diverse defs (men, hijab/manteau women, long-hair women, children),
  // straight + phone-photo static poses, a 4-phase walk cycle per palette, and seated variants.
  const standingGeos = PERSON_DEFS.map((d, i) => buildPerson(d, { kind: 'stand' }, 30 + i * 7));
  const photoGeos = [buildPerson(PERSON_DEFS[0], { kind: 'photo' }, 401), buildPerson(PERSON_DEFS[6], { kind: 'photo' }, 402)];
  const staticGeos = [...standingGeos, ...photoGeos];
  const walkPhaseGeos = PERSON_DEFS.slice(0, 10).map((d, i) =>
    ([0.55, 0.05, -0.55, -0.05] as const).map((sw, pi) => buildPerson(d, { kind: 'walk', swing: sw }, 200 + i * 10 + pi)));
  const sittingGeos = [0, 1, 2, 4, 6, 8, 10, 5].map((di, i) => buildPerson(PERSON_DEFS[di], { kind: 'sit' }, 60 + i * 11));

  const standLists = staticGeos.map(() => [] as { x: number; y: number; z: number; rotY: number }[]);
  const sitLists = sittingGeos.map(() => [] as { x: number; y: number; z: number; rotY: number }[]);
  const walkEntries: Walker[] = [];
  const addS = (x: number, y: number, z: number, rotY: number) => standLists[Math.floor(rnd() * standLists.length)].push({ x, y, z, rotY });
  const addPhoto = (x: number, y: number, z: number, rotY: number) =>
    standLists[standingGeos.length + Math.floor(rnd() * photoGeos.length)].push({ x, y, z, rotY });
  const addSit = (x: number, y: number, z: number, rotY: number) => sitLists[Math.floor(rnd() * sitLists.length)].push({ x, y, z, rotY });
  const addWalker = (x: number, y: number, z: number, w: Omit<Walker, 'palette' | 'x' | 'y' | 'z'>) =>
    walkEntries.push({ ...w, palette: Math.floor(rnd() * 10), x, y, z });

  const { dims } = bridge;
  const halfL = dims.L / 2;

  // 1. Strolling on 9m central bridge road (world x in [-4.2,4.2], world z along bridge length)
  for (let i = 0; i < 85; i++) {
    const lane = (rnd() - 0.5) * (dims.roadHalfW * 1.85);
    const dir = rnd() > 0.5 ? 1 : -1;
    const z0 = (rnd() - 0.5) * (dims.L - 34);
    addWalker(lane, dims.deckY, z0, {
      axis: 'z', min: -(halfL - 16), max: halfL - 16, dir, speed: 0.62 + rnd() * 0.55, phase: rnd() * 6.28,
    });
  }
  // Little groups chatting on central road
  for (let g = 0; g < 18; g++) {
    const gz = (rnd() - 0.5) * (dims.L - 56), gx = (rnd() - 0.5) * 6.2;
    for (let k = 0; k < 3; k++) addS(gx + (k - 1) * 0.85, dims.deckY, gz + (k % 2) * 0.5, k === 0 ? 0.1 : Math.PI + (k - 1));
  }

  // 2. People in the 99 gallery alcoves: standing/leaning inside, tourists taking photos,
  //    and sitters dangling their legs over the outer sill — as in real night photos of the bridge!
  dims.smallCenters.forEach((sc) => {
    [1, -1].forEach((side) => {
      // World Z of small arch at local x = sc is -sc (bridge rotation.y = PI/2)
      const wz = -sc;
      const face = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (rnd() < 0.14) {
        // Sitting on the outer sill coping (y≈9.52) with legs dangling outside the facade
        addSit(side * 7.42, dims.smallSill + 0.04, wz + (rnd() - 0.5) * 0.5, face);
      }
      if (rnd() < 0.62) {
        const cnt = rnd() < 0.45 ? 2 : 1;
        for (let k = 0; k < cnt; k++) {
          const wx = side * (5.62 + rnd() * 0.3);
          const zz = wz + (cnt === 2 ? (k === 0 ? -0.28 : 0.28) : 0);
          if (cnt === 1 && rnd() < 0.22) addPhoto(wx, dims.galleryStepY, zz, face + (rnd() - 0.5) * 0.6);
          else addS(wx, dims.galleryStepY, zz, face + (rnd() - 0.5) * 0.6);
        }
      }
    });
  });

  // 5. Promenades walkers & people sitting on riverbank steps & Chaharbagh
  const bankY = 2.0;
  [-1, 1].forEach(side => {
    for (let i = 0; i < 52; i++) {
      let x0 = (rnd() - 0.5) * 840;
      if (Math.abs(x0) < 28) x0 += (x0 >= 0 ? 30 : -30);
      const dir = rnd() > 0.5 ? 1 : -1;
      addWalker(x0, bankY, side * (142 + rnd() * 12), {
        axis: 'x', min: -440, max: 440, dir, speed: 0.7 + rnd() * 0.6, phase: rnd() * 6.28,
      });
    }
    for (let x = -520; x <= 520; x += 95) {
      if (Math.abs(x) < 28) continue;
      for (let k = 0; k < 7; k++) {
        const step = Math.floor(rnd() * 5);
        const syTop = bankY - 0.32 * step; // matches environment step top formula (bankY - s*0.32)
        const sx = x - 15 + rnd() * 30;
        addSit(sx, syTop, side * (135.2 - step * 1.25 + 0.15), side > 0 ? Math.PI : 0);
      }
    }
    for (let i = 0; i < 28; i++) {
      const dir = rnd() > 0.5 ? 1 : -1;
      const lane = (3.6 + rnd() * 1.0) * (rnd() > 0.5 ? 1 : -1); // side walkways between pools (r≤3.35) and planter rings (from 4.66)
      const z0 = side * (200 + rnd() * 330);
      addWalker(lane, bankY, z0, {
        axis: 'z', min: side > 0 ? 195 : -555, max: side > 0 ? 555 : -195, dir, speed: 0.7 + rnd() * 0.5, phase: rnd() * 6.28,
      });
    }
  });

  // People sitting on promenade wooden benches facing Zayanderud!
  benchSpots.forEach(([bx, by, bz], i) => {
    if (i % 2 === 0) return;
    const side = bz > 0 ? 1 : -1;
    const rot = side > 0 ? Math.PI : 0;
    if (rnd() < 0.65) addSit(bx - 0.5, by + 0.5, bz - side * 0.06, rot);
    if (rnd() < 0.5) addSit(bx + 0.55, by + 0.5, bz - side * 0.06, rot);
  });

  // Tea house guests (teaGroup at (62, bankY, -150))
  for (let i = 0; i < 10; i++) {
    const tx = 62 - 12 + (i % 4) * 8, tz = -150 + 2.5 + Math.floor(i / 4) * 4.2;
    addSit(tx - 0.5, bankY + 0.6, tz - 1.05, 0);
    addSit(tx + 0.5, bankY + 0.6, tz + 1.05, Math.PI);
  }

  const walkers = walkEntries;
  standLists.forEach((list, gi) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(staticGeos[gi], peopleMat, list.length);
    im.frustumCulled = false; im.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    list.forEach((it, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rotY);
      m.compose(p.set(it.x, it.y, it.z), q, s);
      im.setMatrixAt(i, m);
    });
    lifeGroup.add(im);
  });
  // Walkers: one InstancedMesh per palette per walk-cycle phase (4 phases); instances are
  // redistributed between phase meshes every frame according to each walker's gait cycle.
  const walkPhaseMeshes: THREE.InstancedMesh[][] = walkPhaseGeos.map((phases, pi) => {
    const cap = Math.max(1, walkers.filter(w => w.palette === pi).length);
    return phases.map(geo => {
      const im = new THREE.InstancedMesh(geo, peopleMat, cap);
      im.frustumCulled = false; im.receiveShadow = true;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.count = 0;
      lifeGroup.add(im);
      return im;
    });
  });
  sitLists.forEach((list, gi) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(sittingGeos[gi], peopleMat, list.length);
    im.frustumCulled = false; im.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    list.forEach((it, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rotY);
      m.compose(new THREE.Vector3(it.x, it.y, it.z), q, s);
      im.setMatrixAt(i, m);
    });
    lifeGroup.add(im);
  });

  // ================= SWAN PEDAL BOATS ON ZAYANDERUD =================
  const swanAssets = createSwanBoatAssets();
  const boats: { g: THREE.Group; paddleWheel: THREE.Group; cx: number; cz: number; rx: number; rz: number; a: number; w: number; phase: number }[] = [];

  for (let i = 0; i < 14; i++) {
    const withCanopy = i % 2 === 0;
    const swan = createSwanBoat(swanAssets, i, withCanopy);
    let cx: number, cz: number, rx: number, rz: number, a: number;
    if (i < 3) {
      // Gently gliding in the foreground east river stretch so the swan silhouette reads right on load
      cx = 72 + i * 16;
      cz = 48 + (i - 1) * 18;
      rx = 26 + i * 6;
      rz = 20 + i * 4;
      a = i * 2.1 + 0.4;
    } else {
      const zone = i % 2 === 0 ? 1 : -1;
      cx = zone * (178 + rnd() * 50);
      cz = (rnd() - 0.5) * 20;
      rx = 82 + rnd() * 32; // cx - rx >= 64 -> safely clear of bridge & platforms (|world x| < 12)!
      rz = 48 + rnd() * 42;
      a = rnd() * Math.PI * 2;
    }
    lifeGroup.add(swan.group);
    boats.push({
      g: swan.group,
      paddleWheel: swan.paddleWheel,
      cx,
      cz,
      rx,
      rz,
      a,
      w: (0.011 + rnd() * 0.008) * (rnd() > 0.5 ? 1 : -1),
      phase: rnd() * 6,
    });
  }

  // ================= CARS ON RIVER ROADS & CHAHARBAGH (no cars on bridge — pedestrian!) =================
  interface Car { x: number; z: number; axis: 'x' | 'z'; dir: number; speed: number; min: number; max: number; color: THREE.Color; }
  const cars: Car[] = [];
  const carPalette = [0xd9dde2, 0x2b3442, 0x8f2428, 0x3c587a, 0xcfc6ae, 0x5c6670, 0x1f2a3a, 0xd8d8d8];
  [-1, 1].forEach(side => {
    for (let i = 0; i < 14; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      cars.push({ x: -850 + rnd() * 1700, z: side * (dir > 0 ? 167.5 : 174.5), axis: 'x', dir, speed: 12 + rnd() * 8, min: -900, max: 900, color: new THREE.Color(carPalette[i % carPalette.length]) });
    }
    for (let i = 0; i < 12; i++) {
      // Chaharbagh roads (roads span |x| in [11, 28]) — lane centers x = ±15.5 and ±23.5
      const dir = i % 2 === 0 ? 1 : -1;
      const xLane = side > 0 ? (i % 4 < 2 ? -23.5 : -15.5) : (i % 4 < 2 ? 23.5 : 15.5);
      const lo = side > 0 ? 188 : -860, hi = side > 0 ? 860 : -188;
      cars.push({ x: xLane, z: lo + rnd() * (hi - lo), axis: 'z', dir: side > 0 ? dir : -dir, speed: 10 + rnd() * 7, min: lo, max: hi, color: new THREE.Color(carPalette[(i + 3) % carPalette.length]) });
    }
  });

  const carBodyGeo = new THREE.BoxGeometry(4.2, 0.85, 1.85);
  const carCabinGeo = new THREE.BoxGeometry(2.2, 0.75, 1.65);
  const carBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.55 });
  const carCabinMat = new THREE.MeshStandardMaterial({ color: 0x121c2c, roughness: 0.18, metalness: 0.5 });
  const carBodies = new THREE.InstancedMesh(carBodyGeo, carBodyMat, cars.length);
  const carCabins = new THREE.InstancedMesh(carCabinGeo, carCabinMat, cars.length);
  carBodies.frustumCulled = false; carCabins.frustumCulled = false;
  cars.forEach((c, i) => carBodies.setColorAt(i, c.color));
  lifeGroup.add(carBodies, carCabins);

  // Head & tail lights as bright HDR glow points (bloom makes them sparkle!)
  const lightCount = cars.length * 2;
  const hlPos = new Float32Array(lightCount * 3), tlPos = new Float32Array(lightCount * 3);
  const carLightNight = { value: 1 };
  const makeLightPoints = (arr: Float32Array, col: [number, number, number], size: number) => {
    const g = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(arr, 3); attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', attr);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uSize: { value: size }, uNight: carLightNight },
      vertexShader: `uniform float uSize; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = clamp(uSize * 180.0 / max(-mv.z, 1.0), 1.5, 28.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uNight; void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p)*2.0; float a = exp(-r*r*3.5) * uNight; gl_FragColor = vec4(${col[0].toFixed(2)}, ${col[1].toFixed(2)}, ${col[2].toFixed(2)}, a); }`,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; lifeGroup.add(pts);
    return g.attributes.position as THREE.BufferAttribute;
  };
  const hlAttr = makeLightPoints(hlPos, [2.4, 2.1, 1.45], 2.2);
  const tlAttr = makeLightPoints(tlPos, [1.8, 0.12, 0.08], 1.5);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  const walkEuler = new THREE.Euler();
  function update(t: number, dt: number) {
    // People walking a real gait cycle: gait phase selects one of 4 baked stride poses
    // (left-forward / passing / right-forward / passing) with matching bob, lean and body sway.
    const counts = walkPhaseMeshes.map(ms => ms.map(() => 0));
    const dirty = new Set<THREE.InstancedMesh>();
    for (const w of walkers) {
      const delta = w.speed * w.dir * dt;
      if (w.axis === 'z') {
        w.z += delta;
        if (w.z > w.max) { w.z = w.max; w.dir = -1; }
        if (w.z < w.min) { w.z = w.min; w.dir = 1; }
      } else {
        w.x += delta;
        if (w.x > w.max) { w.x = w.max; w.dir = -1; }
        if (w.x < w.min) { w.x = w.min; w.dir = 1; }
      }
      const cyc = t * 4.4 * w.speed + w.phase;
      const s = Math.sin(cyc);
      const bucket = s > 0.45 ? 0 : s < -0.45 ? 2 : (Math.cos(cyc) > 0 ? 1 : 3);
      const bob = Math.abs(Math.cos(cyc)) * 0.035;
      const face = w.axis === 'z' ? (w.dir > 0 ? 0 : Math.PI) : (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      q.setFromEuler(walkEuler.set(0.055, face, s * 0.035, 'YXZ'));
      m.compose(p.set(w.x, w.y + bob, w.z), q, s1);
      const mesh = walkPhaseMeshes[w.palette][bucket];
      mesh.setMatrixAt(counts[w.palette][bucket]++, m);
      dirty.add(mesh);
    }
    walkPhaseMeshes.forEach((ms, pi) => ms.forEach((mesh, bi) => {
      mesh.count = counts[pi][bi];
      if (dirty.has(mesh)) mesh.instanceMatrix.needsUpdate = true;
    }));

    // Swan pedal boats gently gliding on river with spinning rear paddlewheels
    for (const b of boats) {
      b.a += b.w * dt;
      const x = b.cx + Math.cos(b.a) * b.rx, z = b.cz + Math.sin(b.a) * b.rz;
      const dx = -Math.sin(b.a) * b.rx * b.w, dz = Math.cos(b.a) * b.rz * b.w;
      const heading = Math.atan2(-dz, dx);
      b.g.position.set(x, 0.02 + Math.sin(t * 1.4 + b.phase) * 0.045, z);
      b.g.rotation.set(Math.sin(t * 1.1 + b.phase) * 0.025, heading, Math.cos(t * 1.3 + b.phase) * 0.03);
      b.paddleWheel.rotation.z -= dt * 3.8;
    }

    // Cars on streets
    cars.forEach((c, i) => {
      if (c.axis === 'x') {
        c.x += c.speed * c.dir * dt;
        if (c.x > c.max) c.x = c.min; if (c.x < c.min) c.x = c.max;
      } else {
        c.z += c.speed * c.dir * dt;
        if (c.z > c.max) c.z = c.min; if (c.z < c.min) c.z = c.max;
      }
      const rotY = c.axis === 'x' ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      q.setFromAxisAngle(upAxis, rotY);
      m.compose(p.set(c.x, c.z * 0 + 2.12 + 0.45, c.z), q, s1);
      m.setPosition(c.x, c.axis === 'x' ? 2.62 : 2.62, c.z);
      carBodies.setMatrixAt(i, m);
      // cabin offset slightly toward rear (-0.2 along local x)
      const cxOff = Math.cos(rotY) * -0.2, czOff = -Math.sin(rotY) * -0.2;
      m.setPosition(c.x + cxOff, 3.35, c.z + czOff);
      carCabins.setMatrixAt(i, m);

      // headlights at front (+2.12 local x), taillights at rear (-2.12)
      const fx = Math.cos(rotY) * 2.15, fz = -Math.sin(rotY) * 2.15;
      const sideX = Math.sin(rotY) * 0.65, sideZ = Math.cos(rotY) * 0.65;
      [-1, 1].forEach((sgn, k) => {
        const idx = (i * 2 + k) * 3;
        hlPos[idx] = c.x + fx + sgn * sideX; hlPos[idx + 1] = 2.85; hlPos[idx + 2] = c.z + fz + sgn * sideZ;
        tlPos[idx] = c.x - fx + sgn * sideX; tlPos[idx + 1] = 2.85; tlPos[idx + 2] = c.z - fz + sgn * sideZ;
      });
    });
    carBodies.instanceMatrix.needsUpdate = true;
    carCabins.instanceMatrix.needsUpdate = true;
    hlAttr.needsUpdate = true; tlAttr.needsUpdate = true;
  }

  update(0, 0);
  return {
    update,
    setDay(d: number) {
      const night = 1 - d;
      carLightNight.value = night;
      swanAssets.lanternMaterials.forEach(sm => (sm.opacity = 0.45 * night));
    },
  };
}
