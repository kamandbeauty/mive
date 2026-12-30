import * as THREE from 'three';
import { makeTurquoiseTileTexture } from './textures';

export interface BuildingFootprint {
  x: number; z: number; w: number; d: number; h: number;
}

/**
 * Extra architectural detail on top of the city: balconies, cornices, parapets, stair bulkheads,
 * awnings, plus authentic Isfahan courtyard houses with windcatchers (بادگیر), brick domes and
 * arched verandas, and Safavid garden details along Chaharbagh.
 */
export function addCityDetails(
  envGroup: THREE.Group,
  placed: BuildingFootprint[],
  rnd: () => number,
  bankY: number,
  cityNight: { value: number },
  warmArchMat: THREE.MeshStandardMaterial,
) {
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);
  const set = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rotY = 0, sx = 1, sy = 1, sz = 1) => {
    q.setFromAxisAngle(up, rotY);
    m4.compose(pos.set(x, y, z), q, sc.set(sx, sy, sz));
    mesh.setMatrixAt(i, m4);
  };

  const parapetMat = new THREE.MeshStandardMaterial({ color: 0x8b8172, roughness: 0.92 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: 0xc2b49c, roughness: 0.88 });
  const balconyMat = new THREE.MeshStandardMaterial({ color: 0x9c9284, roughness: 0.9 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3a414a, roughness: 0.55, metalness: 0.6 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0x7d3230, roughness: 0.85 });
  const stairMat = new THREE.MeshStandardMaterial({ color: 0x69635a, roughness: 0.92 });
  const brickHouseMat = new THREE.MeshStandardMaterial({ color: 0xbba17c, roughness: 0.94 });
  const domeBrickMat = new THREE.MeshStandardMaterial({ color: 0xc2a982, roughness: 0.92 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d3d24, roughness: 0.85 });
  const darkVoidMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.7 });

  // ------------------------------------------------------------------
  // 1. Rooftop parapets & cornice bands on every city building
  // ------------------------------------------------------------------
  const nB = placed.length;
  const parapetX = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), parapetMat, nB * 2);
  const parapetZ = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), parapetMat, nB * 2);
  const cornice = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), corniceMat, nB);
  placed.forEach((b, i) => {
    const top = bankY + b.h;
    set(parapetX, i * 2, b.x, top + 0.55, b.z + b.d / 2 - 0.12, 0, b.w, 1.1, 0.24);
    set(parapetX, i * 2 + 1, b.x, top + 0.55, b.z - b.d / 2 + 0.12, 0, b.w, 1.1, 0.24);
    set(parapetZ, i * 2, b.x + b.w / 2 - 0.12, top + 0.55, b.z, 0, 0.24, 1.1, b.d);
    set(parapetZ, i * 2 + 1, b.x - b.w / 2 + 0.12, top + 0.55, b.z, 0, 0.24, 1.1, b.d);
    set(cornice, i, b.x, top - 0.12, b.z, 0, b.w + 0.5, 0.26, b.d + 0.5);
  });
  parapetX.castShadow = parapetZ.castShadow = true;
  envGroup.add(parapetX, parapetZ, cornice);

  // ------------------------------------------------------------------
  // 2. Projecting balconies with railings on mid/high-rise buildings
  // ------------------------------------------------------------------
  const balconyList: { x: number; y: number; z: number; rotY: number; w: number }[] = [];
  placed.forEach((b) => {
    if (b.h < 12 || rnd() > 0.56) return;
    const floors = Math.min(5, Math.floor(b.h / 6.2));
    const side = rnd() > 0.5 ? 1 : -1;
    const faceZ = b.z + side * (b.d / 2);
    const bw = Math.min(4.4, b.w * 0.42);
    for (let f = 0; f < floors; f++) {
      const y = bankY + 3.6 + f * 5.9;
      if (y > bankY + b.h - 1.6) continue;
      const bx = b.x + (rnd() - 0.5) * (b.w - bw - 1.2);
      balconyList.push({ x: bx, y, z: faceZ + side * 0.72, rotY: side > 0 ? 0 : Math.PI, w: bw });
    }
  });
  const nBal = balconyList.length;
  const balSlab = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), balconyMat, nBal);
  const balRail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), railMat, nBal);
  const balDoor = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), darkVoidMat, nBal);
  const balBracket = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), corniceMat, nBal * 2);
  balconyList.forEach((b, i) => {
    set(balSlab, i, b.x, b.y, b.z, b.rotY, b.w, 0.18, 1.55);
    set(balRail, i, b.x, b.y + 0.58, b.z + (b.rotY === 0 ? 0.72 : -0.72), b.rotY, b.w, 1.0, 0.08);
    set(balDoor, i, b.x, b.y + 1.05, b.z + (b.rotY === 0 ? -0.70 : 0.70), b.rotY, b.w * 0.72, 2.0, 0.08);
    [-1, 1].forEach((s, k) => set(balBracket, i * 2 + k, b.x + s * (b.w * 0.38), b.y - 0.35, b.z + (b.rotY === 0 ? -0.45 : 0.45), b.rotY, 0.16, 0.65, 0.7));
  });
  balSlab.castShadow = true;
  envGroup.add(balSlab, balRail, balDoor, balBracket);

  // ------------------------------------------------------------------
  // 3. Stairwell towers & rooftop pergolas on taller buildings
  // ------------------------------------------------------------------
  const stairList = placed.filter(b => b.h >= 26 && rnd() > 0.55);
  const stairMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stairMat, stairList.length);
  const stairCap = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), parapetMat, stairList.length);
  stairList.forEach((b, i) => {
    const sx = b.x + (rnd() - 0.5) * b.w * 0.4;
    const sz = b.z + (rnd() - 0.5) * b.d * 0.4;
    set(stairMesh, i, sx, bankY + b.h + 1.7, sz, 0, 4.4, 3.4, 4.2);
    set(stairCap, i, sx, bankY + b.h + 3.55, sz, 0, 4.8, 0.25, 4.6);
  });
  stairMesh.castShadow = true;
  envGroup.add(stairMesh, stairCap);

  // Ground-floor shop awnings along select buildings
  const awnList = placed.filter(b => b.h < 34 && rnd() > 0.58);
  const awnMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), awningMat, awnList.length);
  awnList.forEach((b, i) => {
    const side = b.z > 0 ? 1 : -1;
    set(awnMesh, i, b.x, bankY + 3.5, b.z + side * (b.d / 2 + 0.65), 0, b.w * 0.82, 0.16, 1.5);
  });
  envGroup.add(awnMesh);

  // ------------------------------------------------------------------
  // 4. Traditional Isfahan courtyard houses: Badgir windcatchers, brick domes & iwan verandas
  // ------------------------------------------------------------------
  const houses: { x: number; z: number; w: number; d: number; h: number; rot: number }[] = [];
  for (let attempt = 0; attempt < 900 && houses.length < 42; attempt++) {
    const side = rnd() > 0.5 ? 1 : -1;
    const hx = (rnd() - 0.5) * 1100;
    const hz = side * (196 + rnd() * 380);
    if (Math.abs(hx) < 68 && Math.abs(hz) < 920) continue; // Chaharbagh clear
    if (Math.abs(hx + 330) < 145 && Math.abs(hz + 890) < 130) continue; // mosque plaza clear
    const w = 18 + rnd() * 10, d = 14 + rnd() * 9, h = 6.5 + rnd() * 4;
    if (placed.some(b => Math.abs(b.x - hx) < (b.w + w) * 0.5 + 3 && Math.abs(b.z - hz) < (b.d + d) * 0.5 + 3)) continue;
    if (houses.some(b => Math.abs(b.x - hx) < (b.w + w) * 0.5 + 3 && Math.abs(b.z - hz) < (b.d + d) * 0.5 + 3)) continue;
    houses.push({ x: hx, z: hz, w, d, h, rot: side > 0 ? Math.PI : 0 });
  }

  // Pointed arch facade geometry for traditional iwan veranda
  const makeIwanShape = (W: number, H: number, archW: number, archH: number) => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-archW / 2, 0);
    hole.lineTo(-archW / 2, archH * 0.58);
    hole.quadraticCurveTo(-archW * 0.42, archH * 0.88, 0, archH);
    hole.quadraticCurveTo(archW * 0.42, archH * 0.88, archW / 2, archH * 0.58);
    hole.lineTo(archW / 2, 0);
    hole.closePath();
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: false });
  };
  const bigIwanGeo = makeIwanShape(10, 7.2, 5.2, 5.6);
  const bigIwanUV = bigIwanGeo.attributes.uv;
  for (let i = 0; i < bigIwanUV.count; i++) bigIwanUV.setXY(i, bigIwanUV.getX(i) / 4, bigIwanUV.getY(i) / 4);

  houses.forEach((h, idx) => {
    const g = new THREE.Group();
    g.position.set(h.x, bankY, h.z);
    g.rotation.y = h.rot;
    // Main low adobe-brick volume
    const body = new THREE.Mesh(new THREE.BoxGeometry(h.w, h.h, h.d), brickHouseMat);
    body.position.y = h.h / 2;
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);
    // Parapet rim
    const par = new THREE.Mesh(new THREE.BoxGeometry(h.w + 0.6, 0.55, 0.35), corniceMat);
    par.position.set(0, h.h + 0.25, h.d / 2); g.add(par);
    // Arched iwan veranda on the courtyard/street-facing side with warm glow at night (off in day!)
    const iwan = new THREE.Mesh(bigIwanGeo, brickHouseMat);
    iwan.position.set(0, 0, h.d / 2 + 0.2);
    iwan.castShadow = true; g.add(iwan);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(6, h.h), warmArchMat);
    glow.position.set(0, h.h / 2, h.d / 2 - 0.55); g.add(glow);

    // Small clay-brick dome (گنبد خانه) on about half of houses
    if (idx % 2 === 0) {
      const dR = 3.2 + rnd() * 1.1;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(dR + 0.3, dR + 0.5, 1.5, 16), brickHouseMat);
      base.position.set(-h.w * 0.22, h.h + 0.75, -h.d * 0.1); g.add(base);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(dR, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), domeBrickMat);
      dome.scale.y = 0.85;
      dome.position.set(-h.w * 0.22, h.h + 1.5, -h.d * 0.1);
      dome.castShadow = true; g.add(dome);
    }

    // Iconic Isfahan Badgir windcatcher tower with 4 vertical louver vents
    if (idx % 3 !== 1) {
      const bh = 5.5 + rnd() * 4.5;
      const bx = h.w * 0.28, bz = -h.d * 0.18;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.8, bh, 2.2), brickHouseMat);
      tower.position.set(bx, h.h + bh / 2, bz); tower.castShadow = true; g.add(tower);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 2.6), corniceMat);
      cap.position.set(bx, h.h + bh + 0.2, bz); g.add(cap);
      for (let v = -1; v <= 1; v++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.42, bh * 0.62, 0.12), darkVoidMat);
        louver.position.set(bx + v * 0.82, h.h + bh * 0.58, bz + 1.14); g.add(louver);
        const louver2 = louver.clone(); louver2.position.z = bz - 1.14; g.add(louver2);
      }
      // Small wedge deflectors on the sides of the badgir
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.2, bh * 0.65, 0.55), brickHouseMat);
      fin.position.set(bx + 1.42, h.h + bh * 0.56, bz); g.add(fin);
    }

    // Wooden orsi balcony lattice on upper floor
    if (idx % 2 === 1) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.1), woodMat);
      bal.position.set(0, h.h * 0.58, h.d / 2 + 1.2); g.add(bal);
      const lattice = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 0.08), woodMat);
      lattice.position.set(0, h.h * 0.58 + 0.75, h.d / 2 + 1.68); g.add(lattice);
    }
    envGroup.add(g);
  });

  // ------------------------------------------------------------------
  // 5. Chaharbagh garden refinement: stone rill curbs, flowerbeds, footbridges & entrance pavilion
  // ------------------------------------------------------------------
  const tileMat = new THREE.MeshStandardMaterial({
    map: makeTurquoiseTileTexture(),
    color: 0x8fdde5,
    roughness: 0.35,
    emissive: new THREE.Color(0x0d5260),
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  const gardenStoneMat = new THREE.MeshStandardMaterial({ color: 0xb8ad9a, roughness: 0.9 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x285228, roughness: 0.95 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xb84a52, roughness: 0.9 });

  [-1, 1].forEach(side => {
    // Raised stone curbs framing the central water rill
    [-1, 1].forEach(sx => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 720), gardenStoneMat);
      curb.position.set(sx * 1.55, bankY + 0.20, side * (178 + 360));
      curb.receiveShadow = true; envGroup.add(curb);
    });

    // Low clipped hedges & red flower strips flanking the esplanade walk
    [-1, 1].forEach(sx => {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 700), hedgeMat);
      hedge.position.set(sx * 9.2, bankY + 0.30, side * (178 + 355));
      envGroup.add(hedge);
      const flowers = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 700), flowerMat);
      flowers.position.set(sx * 9.2, bankY + 0.65, side * (178 + 355));
      envGroup.add(flowers);
    });

    // Small arched stone footbridges crossing the rill every ~72m
    for (let z = 240; z <= 850; z += 72) {
      const bz = side * z;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, 3.4), gardenStoneMat);
      deck.position.set(0, bankY + 0.42, bz);
      deck.castShadow = true; envGroup.add(deck);
      [-1, 1].forEach(sx => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 3.4), gardenStoneMat);
        rail.position.set(sx * 2.0, bankY + 0.85, bz); envGroup.add(rail);
      });
    }

    // Octagonal howz pools along the central axis (as in real Chaharbagh photos):
    // stone-rimmed basins with reflective water, a centre nozzle and a small jet
    for (let z = 276; z <= 852; z += 72) {
      const pz = side * z;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.6, 0.55, 8), gardenStoneMat);
      rim.position.set(0, bankY + 0.28, pz); rim.rotation.y = Math.PI / 8;
      rim.castShadow = true; rim.receiveShadow = true;
      envGroup.add(rim);
      const waterGeo = new THREE.CircleGeometry(2.95, 8);
      waterGeo.rotateX(-Math.PI / 2); waterGeo.rotateY(Math.PI / 8);
      const water = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({
        color: 0x2e6b7a, roughness: 0.15, metalness: 0.35, emissive: 0x14424e, emissiveIntensity: 0.4,
      }));
      water.position.set(0, bankY + 0.52, pz);
      envGroup.add(water);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.5, 8), gardenStoneMat);
      nozzle.position.set(0, bankY + 0.66, pz);
      envGroup.add(nozzle);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.7, 8),
        new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.4 }));
      jet.position.set(0, bankY + 1.55, pz);
      envGroup.add(jet);
    }

    // Safavid tiled entrance pavilion at the Chaharbagh end near the bridge (z = ±205)
    const pav = new THREE.Group();
    pav.position.set(0, bankY, side * 206);
    const W = 28, H = 11, D = 6.5;
    const pShape = new THREE.Shape();
    pShape.moveTo(-W / 2, 0); pShape.lineTo(W / 2, 0); pShape.lineTo(W / 2, H); pShape.lineTo(-W / 2, H); pShape.closePath();
    const arch = new THREE.Path();
    arch.moveTo(-5.2, 0); arch.lineTo(-5.2, 4.6);
    arch.quadraticCurveTo(-4.2, 7.6, 0, 8.8);
    arch.quadraticCurveTo(4.2, 7.6, 5.2, 4.6);
    arch.lineTo(5.2, 0); arch.closePath();
    pShape.holes.push(arch);
    const pv = new THREE.ExtrudeGeometry(pShape, { depth: D, bevelEnabled: false });
    pv.translate(0, 0, -D / 2);
    const puv = pv.attributes.uv;
    for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) / 6, puv.getY(i) / 6);
    const pWall = new THREE.Mesh(pv, tileMat);
    pWall.castShadow = true; pav.add(pWall);
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.7, D + 1.2), gardenStoneMat);
    pCap.position.y = H + 0.35; pav.add(pCap);
    envGroup.add(pav);
  });

  // ------------------------------------------------------------------
  // 6. Round flower planters with ring benches along the esplanades
  //    (the circular planter + bench + lamp furniture seen in real Chaharbagh photos)
  // ------------------------------------------------------------------
  const planterSpots: { x: number; z: number }[] = [];
  [-1, 1].forEach(side => {
    for (let z = 214; z <= 880; z += 52) [-6.4, 6.4].forEach(x => planterSpots.push({ x, z: side * z }));
  });
  const nP = planterSpots.length;
  const planterGeo = new THREE.CylinderGeometry(1.05, 1.18, 0.72, 18); planterGeo.translate(0, 0.36, 0);
  const flowerGeo = new THREE.CylinderGeometry(0.94, 0.94, 0.14, 18); flowerGeo.translate(0, 0.74, 0);
  const bushGeo = new THREE.SphereGeometry(0.6, 10, 8); bushGeo.scale(1, 0.78, 1); bushGeo.translate(0, 0.98, 0);
  const ringGeo = new THREE.TorusGeometry(1.62, 0.12, 8, 28);
  ringGeo.rotateX(Math.PI / 2); ringGeo.scale(1, 0.55, 1); ringGeo.translate(0, 0.46, 0);
  const ringLegGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.46, 8); ringLegGeo.translate(0, 0.23, 0);
  const planterMesh = new THREE.InstancedMesh(planterGeo, woodMat, nP);
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), nP);
  const bushMesh = new THREE.InstancedMesh(bushGeo, hedgeMat, nP);
  const ringMesh = new THREE.InstancedMesh(ringGeo, woodMat, nP);
  const ringLegMesh = new THREE.InstancedMesh(ringLegGeo, railMat, nP * 2);
  const flowerTints = [0xc2454d, 0xe8b13c, 0xf2ead8, 0x9a5fa8, 0xe0773c].map(h => new THREE.Color(h));
  planterSpots.forEach((sp, i) => {
    set(planterMesh, i, sp.x, bankY, sp.z);
    set(flowerMesh, i, sp.x, bankY, sp.z);
    flowerMesh.setColorAt(i, flowerTints[Math.floor(rnd() * flowerTints.length)]);
    set(bushMesh, i, sp.x, bankY, sp.z);
    set(ringMesh, i, sp.x, bankY, sp.z);
    set(ringLegMesh, i * 2, sp.x - 1.62, bankY, sp.z);
    set(ringLegMesh, i * 2 + 1, sp.x + 1.62, bankY, sp.z);
  });
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  planterMesh.castShadow = ringMesh.castShadow = true;
  planterMesh.receiveShadow = bushMesh.receiveShadow = true;
  envGroup.add(planterMesh, flowerMesh, bushMesh, ringMesh, ringLegMesh);

  // Benches along the central esplanade facing the pools/rill (between the planters)
  const espBenchSpots: { x: number; z: number; sx: number }[] = [];
  [-1, 1].forEach(side => {
    for (let z = 240; z <= 870; z += 52) [-5.1, 5.1].forEach(x => espBenchSpots.push({ x, z: side * z, sx: Math.sign(x) }));
  });
  const nEB = espBenchSpots.length;
  const espSeat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.09, 2.3), woodMat, nEB);
  const espBack = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.5, 2.3), woodMat, nEB);
  const espLegs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.44, 0.12), railMat, nEB * 2);
  espBenchSpots.forEach((b, i) => {
    set(espSeat, i, b.x, bankY + 0.46, b.z);
    set(espBack, i, b.x + b.sx * 0.28, bankY + 0.78, b.z);
    set(espLegs, i * 2, b.x, bankY + 0.22, b.z - 0.95);
    set(espLegs, i * 2 + 1, b.x, bankY + 0.22, b.z + 0.95);
  });
  espSeat.castShadow = true;
  envGroup.add(espSeat, espBack, espLegs);

  // ------------------------------------------------------------------
  // 7. Distant Safavid skyline: turquoise onion domes & minarets on the far horizons
  //    (the silhouette layer visible beyond the modern city in real Isfahan photos)
  // ------------------------------------------------------------------
  const skyDomeMat = new THREE.MeshStandardMaterial({
    color: 0x2e7f8c, roughness: 0.5, metalness: 0.15, emissive: 0x0d3d47, emissiveIntensity: 0.35,
  });
  const skyBrickMat = new THREE.MeshStandardMaterial({ color: 0x8a7358, roughness: 0.95 });
  function onionDomeGeo(r: number, h: number) {
    const pts = [
      new THREE.Vector2(0.01, 0), new THREE.Vector2(r * 0.92, 0), new THREE.Vector2(r, h * 0.16),
      new THREE.Vector2(r * 0.84, h * 0.5), new THREE.Vector2(r * 0.46, h * 0.8),
      new THREE.Vector2(r * 0.13, h * 0.96), new THREE.Vector2(0.01, h),
    ];
    return new THREE.LatheGeometry(pts, 18);
  }
  function skylineCluster(x: number, z: number, s: number, rot: number) {
    const g = new THREE.Group(); g.position.set(x, bankY, z); g.rotation.y = rot; g.scale.setScalar(s);
    const base = new THREE.Mesh(new THREE.BoxGeometry(20, 9, 15), skyBrickMat);
    base.position.y = 4.5; g.add(base);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 7, 3.5, 18), skyBrickMat);
    drum.position.set(-2, 10.5, 0); g.add(drum);
    const dome = new THREE.Mesh(onionDomeGeo(6.6, 10.5), skyDomeMat);
    dome.position.set(-2, 12.2, 0); g.add(dome);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), skyDomeMat);
    finial.position.set(-2, 23.2, 0); g.add(finial);
    const sideDome = new THREE.Mesh(onionDomeGeo(3.4, 5.5), skyDomeMat);
    sideDome.position.set(6, 9, 3); g.add(sideDome);
    // Minaret: tapered shaft, balcony ring, upper shaft and turquoise cone cap
    const mx = 11.5;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.75, 30, 10), skyBrickMat);
    shaft.position.set(mx, 15, -2); g.add(shaft);
    const balcony = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.45, 1.4, 10), skyBrickMat);
    balcony.position.set(mx, 23.5, -2); g.add(balcony);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 6, 10), skyBrickMat);
    upper.position.set(mx, 27, -2); g.add(upper);
    const capM = new THREE.Mesh(new THREE.ConeGeometry(1.35, 4.2, 10), skyDomeMat);
    capM.position.set(mx, 32, -2); g.add(capM);
    envGroup.add(g);
  }
  // Far south down the Chaharbagh axis, far north-east and far west/east horizons
  skylineCluster(-130, 1010, 0.95, 0.4);
  skylineCluster(110, 1080, 1.05, -0.3);
  skylineCluster(330, 990, 0.85, 0.9);
  skylineCluster(460, -1010, 1.0, 2.4);
  skylineCluster(-560, -1060, 0.9, 1.8);
  skylineCluster(-1120, 430, 1.0, 1.2);
  skylineCluster(1140, -420, 0.95, -0.8);

  void cityNight;
}
