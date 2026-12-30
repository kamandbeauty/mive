import * as THREE from 'three';
import { LOT_W, LOT_D, SHED } from '../core/Config';
import { RNG } from '../core/RNG';
import { CanInventory } from '../cans/CanInventory';
import * as T from './Textures';
import { pbr, aoDecal } from './Materials';

export interface WorldRefs {
  group: THREE.Group;
  shedCrusherAnchor: THREE.Object3D;
  shedSign: THREE.Mesh;
  shopBoard: THREE.Mesh;
  streetLights: THREE.PointLight[];
  workshopLight: THREE.PointLight;
  porchLights: THREE.PointLight[];
  nightWindows: THREE.MeshStandardMaterial[];
  trees: THREE.Group[];
  conveyorAnchor: THREE.Object3D;
  vacuumAnchor: THREE.Object3D;
  /** materials whose roughness reacts to rain */
  wetMaterials: THREE.MeshStandardMaterial[];
  mountainAO: THREE.Mesh;
}

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true, receive = true): THREE.Mesh {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = receive; return o;
}

function house(rng: RNG, w: number, d: number, h: number, siding: THREE.Texture, roof: THREE.Texture, nightWindows: THREE.MeshStandardMaterial[]): THREE.Group {
  const g = new THREE.Group();
  const sidingMat = pbr(siding, { roughness: 0.85, normalStrength: 1.3, envMapIntensity: 0.5 });
  g.add(mesh(new THREE.BoxGeometry(w, h, d), sidingMat, 0, h / 2, 0));
  // stone/brick foundation band
  g.add(mesh(new THREE.BoxGeometry(w + 0.12, 0.55, d + 0.12), pbr(T.concreteTexture(), { roughness: 0.96, normalStrength: 1.1, roughBase: 0.9, roughVar: 0.18 }), 0, 0.27, 0));
  const roofH = h * 0.45;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.45, 0); shape.lineTo(w / 2 + 0.45, 0); shape.lineTo(0, roofH); shape.closePath();
  const roofMesh = mesh(new THREE.ExtrudeGeometry(shape, { depth: d + 0.9, bevelEnabled: false }), pbr(roof, { roughness: 0.84, normalStrength: 1.6, envMapIntensity: 0.4, roughBase: 0.8, roughVar: 0.25 }), 0, h, -d / 2 - 0.45);
  g.add(roofMesh);
  // fascia + gutters
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.08, 0.14, d + 0.9), pbr(T.woodTexture('#e8e4dc', 2), { roughness: 0.6 }), s * (w / 2 + 0.42), h + 0.02, 0));
  g.add(mesh(new THREE.BoxGeometry(w + 0.95, 0.14, 0.08), pbr(T.woodTexture('#e8e4dc', 2), { roughness: 0.6 }), 0, h + 0.02, d / 2 + 0.42));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, h - 0.2, 6), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.5, metalness: 0.3 }), w / 2 + 0.4, (h - 0.2) / 2, d / 2 + 0.36));
  // trim corners
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.16, h, 0.16), pbr(T.woodTexture('#f0ece4', 2), { roughness: 0.65 }), s * w / 2, h / 2, d / 2 - 0.08));

  const winMat = new THREE.MeshStandardMaterial({ color: 0x1d2733, roughness: 0.12, metalness: 0.2, emissive: new THREE.Color(0xffd9a0), emissiveIntensity: 0, envMapIntensity: 0.8 });
  nightWindows.push(winMat);
  const frameMat = pbr(T.woodTexture('#f4f0e8', 2), { roughness: 0.55 });
  for (let i = 0; i < 4; i++) {
    const wx = -w / 4 + (i % 2) * (w / 2);
    g.add(mesh(new THREE.BoxGeometry(1.34, 1.54, 0.06), frameMat, wx, h * 0.55, d / 2 + 0.01, false));
    const pane = mesh(new THREE.BoxGeometry(1.1, 1.3, 0.08), winMat, wx, h * 0.55, d / 2 + 0.04, false);
    g.add(pane);
    // muntins + sill
    g.add(mesh(new THREE.BoxGeometry(0.05, 1.3, 0.02), frameMat, wx, h * 0.55, d / 2 + 0.09, false));
    g.add(mesh(new THREE.BoxGeometry(1.45, 0.09, 0.16), frameMat, wx, h * 0.55 - 0.74, d / 2 + 0.06, true, true));
    // curtain glow variety
    if (i % 2 === 0) g.add(mesh(new THREE.BoxGeometry(0.5, 1.2, 0.02), new THREE.MeshStandardMaterial({ color: 0xdad2c4, roughness: 0.9 }), wx - 0.28, h * 0.55, d / 2 + 0.07, false));
  }
  // front door + steps + porch light
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x54341f, roughness: 0.55, metalness: 0.05 });
  g.add(mesh(new THREE.BoxGeometry(0.98, 2.12, 0.1), pbr(T.woodTexture('#6b4a2c', 3), { roughness: 0.55, normalStrength: 1.2 }), w / 4, 1.06, d / 2 + 0.05));
  g.add(mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.28, metalness: 0.9 }), w / 4 + 0.34, 1.02, d / 2 + 0.12));
  const step = mesh(new THREE.BoxGeometry(1.5, 0.16, 0.7), pbr(T.concreteTexture(), { roughness: 0.95 }), w / 4, 0.08, d / 2 + 0.42);
  g.add(step);
  const porch = new THREE.PointLight(0xffcf94, 0, 11, 1.7);
  porch.position.set(w / 4 + 0.95, 2.15, d / 2 + 0.1);
  g.add(porch);
  g.add(mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe4b8 }), porch.position.x, porch.position.y, porch.position.z, false, false));
  (g.userData as { porchLight?: THREE.PointLight }).porchLight = porch;
  // garage door with panel relief
  const garageMat = pbr(T.sidingTexture('#dfe2e4'), { roughness: 0.45, metalness: 0.15, normalStrength: 1.4 });
  g.add(mesh(new THREE.BoxGeometry(w * 0.46, 2.45, 0.16), garageMat, -w / 4, 1.22, d / 2 + 0.06));
  for (let r = 0; r < 4; r++) g.add(mesh(new THREE.BoxGeometry(w * 0.44, 0.05, 0.04), new THREE.MeshStandardMaterial({ color: 0xb9bdc0, roughness: 0.5, metalness: 0.2 }), -w / 4, 0.45 + r * 0.55, d / 2 + 0.15, false));
  // driveway with expansion joints
  const drive = mesh(new THREE.BoxGeometry(w * 0.5, 0.07, 6.4), pbr(T.concreteTexture(), { roughness: 0.94, normalStrength: 2.4 }), -w / 4, 0.035, d / 2 + 3.3, false, true);
  g.add(drive);
  // parked car
  if (rng.next() > 0.42) {
    const car = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(rng.next(), 0.42, 0.30), roughness: 0.22, metalness: 0.55, envMapIntensity: 1.3 });
    car.add(mesh(new THREE.BoxGeometry(1.82, 0.62, 4.3), paint, 0, 0.6, 0));
    car.add(mesh(new THREE.BoxGeometry(1.6, 0.52, 2.1), new THREE.MeshStandardMaterial({ color: 0x141a22, roughness: 0.1, metalness: 0.4, envMapIntensity: 1.6 }), 0, 1.14, -0.2));
    const wheelG = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 16);
    const wheelM = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.85 });
    const rimM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.9 });
    for (const [wx, wz] of [[-0.9, 1.45], [0.9, 1.45], [-0.9, -1.45], [0.9, -1.45]] as const) {
      const wh = new THREE.Mesh(wheelG, wheelM); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.33, wz); car.add(wh);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.235, 10), rimM); rim.rotation.z = Math.PI / 2; rim.position.copy(wh.position); car.add(rim);
    }
    for (const s of [-1, 1]) car.add(mesh(new THREE.BoxGeometry(0.28, 0.1, 0.06), new THREE.MeshStandardMaterial({ color: 0xffe9c9, emissive: 0xffd9a0, emissiveIntensity: 0.25, roughness: 0.3 }), s * 0.62, 0.7, 2.16, false));
    car.position.set(-w / 4, 0, d / 2 + 3.4);
    g.add(car);
  }
  // mailbox + house number
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.15, 8), pbr(T.woodTexture('#6a5238', 2), { roughness: 0.9 }), w / 2 - 0.6, 0.57, d / 2 + 1.4));
  g.add(mesh(new THREE.BoxGeometry(0.52, 0.26, 0.3), new THREE.MeshStandardMaterial({ color: 0x274a86, roughness: 0.42, metalness: 0.35 }), w / 2 - 0.6, 1.25, d / 2 + 1.4));
  // waste bin by the garage
  g.add(mesh(new THREE.BoxGeometry(0.62, 0.8, 0.44), new THREE.MeshStandardMaterial({ color: 0x2f3a2f, roughness: 0.8 }), -w / 2 + 0.9, 0.4, d / 2 + 1.1));
  g.add(mesh(new THREE.BoxGeometry(0.66, 0.08, 0.48), new THREE.MeshStandardMaterial({ color: 0x1d241d, roughness: 0.7 }), -w / 2 + 0.9, 0.83, d / 2 + 1.1));
  return g;
}

