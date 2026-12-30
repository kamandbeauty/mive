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
    pos.setY(i, Math.max(n, m > 0.2 ? 0 : n) - 0.012);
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
    h.position.set(hx, 0, hz);
    if (hz > 0) h.rotation.y = Math.PI;
    const pl = (h.userData as { porchLight?: THREE.PointLight }).porchLight;
    if (pl) porchLights.push(pl);
    group.add(h);
    const ao = aoDecal(7, 0.45, 1.5);
    ao.position.set(hx, 0.012, hz);
    group.add(ao);
  }

  // ---- vegetation ----
  const kinds: ('oak' | 'maple' | 'pine')[] = ['oak', 'maple', 'pine'];
  for (let i = 0; i < Math.floor(30 * vegDensity); i++) {
    const t = tree(rng, kinds[Math.floor(rng.next() * 3)]);
    let x = rng.range(-78, 78), z = rng.range(-64, 64);
    if (Math.abs(x) < LOT_W / 2 + 3 && Math.abs(z) < LOT_D / 2 + 3) x += (x > 0 ? 1 : -1) * (LOT_W / 2 + 6);
    t.position.set(x, 0, z);
    t.scale.setScalar(rng.range(0.8, 1.45));
    t.rotation.y = rng.next() * 6.28;
    group.add(t); trees.push(t);
  }
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x35602c, roughness: 0.95, flatShading: true, envMapIntensity: 0.5 });
  for (let i = 0; i < 55 * vegDensity; i++) {
    let x = rng.range(-64, 64), z = rng.range(-56, 56);
    if (Math.abs(x) < LOT_W / 2 && Math.abs(z) < LOT_D / 2) continue;
    const b = mesh(new THREE.IcosahedronGeometry(rng.range(0.32, 0.85), 0), bushMat, x, 0.28, z);
    b.scale.y = 0.72; group.add(b);
  }
  // scattered stones + weeds + fallen cans-as-litter are avoided (all cans live in the pile)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d8f92, roughness: 0.85, flatShading: true });
  for (let i = 0; i < 26; i++) {
    const st = mesh(new THREE.DodecahedronGeometry(rng.range(0.08, 0.2), 0), stoneMat, rng.range(-22, 22), 0.05, rng.range(-20, 22), true, true);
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
  const shed = new THREE.Group();
  const shedW = SHED.w, shedD = SHED.d, shedH = SHED.h;
  const shedZ = SHED.z;
  const wood = pbr(T.woodTexture('#7a5c3e', 6), { roughness: 0.9, normalStrength: 1.5, envMapIntensity: 0.45 });
  const floorMat = pbr(T.concreteTexture(), { roughness: 0.96, normalStrength: 1.1, roughBase: 0.9, roughVar: 0.18 });
  wetMaterials.push(floorMat);
  const floor = mesh(new THREE.BoxGeometry(shedW, 0.14, shedD), floorMat, 0, 0.07, shedZ, false, true);
  shed.add(floor);
  // oil stains on the shed floor
  for (let i = 0; i < 5; i++) {
    const st = new THREE.Mesh(new THREE.CircleGeometry(rng.range(0.2, 0.5), 12), new THREE.MeshStandardMaterial({ color: 0x2b2b28, roughness: 0.45, metalness: 0.1, transparent: true, opacity: 0.6 }));
    st.rotation.x = -Math.PI / 2; st.position.set(rng.range(-1.5, 1.5), 0.145, shedZ + rng.range(-2, 2)); shed.add(st);
  }
  shed.add(mesh(new THREE.BoxGeometry(shedW, shedH, 0.12), wood, 0, shedH / 2, shedZ - shedD / 2));
  for (const side of [-1, 1]) shed.add(mesh(new THREE.BoxGeometry(0.12, shedH, shedD), wood, side * shedW / 2, shedH / 2, shedZ));
  // interior plank lining for warmth
  const inner = pbr(T.woodTexture('#93714c', 10), { roughness: 0.92, normalStrength: 1.7 });
  shed.add(mesh(new THREE.BoxGeometry(shedW - 0.02, shedH - 0.05, 0.04), inner, 0, shedH / 2, shedZ - shedD / 2 + 0.09, false, true));
  for (const side of [-1, 1]) shed.add(mesh(new THREE.BoxGeometry(0.04, shedH - 0.05, shedD - 0.1), inner, side * (shedW / 2 - 0.09), shedH / 2, shedZ, false, true));

  // corrugated gable roof with ridge cap + fascia
  const roofM = pbr(T.corrugatedTexture(), { roughness: 0.46, metalness: 0.62, normalStrength: 1.4, envMapIntensity: 0.9, roughBase: 0.45, roughVar: 0.4 });
  wetMaterials.push(roofM);
  for (const side of [-1, 1]) {
    const panel = mesh(new THREE.BoxGeometry(shedW / 2 + 0.5, 0.07, shedD + 0.7), roofM, side * shedW / 4, shedH + 0.5, shedZ);
    panel.rotation.z = -side * 0.30; shed.add(panel);
  }
  shed.add(mesh(new THREE.BoxGeometry(0.2, 0.1, shedD + 0.7), roofM, 0, shedH + 0.95, shedZ));
  for (const side of [-1, 1]) shed.add(mesh(new THREE.BoxGeometry(0.06, 0.2, shedD + 0.7), pbr(T.woodTexture('#5a4030', 2), { roughness: 0.8 }), side * (shedW / 2 + 0.5), shedH + 0.34, shedZ));
  // rafters
  for (let z = -shedD / 2 + 0.3; z < shedD / 2; z += 0.9) {
    shed.add(mesh(new THREE.BoxGeometry(shedW - 0.1, 0.1, 0.1), wood, 0, shedH - 0.12, shedZ + z));
  }
  // gable ends above the walls
  for (const side of [-1, 1]) {
    const g2 = mesh(new THREE.BoxGeometry(0.1, 1.0, shedD * 0.5), wood, side * shedW / 2, shedH + 0.3, shedZ);
    g2.rotation.x = 0; shed.add(g2);
  }

  // workshop light (pendant, no cube shadow — blob artefacts + 6 renders)
  const workshopLight = new THREE.PointLight(0xffdca8, 16, 12, 1.6);
  workshopLight.position.set(0, 2.55, shedZ + 0.4);
  shed.add(workshopLight);
  shed.add(mesh(new THREE.SphereGeometry(0.075, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff4d8 }), workshopLight.position.x, workshopLight.position.y, workshopLight.position.z, false, false));
  shed.add(mesh(new THREE.ConeGeometry(0.16, 0.12, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x33383c, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide }), 0, 2.66, shedZ + 0.4, false, false));
  shed.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0x101010 }), 0, 2.9, shedZ + 0.4, false, false));

  // Studio Javid sign — physical plaque above the crusher (exact: javiiid.ir)
  const frame = pbr(T.woodTexture('#3a2a1c', 2), { roughness: 0.85, normalStrength: 1.8 });
  const signTex = T.studioSignTexture();
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.05, 0.06),
    [frame, frame, frame, frame, pbr(signTex, { roughness: 0.42, metalness: 0.25, envMapIntensity: 1.2 }), frame],
  );
  sign.position.set(0, 2.45, shedZ - shedD / 2 + 0.16);
  sign.castShadow = true; shed.add(sign);
  // plaque frame + screws
  shed.add(mesh(new THREE.BoxGeometry(2.16, 1.2, 0.04), pbr(T.woodTexture('#d4af37', 2), { roughness: 0.35, metalness: 0.8, envMapIntensity: 1.6 }), 0, 2.45, shedZ - shedD / 2 + 0.13, false, false));
  const screwM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.95 });
  for (const [sx, sy] of [[-0.92, 0.44], [0.92, 0.44], [-0.92, -0.44], [0.92, -0.44]] as const) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), screwM);
    screw.rotation.x = Math.PI / 2; screw.position.set(sx, 2.45 + sy, shedZ - shedD / 2 + 0.2); shed.add(screw);
  }
  // downlight on the sign
  const signSpot = new THREE.SpotLight(0xffe2b0, 0, 4.5, 0.6, 0.5, 1.4);
  signSpot.position.set(0, 2.55, shedZ - shedD / 2 + 1.0);
  signSpot.target.position.set(0, 2.45, shedZ - shedD / 2 + 0.16);
  shed.add(signSpot); shed.add(signSpot.target);
  (shed.userData as { signSpot?: THREE.SpotLight }).signSpot = signSpot;

  // equipment anchors
  const crusherAnchor = new THREE.Object3D();
  crusherAnchor.position.set(0, 0.14, shedZ - 1.2);
  shed.add(crusherAnchor);
  const vacuumAnchor = new THREE.Object3D(); vacuumAnchor.position.set(-1.45, 0.14, shedZ - 1.5); shed.add(vacuumAnchor);
  const conveyorAnchor = new THREE.Object3D(); conveyorAnchor.position.set(1.42, 0.14, shedZ); shed.add(conveyorAnchor);

  // shop board beside the entrance
  const boardTex = T.shopBoardTexture();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.2, 0.07),
    [frame, frame, frame, frame, pbr(boardTex, { roughness: 0.85, normalStrength: 1.4 }), frame],
  );
  board.position.set(2.75, 1.55, shedZ + 2.7);
  board.rotation.y = -0.55; board.castShadow = true; shed.add(board);
  shed.add(mesh(new THREE.BoxGeometry(0.09, 1.0, 0.09), frame, 2.75, 0.55, shedZ + 2.7));
  // little shelf with marker + chalk on the board
  shed.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.16), frame, 2.66, 0.96, shedZ + 2.62));

  // shed clutter (scenery only, not usable equipment)
  shed.add(mesh(new THREE.BoxGeometry(1.2, 0.08, 0.7), wood, -1.3, 0.85, shedZ + 1.7));
  for (const [lx, lz] of [[-1.85, 1.45], [-0.75, 1.45], [-1.85, 1.95], [-0.75, 1.95]] as const) shed.add(mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), wood, lx, 0.42, shedZ + lz - 0.2));
  shed.add(mesh(new THREE.BoxGeometry(0.42, 0.2, 0.24), new THREE.MeshStandardMaterial({ color: 0xb03a2e, roughness: 0.5, metalness: 0.3 }), -1.35, 1.0, shedZ + 1.55));
  shed.add(mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x3a5a86, roughness: 0.6 }), 1.6, 0.15, shedZ + 2.1));
  // pallet leaning on the wall
  const pallet = mesh(new THREE.BoxGeometry(1.1, 0.12, 0.8), pbr(T.woodTexture('#8a6a48', 4), { roughness: 0.92 }), -1.85, 0.06, shedZ + 0.2);
  shed.add(pallet);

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