function tree(rng: RNG, kind: 'oak' | 'maple' | 'pine'): THREE.Group {
  const g = new THREE.Group();
  const trunkH = kind === 'pine' ? rng.range(3.4, 5.2) : rng.range(2.4, 3.8);
  const bark = pbr(T.woodTexture(kind === 'pine' ? '#4a3626' : '#5a4230', 3), { roughness: 0.96, normalStrength: 1.8 });
  const trunk = mesh(new THREE.CylinderGeometry(0.16, 0.32, trunkH, 9), bark, 0, trunkH / 2, 0);
  g.add(trunk);
  // root flare
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.28, 9), bark, 0, 0.14, 0));
  const leafColors = kind === 'maple' ? [0x8aa83a, 0xc07a2a, 0xcf5a2a, 0x6f9438] : [0x4f8a3e, 0x3d6b30, 0x619f4a, 0x2f5a2a];
  if (kind === 'pine') {
    for (let i = 0; i < 4; i++) {
      const cone = mesh(new THREE.ConeGeometry(2.3 - i * 0.5, 2.4, 11), new THREE.MeshStandardMaterial({ color: 0x2e5a34, roughness: 0.93, flatShading: true, envMapIntensity: 0.3 }), 0, trunkH + 0.6 + i * 1.15, 0);
      cone.rotation.y = rng.next() * 3;
      g.add(cone);
    }
  } else {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const s = rng.range(1.1, 2.1);
      const blob = mesh(new THREE.IcosahedronGeometry(s, 1), new THREE.MeshStandardMaterial({
        color: leafColors[Math.floor(rng.next() * leafColors.length)], roughness: 0.9, flatShading: true, envMapIntensity: 0.35,
      }), rng.range(-1.4, 1.4), trunkH + rng.range(0.4, 2.4), rng.range(-1.4, 1.4));
      blob.scale.set(1, rng.range(0.7, 0.95), 1);
      g.add(blob);
    }
  }
  return g;
}

const FIELD_SIZE = 420;   // metres, one square of cans that runs out under the fog
const FIELD_TILE = 5.2;   // metres per can-mat tile
const FIELD_SEG = 168;    // grid resolution of that square

const smooth01 = (v: number) => { const t = THREE.MathUtils.clamp(v, 0, 1); return t * t * (3 - 2 * t); };

/** Low-frequency mound field, deliberately coarse so the plain rolls instead of rippling. */
function mound(x: number, z: number): number {
  return (
    Math.sin(x * 0.031 + 1.7) * Math.cos(z * 0.027 - 0.9) * 0.55 +
    Math.sin(x * 0.071 - 0.4) * Math.sin(z * 0.063 + 2.1) * 0.3 +
    Math.cos((x + z) * 0.019) * 0.35
  );
}

/**
 * How buried a point is in the can plain: 0 on the player's own lot and on the street corridor,
 * 1 out in the open. The lot stays walkable and empty so the pile in front of the shed reads as
 * *your* pile, while everything beyond the fence line is cans as far as the eye can see.
 */
export function fieldCoverage(x: number, z: number): number {
  const ex = Math.max(0, Math.abs(x) - (LOT_W / 2 - 1.5));
  const ez = Math.max(0, Math.abs(z) - (LOT_D / 2 - 1.5));
  let cov = smooth01(Math.hypot(ex, ez) / 11);
  // the sidewalk + road in front stay clear, the plain returns on the far side of the street
  if (z > 10 && Math.abs(x) < 70) cov *= smooth01((z - 27) / 15);
  return cov;
}

/**
 * Cans banked hard against the shed's sides and back, tapering out into the plain. The doorway and
 * the little apron in front of it stay clear, as does the pocket around the shop board, or the two
 * things you have to walk to would end up buried.
 */
function shedSkirt(x: number, z: number): number {
  if (Math.hypot(x - 2.75, z + 8.3) < 2.8) return 0;      // shop board pocket
  if (z > -8.2 && Math.abs(x) < 3.6) return 0;             // entrance + path
  // distance outside the shed footprint. Zero means the point is *inside* the barn — the workshop
  // floor has to stay clear, or the plain buries the press and the whole interior reads as cans.
  const dx = Math.max(0, Math.abs(x) - SHED.w / 2 - 0.1);
  const dz = Math.max(0, Math.abs(z - SHED.z) - SHED.d / 2 - 0.1);
  const d = Math.hypot(dx, dz);
  if (d < 0.45) return 0;
  if (d > 13) return 0;
  const moundAt = Math.max(0.35, 1.55 + mound(x, z) * 0.5);
  return smooth01((d - 0.45) / 1.4) * (1 - smooth01((d - 0.45) / 12)) * moundAt;
}

/**
 * A shallow carpet of cans across the yard itself, so the player is always wading in cans rather
 * than walking on grass between them. Kept under knee height (0.34 m) because the walkable ground is
 * still the terrain: the feet disappear into it, which is exactly the read the genre gets right.
 * The shed, the doorway apron and the shop board stay clear.
 */
function lotCarpet(x: number, z: number): number {
  if (Math.abs(x) > LOT_W / 2 - 0.6 || z > LOT_D / 2 - 1.2 || z < -LOT_D / 2 + 0.4) return 0;
  if (Math.abs(x) < SHED.w / 2 + 0.5 && z < SHED.z + SHED.d / 2 + 0.9 && z > SHED.z - SHED.d / 2 - 0.5) return 0;
  if (z > SHED.z + SHED.d / 2 && Math.abs(x) < 2.2) return 0;            // threshold + mat
  // no pocket round the shop board: cans burying the bottoms of its posts is exactly right, and the
  // board itself sits 0.95 m up. The tall bank stays clear of it (see shedSkirt).
  if (Math.hypot(x - 0, z - (LOT_D / 2 - 2)) < 2.6) return 0;             // keep the gate end readable
  return 0.3 + mound(x * 1.6, z * 1.6) * 0.07 + Math.sin(x * 3.1) * 0.012;
}

/** Surface height of the can plain at (x, z), in metres above the terrain. */
export function fieldHeight(x: number, z: number): number {
  const skirt = shedSkirt(x, z);
  const carpet = lotCarpet(x, z);
  const cov = fieldCoverage(x, z);
  const plain = cov <= 0.001 ? 0 : cov * Math.max(0.15, 1.05 + smooth01(Math.hypot(x, z) / 110) * 1.35 + mound(x, z) * 0.95);
  return Math.max(plain, skirt, carpet);
}

/**
 * The plain of cans that surrounds the lot and runs to the horizon — the single strongest read of
 * "a plot buried in a million cans". One heightfield mesh, one tiled can mat, no extra draw calls.
 */
function canField(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(FIELD_SIZE, FIELD_SIZE, FIELD_SEG, FIELD_SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, fieldHeight(x, z) - 0.03);
  }
  geo.computeVertexNormals();
  const rep = FIELD_SIZE / FIELD_TILE;
  const mat = pbr(T.canFieldTexture(rep, rep), {
    roughness: 0.52, metalness: 0.3, normalStrength: 1.1, envMapIntensity: 0.85, roughBase: 0.5, roughVar: 0.4,
  });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true; m.castShadow = false;
  m.name = 'canField';
  return m;
}

/** Ground patch with height-following geometry so the pile sits on it cleanly. */
function lotGround(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(260, 260, 80, 80);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const rng = new RNG(808);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const inside = Math.abs(x) < LOT_W / 2 + 1 && Math.abs(z) < LOT_D / 2 + 1;
    const m = CanInventory.heightAt(x, z);
    // gentle undulation outside the lot, dead flat inside (so the pile reads as intentional)
    const n = inside ? 0 : Math.sin(x * 0.13) * Math.cos(z * 0.11) * 0.14 + rng.next() * 0.03;
    // anywhere the can plain covers, the terrain dips below it so no grass shows through the cans
    const covered = Math.max(fieldCoverage(x, z), fieldHeight(x, z) > 0.05 ? 1 : 0);
    const under = covered > 0.02 ? -0.2 * covered : 0;
    pos.setY(i, Math.max(n, m > 0.2 ? 0 : n) - 0.012 + under);
  }
  geo.computeVertexNormals();
  const m = pbr(T.grassTexture(), { roughness: 0.97, normalStrength: 0.35, envMapIntensity: 0.3, roughBase: 0.94, roughVar: 0.08 });
  const g = new THREE.Mesh(geo, m);
  g.receiveShadow = true;
  return g;
}

export function buildWorld(vegDensity = 1): WorldRefs {
  const rng = new RNG(2024);
  const group = new THREE.Group();
  const streetLights: THREE.PointLight[] = [];
  const porchLights: THREE.PointLight[] = [];
  const nightWindows: THREE.MeshStandardMaterial[] = [];
  const wetMaterials: THREE.MeshStandardMaterial[] = [];
  const trees: THREE.Group[] = [];

  group.add(lotGround());
  group.add(canField());

  // ---- street, sidewalk, curb, markings ----
  const roadMat = pbr(T.asphaltTexture(), { roughness: 0.88, normalStrength: 0.8, envMapIntensity: 0.5, roughBase: 0.84, roughVar: 0.18 });
  wetMaterials.push(roadMat);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(280, 9), roadMat);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, LOT_D / 2 + 6.5); road.receiveShadow = true; group.add(road);
  // sidewalk slabs with real joints
  const walkMat = pbr(T.concreteTexture(), { roughness: 0.95, normalStrength: 0.7, envMapIntensity: 0.35, roughBase: 0.9, roughVar: 0.15 });
  wetMaterials.push(walkMat);
  for (let i = -14; i <= 14; i++) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.12, 2.1), walkMat);
    slab.position.set(i * 5, 0.06, LOT_D / 2 + 1.2); slab.receiveShadow = true; slab.castShadow = false;
    slab.rotation.y = (rng.next() - 0.5) * 0.004;
    slab.rotation.z = (rng.next() - 0.5) * 0.006; // settled slabs
    group.add(slab);
  }
  const curbMat = pbr(T.concreteTexture(), { roughness: 0.9, normalStrength: 2.0 });
  group.add(mesh(new THREE.BoxGeometry(280, 0.16, 0.34), curbMat, 0, 0.08, LOT_D / 2 + 2.35, false, true));
  // worn centre line + edge lines
  const lineM = new THREE.MeshStandardMaterial({ color: 0xcbb84a, roughness: 0.7, metalness: 0.05 });
  for (let i = -20; i <= 20; i++) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.16), lineM);
    dash.rotation.x = -Math.PI / 2; dash.position.set(i * 6.5, 0.045, LOT_D / 2 + 6.5); group.add(dash);
  }

  // ---- player lot: driveway, path, edging ----
  const pdrive = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.09, 9), walkMat);
  pdrive.position.set(4.6, 0.05, LOT_D / 2 - 4.5); pdrive.receiveShadow = true; group.add(pdrive);
  wetMaterials.push(pdrive.material as THREE.MeshStandardMaterial);
  const path = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 13), walkMat);
  path.position.set(0, 0.05, -1.6); path.receiveShadow = true; group.add(path);
  // grass-to-path edging
  for (const s of [-1, 1]) group.add(mesh(new THREE.BoxGeometry(0.1, 0.12, 13), pbr(T.woodTexture('#4a3a2a', 2), { roughness: 0.95 }), s * 0.9, 0.06, -1.6, false, true));

  // ---- side fences with pickets ----
  const fenceMat = pbr(T.woodTexture('#9a7a58', 5), { roughness: 0.92, normalStrength: 1.4 });
  for (const side of [-1, 1]) {
    const rail = mesh(new THREE.BoxGeometry(0.09, 0.14, LOT_D), fenceMat, side * LOT_W / 2, 1.24, 0);
    group.add(rail);
    group.add(mesh(new THREE.BoxGeometry(0.09, 0.14, LOT_D), fenceMat, side * LOT_W / 2, 0.5, 0));
    const picket = new THREE.BoxGeometry(0.05, 1.5, 0.16);
    for (let z = -LOT_D / 2 + 0.2; z < LOT_D / 2; z += 0.26) {
      const p = new THREE.Mesh(picket, fenceMat);
      p.position.set(side * LOT_W / 2, 0.75, z + (rng.next() - 0.5) * 0.02);
      p.rotation.z = (rng.next() - 0.5) * 0.03;
      p.castShadow = true; p.receiveShadow = true;
      group.add(p);
    }
    for (let z = -LOT_D / 2; z <= LOT_D / 2; z += 5) group.add(mesh(new THREE.BoxGeometry(0.13, 1.75, 0.13), fenceMat, side * LOT_W / 2, 0.87, z));
  }
  // front yard low hedge along the lot line
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3f6b34, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 12; i++) {
    const h = mesh(new THREE.IcosahedronGeometry(rng.range(0.42, 0.6), 1), hedgeMat, -LOT_W / 2 + 1 + i * 1.7, 0.4, LOT_D / 2 - 0.9);
    h.scale.y = 0.75; group.add(h);
  }

  // ---- neighbouring houses ----
  const sidings = ['#c9b8a3', '#9fbcd4', '#dcd4c4', '#b6cfb0', '#e0c8b8', '#cfc8bc', '#a8b0b8'].map((c) => T.sidingTexture(c));
  const roofT = T.roofTexture();
  const houseSpots: [number, number][] = [[-LOT_W, 0], [LOT_W, 0], [-LOT_W, -LOT_D], [LOT_W, -LOT_D], [-LOT_W, LOT_D], [LOT_W, LOT_D], [0, -LOT_D - 6], [-LOT_W * 2, 0], [LOT_W * 2, 0], [-LOT_W, -LOT_D * 2], [LOT_W, -LOT_D * 2]];
  for (const [hx, hz] of houseSpots) {
    const h = house(rng, LOT_W * 0.55, 9, rng.range(4.4, 6.2), sidings[Math.floor(rng.next() * sidings.length)], roofT, nightWindows);
    h.position.set(hx, fieldHeight(hx, hz) * 0.55, hz); // settle them into the cans rather than floating over them
    if (hz > 0) h.rotation.y = Math.PI;
    const pl = (h.userData as { porchLight?: THREE.PointLight }).porchLight;
    if (pl) porchLights.push(pl);
    group.add(h);
    const ao = aoDecal(7, 0.45, 1.5);
    ao.position.set(hx, fieldHeight(hx, hz) * 0.55 + 0.012, hz);
    group.add(ao);
  }

  // ---- vegetation ----
  const kinds: ('oak' | 'maple' | 'pine')[] = ['oak', 'maple', 'pine'];
  for (let i = 0; i < Math.floor(30 * vegDensity); i++) {
    const t = tree(rng, kinds[Math.floor(rng.next() * 3)]);
    let x = rng.range(-78, 78), z = rng.range(-64, 64);
    if (Math.abs(x) < LOT_W / 2 + 3 && Math.abs(z) < LOT_D / 2 + 3) x += (x > 0 ? 1 : -1) * (LOT_W / 2 + 6);
    t.position.set(x, fieldHeight(x, z) - 0.15, z); // trunks disappear into the plain, crowns poke over it
    t.scale.setScalar(rng.range(0.8, 1.45));
    t.rotation.y = rng.next() * 6.28;
    group.add(t); trees.push(t);
  }
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x35602c, roughness: 0.95, flatShading: true, envMapIntensity: 0.5 });
  for (let i = 0; i < 55 * vegDensity; i++) {
    let x = rng.range(-64, 64), z = rng.range(-56, 56);
    if (Math.abs(x) < LOT_W / 2 && Math.abs(z) < LOT_D / 2) continue;
    if (fieldCoverage(x, z) > 0.25) continue; // no shrubs growing out of a can dump
    const b = mesh(new THREE.IcosahedronGeometry(rng.range(0.32, 0.85), 0), bushMat, x, 0.28, z);
    b.scale.y = 0.72; group.add(b);
  }
  // scattered stones + weeds + fallen cans-as-litter are avoided (all cans live in the pile)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d8f92, roughness: 0.85, flatShading: true });
  for (let i = 0; i < 26; i++) {
    const sx2 = rng.range(-22, 22), sz2 = rng.range(-20, 22);
    if (fieldCoverage(sx2, sz2) > 0.2) continue;
    const st = mesh(new THREE.DodecahedronGeometry(rng.range(0.08, 0.2), 0), stoneMat, sx2, 0.05, sz2, true, true);
    st.scale.y = 0.6; group.add(st);
  }

  // ---- utility poles, lines, streetlights ----
  const poleMat = pbr(T.woodTexture('#4a3826', 2), { roughness: 0.95, normalStrength: 1.4 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe6bd });
  const lineMat = new THREE.LineBasicMaterial({ color: 0x0b0b0d });
  for (let i = -2; i <= 2; i++) {
    const px = i * 30;
    group.add(mesh(new THREE.CylinderGeometry(0.13, 0.17, 8.6, 9), poleMat, px, 4.3, LOT_D / 2 + 9.4));
    group.add(mesh(new THREE.BoxGeometry(2.4, 0.11, 0.11), poleMat, px, 8.0, LOT_D / 2 + 8.6));
    group.add(mesh(new THREE.BoxGeometry(1.5, 0.09, 0.09), poleMat, px, 7.3, LOT_D / 2 + 8.6));
    const lamp = new THREE.PointLight(0xffc98a, 0, 26, 1.7);
    lamp.position.set(px, 7.75, LOT_D / 2 + 7.9); group.add(lamp); streetLights.push(lamp);
    group.add(mesh(new THREE.BoxGeometry(0.3, 0.1, 0.6), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.6, metalness: 0.5 }), px, 7.9, LOT_D / 2 + 7.9, false, false));
    group.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), bulbMat, px, 7.72, LOT_D / 2 + 7.9, false, false));
  }
  for (const off of [-0.9, -0.3, 0.3, 0.9]) {
    const pts: THREE.Vector3[] = [];
    for (let i = -2; i <= 2; i++) for (let s = 0; s <= 10; s++) {
      const tt = s / 10;
      pts.push(new THREE.Vector3(i * 30 + tt * 30, 8.0 - Math.sin(tt * Math.PI) * 1.05, LOT_D / 2 + 8.6 + off));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }
  // fire hydrant + neighbour lawn ornament
  const hydrant = new THREE.Group();
  const hMat = new THREE.MeshStandardMaterial({ color: 0xb8352a, roughness: 0.45, metalness: 0.35 });
  hydrant.add(mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.72, 12), hMat, 0, 0.36, 0));
  hydrant.add(mesh(new THREE.SphereGeometry(0.15, 12, 10), hMat, 0, 0.76, 0));
  for (const s of [-1, 1]) hydrant.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 8), hMat, s * 0.17, 0.5, 0));
  hydrant.position.set(-8.2, 0, LOT_D / 2 + 2.9);
  group.add(hydrant);

  // ================= PLAYER SHED (4×5×3, open front, never upgraded) =================
  // Painted like the agricultural sheds these yards actually use: oxide-red barn boards, pale
  // trim boards at every corner and opening, a gabled shingle roof with a real overhang, and a
  // pair of cross-braced plank doors strapped open against the wall.
  const shed = new THREE.Group();
  const shedW = SHED.w, shedD = SHED.d, shedH = SHED.h;
  const shedZ = SHED.z;
  const frontZ = shedZ + shedD / 2;          // z = -8.5, the open front
  const backZ = shedZ - shedD / 2;           // z = -13.5
  const barn = pbr(T.barnSidingTexture('#9e3a2b'), { roughness: 0.78, normalStrength: 1.7, envMapIntensity: 0.85, roughBase: 0.76, roughVar: 0.26, tint: 0xffd9cb });
  const trim = pbr(T.woodTexture('#efe9dc', 3), { roughness: 0.66, normalStrength: 1.1, envMapIntensity: 0.7 });
  const darkTrim = pbr(T.woodTexture('#3b2f26', 3), { roughness: 0.8, normalStrength: 1.4 });
  const inner = pbr(T.woodTexture('#a07a4e', 12), { roughness: 0.92, normalStrength: 1.7 });
  const floorMat = pbr(T.woodTexture('#8a6a48', 9), { roughness: 0.92, normalStrength: 1.5, envMapIntensity: 0.35 });
  wetMaterials.push(floorMat);

  // stone footing the barn is raised on
  const footing = pbr(T.concreteTexture(), { roughness: 0.97, normalStrength: 1.4, roughBase: 0.92, roughVar: 0.15 });
  shed.add(mesh(new THREE.BoxGeometry(shedW + 0.36, 0.24, shedD + 0.36), footing, 0, 0.12, shedZ, false, true));
  // plank floor
  const floor = mesh(new THREE.BoxGeometry(shedW, 0.12, shedD), floorMat, 0, 0.3, shedZ, false, true);
  shed.add(floor);
  // worn grain + a few dark scuffs on the boards
  for (let i = 0; i < 6; i++) {
    const st = new THREE.Mesh(new THREE.CircleGeometry(rng.range(0.18, 0.46), 12), new THREE.MeshStandardMaterial({ color: 0x2b2b28, roughness: 0.45, metalness: 0.1, transparent: true, opacity: 0.5 }));
    st.rotation.x = -Math.PI / 2; st.position.set(rng.range(-1.5, 1.5), 0.368, shedZ + rng.range(-2, 2)); shed.add(st);
  }

  // walls: barn boards outside, wider planks inside, with the front left open
  shed.add(mesh(new THREE.BoxGeometry(shedW, shedH, 0.14), barn, 0, shedH / 2 + 0.24, backZ));
  for (const side of [-1, 1]) shed.add(mesh(new THREE.BoxGeometry(0.14, shedH, shedD), barn, side * shedW / 2, shedH / 2 + 0.24, shedZ));
  shed.add(mesh(new THREE.BoxGeometry(shedW - 0.02, shedH - 0.05, 0.04), inner, 0, shedH / 2 + 0.24, backZ + 0.1, false, true));
  for (const side of [-1, 1]) shed.add(mesh(new THREE.BoxGeometry(0.04, shedH - 0.05, shedD - 0.1), inner, side * (shedW / 2 - 0.1), shedH / 2 + 0.24, shedZ, false, true));
  // pale trim boards: corner casings + a water table at the base
  for (const sx of [-1, 1]) {
    shed.add(mesh(new THREE.BoxGeometry(0.18, shedH + 0.1, 0.2), trim, sx * (shedW / 2 - 0.02), shedH / 2 + 0.24, backZ + 0.06, true, true));
    for (const sz of [-1, 1]) shed.add(mesh(new THREE.BoxGeometry(0.2, shedH + 0.1, 0.18), trim, sx * (shedW / 2 - 0.02), shedH / 2 + 0.24, shedZ + sz * (shedD / 2 - 0.4), true, true));
    shed.add(mesh(new THREE.BoxGeometry(0.24, 0.2, shedD + 0.3), trim, sx * (shedW / 2 + 0.02), 0.34, shedZ, true, true)); // water table
  }

  // gabled shingle roof with a deep overhang, ridge cap and board fascia
  const roofM = pbr(T.roofTexture(), { roughness: 0.86, normalStrength: 1.8, envMapIntensity: 0.8, roughBase: 0.84, roughVar: 0.24, tint: 0xc3b6ae });
  wetMaterials.push(roofM);
  const roofH = 1.25, eaveY = shedH + 0.24;
  const slope = Math.hypot(shedW / 2 + 0.62, roofH);
  for (const side of [-1, 1]) {
    const panel = mesh(new THREE.BoxGeometry(slope, 0.09, shedD + 1.25), roofM, side * (shedW / 4 + 0.14), eaveY + roofH / 2 - 0.04, shedZ);
    panel.rotation.z = side * Math.atan2(roofH, shedW / 2 + 0.62) * -1;
    shed.add(panel);
    // board-cut soffit under the eaves
    shed.add(mesh(new THREE.BoxGeometry(slope * 0.5, 0.05, shedD + 1.1), inner, side * (shedW / 4 + 0.05), eaveY - 0.07, shedZ, false, true));
  }
  shed.add(mesh(new THREE.BoxGeometry(0.26, 0.14, shedD + 1.3), darkTrim, 0, eaveY + roofH + 0.02, shedZ)); // ridge
  for (const side of [-1, 1]) shed.add(mesh(new THREE.BoxGeometry(0.07, 0.22, shedD + 1.25), trim, side * (shedW / 2 + 0.55), eaveY + roofH * (0.5 - 0.5) - 0.02, shedZ, false, false)); // verge boards
  // gable ends closed in above the walls, barn boards set in a trim frame
  for (const gz of [backZ - 0.02, frontZ + 0.02]) {
    const gShape = new THREE.Shape();
    gShape.moveTo(-shedW / 2, 0); gShape.lineTo(shedW / 2, 0); gShape.lineTo(0, roofH + 0.05); gShape.closePath();
    const gm = mesh(new THREE.ExtrudeGeometry(gShape, { depth: 0.1, bevelEnabled: false }), gz < 0 ? barn : inner, 0, eaveY, gz - 0.05);
    shed.add(gm);
  }
  // rafters visible under the roof from the doorway
  for (let z = -shedD / 2 + 0.35; z < shedD / 2; z += 0.85) {
    shed.add(mesh(new THREE.BoxGeometry(shedW - 0.1, 0.11, 0.11), darkTrim, 0, eaveY - 0.14, shedZ + z, false, false));
  }
  shed.add(mesh(new THREE.BoxGeometry(shedW - 0.05, 0.13, 0.13), darkTrim, 0, eaveY - 0.14, shedZ, false, false)); // ridge purlin

  // ---- the opening: jamb + header trim, then two doors strapped wide open ----
  const doorW = 1.5;
  shed.add(mesh(new THREE.BoxGeometry(doorW * 2 + 0.4, 0.2, 0.26), trim, 0, 2.52, frontZ + 0.03));   // header
  for (const sx of [-1, 1]) shed.add(mesh(new THREE.BoxGeometry(0.22, 2.3, 0.26), trim, sx * (doorW + 0.11), 1.4, frontZ + 0.03)); // jambs
  shed.add(mesh(new THREE.BoxGeometry(doorW * 2 + 0.5, 0.07, 0.3), darkTrim, 0, 0.36, frontZ + 0.05, false, true)); // threshold
  const doorMat = pbr(T.woodTexture('#6f5a44', 4), { roughness: 0.9, normalStrength: 1.8, envMapIntensity: 0.4 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e2124, roughness: 0.55, metalness: 0.7 });
  for (const sx of [-1, 1]) {
    const door = new THREE.Group();
    door.add(mesh(new THREE.BoxGeometry(doorW, 2.2, 0.07), doorMat, sx * doorW / 2, 1.1, 0));
    // boards laid across the door
    for (let i = 1; i < 4; i++) door.add(mesh(new THREE.BoxGeometry(0.03, 2.16, 0.02), darkTrim, sx * (i * doorW / 4), 1.1, 0.04, false, false));
    door.add(mesh(new THREE.BoxGeometry(doorW * 0.9, 0.05, 0.02), darkTrim, sx * doorW / 2, 0.1, 0.04, false, false));
    door.add(mesh(new THREE.BoxGeometry(doorW * 0.9, 0.05, 0.02), darkTrim, sx * doorW / 2, 2.1, 0.04, false, false));
    const brace = mesh(new THREE.BoxGeometry(1.9, 0.09, 0.025), darkTrim, sx * doorW / 2, 1.1, 0.045, false, false);
    brace.rotation.z = sx * 0.62; door.add(brace); // diagonal brace
    // strap hinges
    for (const hy of [0.45, 1.75]) door.add(mesh(new THREE.BoxGeometry(doorW * 0.85, 0.07, 0.05), ironMat, sx * doorW * 0.42, hy, 0.05, false, false));
    door.children[door.children.length - 1].rotation.z = sx * 0.05;
    // hinge hardware into the jamb
    const pivot = new THREE.Object3D();
    pivot.position.set(sx * (doorW + 0.02), 0, frontZ + 0.1);
    pivot.rotation.y = -sx * (Math.PI / 2 + 0.18);    // swung out flat, clear of the opening
    pivot.add(door);
    shed.add(pivot);
    // door stop + hook so it stays open
    shed.add(mesh(new THREE.BoxGeometry(0.07, 0.1, 0.16), ironMat, sx * (doorW + 0.2), 1.15, frontZ - 0.12, false, false));
  }

  // side windows: cased openings with warm glass that lights up after dark
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1d2733, roughness: 0.14, metalness: 0.15, emissive: new THREE.Color(0xffd9a0), emissiveIntensity: 0, envMapIntensity: 0.9 });
  nightWindows.push(winMat);
  for (const side of [-1, 1]) {
    const wx = side * (shedW / 2 + 0.01);
    shed.add(mesh(new THREE.BoxGeometry(0.06, 1.06, 0.9), winMat, wx, 1.72, shedZ - 0.6, false, false));
    shed.add(mesh(new THREE.BoxGeometry(0.1, 1.22, 0.14), trim, wx, 1.72, shedZ - 0.6 - 0.52, false, false));
    shed.add(mesh(new THREE.BoxGeometry(0.1, 1.22, 0.14), trim, wx, 1.72, shedZ - 0.6 + 0.52, false, false));
    shed.add(mesh(new THREE.BoxGeometry(0.1, 0.14, 1.18), trim, wx, 1.72 + 0.6, shedZ - 0.6, false, false));
    shed.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 1.2), trim, wx, 1.06, shedZ - 0.6, false, true)); // sill
    shed.add(mesh(new THREE.BoxGeometry(0.04, 1.0, 0.05), trim, wx + side * 0.03, 1.72, shedZ - 0.6, false, false)); // muntin
  }

  // ---- lighting: a gooseneck lantern over the door + the workshop pendant ----
  const workshopLight = new THREE.PointLight(0xffdca8, 20, 13, 1.6);
  workshopLight.position.set(0, 2.5, shedZ + 0.3);
  shed.add(workshopLight);
  // daylight pushing into the shed through the open front — without it every interior surface
  // including the red press reads as flat black against the bright yard
  const daySpill = new THREE.PointLight(0xcfe2f4, 9, 9, 1.5);
  daySpill.position.set(0, 2.05, frontZ - 1.1);
  shed.add(daySpill);
  const daySpill2 = new THREE.PointLight(0xcfe2f4, 5, 7, 1.6);
  daySpill2.position.set(0, 1.4, frontZ - 2.6);
  shed.add(daySpill2);
  shed.add(mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffc476 }), workshopLight.position.x, workshopLight.position.y, workshopLight.position.z, false, false));
  shed.add(mesh(new THREE.ConeGeometry(0.22, 0.16, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x2e3236, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide }), workshopLight.position.x, workshopLight.position.y + 0.11, workshopLight.position.z, false, false));
  shed.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6), new THREE.MeshBasicMaterial({ color: 0x101010 }), workshopLight.position.x, workshopLight.position.y + 0.42, workshopLight.position.z, false, false));
  const lantern = new THREE.PointLight(0xffcf94, 0, 13, 1.7);
  const arm = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.45, metalness: 0.75 });
  shed.add(mesh(new THREE.BoxGeometry(0.055, 0.055, 0.5), arm, 0, 2.62, frontZ + 0.26, false, false));
  shed.add(mesh(new THREE.BoxGeometry(0.055, 0.34, 0.055), arm, 0, 2.46, frontZ + 0.48, false, false));
  const lampGlobe = mesh(new THREE.SphereGeometry(0.085, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe9c4 }), 0, 2.28, frontZ + 0.48, false, false);
  shed.add(lampGlobe);
  shed.add(mesh(new THREE.ConeGeometry(0.12, 0.09, 12, 1, true), arm, 0, 2.38, frontZ + 0.48, false, false));
  lantern.position.copy(lampGlobe.position);
  shed.add(lantern);
  porchLights.push(lantern);
  // red mat at the threshold
  shed.add(mesh(new THREE.BoxGeometry(1.9, 0.03, 0.9), pbr(T.woodTexture('#8e2f2a', 6), { roughness: 0.97, normalStrength: 2.2 }), 0, 0.375, frontZ + 0.62, false, true));

  // Studio Javid sign — physical plaque over the doorway, facing the yard (exact: javiiid.ir)
  const frame = pbr(T.woodTexture('#3a2a1c', 2), { roughness: 0.85, normalStrength: 1.8 });
  const signTex = T.studioSignTexture();
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.05, 0.06),
    [frame, frame, frame, frame, pbr(signTex, { roughness: 0.42, metalness: 0.25, envMapIntensity: 1.2 }), frame],
  );
  sign.position.set(0, 2.45, frontZ - 0.12);   // hung on the inside face of the front gable
  sign.castShadow = true; shed.add(sign);
  shed.add(mesh(new THREE.BoxGeometry(2.16, 1.2, 0.04), pbr(T.woodTexture('#d4af37', 2), { roughness: 0.35, metalness: 0.8, envMapIntensity: 1.6 }), 0, 2.45, frontZ - 0.15, false, false));
  const screwM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.95 });
  for (const [sx, sy] of [[-0.92, 0.44], [0.92, 0.44], [-0.92, -0.44], [0.92, -0.44]] as const) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), screwM);
    screw.rotation.x = Math.PI / 2; screw.position.set(sx, 2.45 + sy, frontZ - 0.08); shed.add(screw);
  }
  const signSpot = new THREE.SpotLight(0xffe2b0, 0, 4.5, 0.6, 0.5, 1.4);
  signSpot.position.set(0, 2.6, frontZ + 0.5);
  signSpot.target.position.set(0, 2.45, frontZ - 0.12);
  shed.add(signSpot); shed.add(signSpot.target);
  (shed.userData as { signSpot?: THREE.SpotLight }).signSpot = signSpot;

  // equipment anchors
  const crusherAnchor = new THREE.Object3D();
  crusherAnchor.position.set(0, 0.14, shedZ - 1.2);
  shed.add(crusherAnchor);
  const vacuumAnchor = new THREE.Object3D(); vacuumAnchor.position.set(-1.45, 0.14, shedZ - 1.5); shed.add(vacuumAnchor);
  const conveyorAnchor = new THREE.Object3D(); conveyorAnchor.position.set(1.42, 0.14, shedZ); shed.add(conveyorAnchor);

  // shop board beside the entrance, propped against the door casing
  const boardTex = T.shopBoardTexture();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.2, 0.07),
    [frame, frame, frame, frame, pbr(boardTex, { roughness: 0.85, normalStrength: 1.4 }), frame],
  );
  board.position.set(2.75, 1.55, shedZ + 2.7);
  board.rotation.y = -0.55; board.castShadow = true; shed.add(board);
  shed.add(mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), frame, 2.75, 0.55, shedZ + 2.7));
  shed.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.16), frame, 2.66, 0.96, shedZ + 2.62));

  // ---- interior: shelving, crates and the clutter of a working shed ---------
  const shelfMat = pbr(T.woodTexture('#8a6a48', 5), { roughness: 0.92, normalStrength: 1.5 });
  for (const sx of [-1, 1]) {
    const unit = new THREE.Group();
    unit.add(mesh(new THREE.BoxGeometry(0.34, 0.06, 1.7), shelfMat, 0, 1.35, 0));
    unit.add(mesh(new THREE.BoxGeometry(0.34, 0.06, 1.7), shelfMat, 0, 0.82, 0));
    unit.add(mesh(new THREE.BoxGeometry(0.06, 1.45, 1.7), shelfMat, sx * 0.02, 0.72, 0, false, false));
    for (const [jz, hj, col] of [[-0.55, 0.16, 0xb9bdc0], [0.1, 0.2, 0x6a8f4a], [0.68, 0.15, 0xc8a24a]] as const) {
      unit.add(mesh(new THREE.CylinderGeometry(0.075, 0.068, hj, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.35 }), 0, 1.38 + hj / 2, jz));
      unit.add(mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.6 }), 0, 1.38 + hj + 0.01, jz, false, false));
    }
    unit.add(mesh(new THREE.BoxGeometry(0.3, 0.26, 0.4), new THREE.MeshStandardMaterial({ color: 0xb03a2e, roughness: 0.5, metalness: 0.3 }), 0, 0.95, 0.5));
    unit.position.set(sx * (shedW / 2 - 0.3), 0.36, shedZ - 0.9);
    shed.add(unit);
  }
  // stacked crates against the back wall — the thing you fill and sell
  for (let i = 0; i < 3; i++) {
    const crate = new THREE.Group();
    const cw = 0.72, ch = 0.42, cd = 0.56;
    crate.add(mesh(new THREE.BoxGeometry(cw, ch, cd), shelfMat, 0, ch / 2, 0));
    for (const ry of [0.1, ch - 0.1]) crate.add(mesh(new THREE.BoxGeometry(cw + 0.02, 0.05, cd + 0.02), darkTrim, 0, ry, 0, false, false));
    crate.add(mesh(new THREE.BoxGeometry(cw + 0.03, 0.04, 0.04), darkTrim, 0, ch / 2, cd / 2, false, false));
    crate.position.set(-0.9 + i * 0.9, 0.36, backZ + 0.55);
    crate.rotation.y = (rng.next() - 0.5) * 0.08;
    shed.add(crate);
  }
  // a broom and a shovel leaning by the door, an oil can on the bench
  const handleMat = pbr(T.woodTexture('#9a7a58', 2), { roughness: 0.85 });
  for (const [tx, rot] of [[1.55, 0.12], [1.72, -0.09]] as const) {
    const stick = mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 8), handleMat, tx, 1.1, frontZ - 0.55);
    stick.rotation.x = rot; shed.add(stick);
    const head = mesh(new THREE.BoxGeometry(0.26, 0.3, 0.03), new THREE.MeshStandardMaterial({ color: 0x8f959b, roughness: 0.45, metalness: 0.7 }), tx, 0.34, frontZ - 0.5);
    head.rotation.x = rot; shed.add(head);
  }
  shed.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0x3a5a86, roughness: 0.6 }), 1.6, 0.48, shedZ + 1.6));
  // a pallet of bagged cans by the wall
  const pallet = mesh(new THREE.BoxGeometry(1.1, 0.12, 0.8), shelfMat, -1.85, 0.42, shedZ + 0.2);
  shed.add(pallet);
  for (let i = 0; i < 4; i++) {
    const bagC = mesh(new THREE.BoxGeometry(0.5, 0.26, 0.36), new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.4, metalness: 0.05, map: T.plasticCreaseTexture() }), -1.85, 0.6 + (i % 2) * 0.28, shedZ + 0.2 - 0.2 + Math.floor(i / 2) * 0.4);
    bagC.rotation.y = (rng.next() - 0.5) * 0.2; shed.add(bagC);
  }

  // ambient occlusion where the shed meets the ground
  const shedAO = aoDecal(6.4, 0.5, 0.85); shedAO.position.set(0, 0.015, shedZ); shed.add(shedAO);
  group.add(shed);

  // AO ring at the foot of the can pile so it doesn't look pasted on
  const mountainAO = aoDecal(30, 0.5, 0.72);
  mountainAO.position.set(0, 0.02, -11);
  group.add(mountainAO);

  return { group, shedCrusherAnchor: crusherAnchor, shedSign: sign, shopBoard: board, streetLights, workshopLight, porchLights, nightWindows, trees, conveyorAnchor, vacuumAnchor, wetMaterials, mountainAO };
}

export { lotGround };
