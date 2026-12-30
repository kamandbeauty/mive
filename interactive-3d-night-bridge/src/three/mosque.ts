import * as THREE from 'three';
import {
  makeDomeDrumTexture,
  makeMinaretTileTexture,
  makeSafavidDomeTexture,
  type PBRPair,
} from './textures';

/**
 * Generates a canonical Timurid/Safavid bulbous pointed dome profile (like Shah Mosque, Isfahan):
 * tucks slightly in at the drum collar, swells gently outward near 22% height, and rises in
 * a continuous ogival curve to a sharp graceful pointed apex.
 */
function createSafavidDomeProfile(radius: number, height: number, steps = 28): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    let y: number;
    if (t <= 0.24) {
      // Gentle outward bulbous swell from drum collar (0.96*R) up to widest belly (1.07*R)
      const k = t / 0.24;
      r = radius * (0.96 + 0.11 * Math.sin(k * Math.PI * 0.5));
      y = height * t;
    } else {
      // Graceful pointed Persian ogive curve tapering to sharp apex
      const k = (t - 0.24) / 0.76;
      const arch = Math.pow(1 - Math.pow(k, 1.55), 0.72);
      r = radius * 1.07 * arch;
      y = height * (0.24 + 0.76 * (1 - Math.pow(1 - k, 1.15)));
    }
    pts.push(new THREE.Vector2(Math.max(0.01, r), y));
  }
  return pts;
}

/** Turned golden Alem finial (علم سرگنبد) with three graduated orbs and needle spire */
function createAlemFinialGeometry(scale: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.4 * scale, 0.2 * scale),
    new THREE.Vector2(0.55 * scale, 1.2 * scale),
    new THREE.Vector2(1.25 * scale, 2.4 * scale),
    new THREE.Vector2(0.5 * scale, 3.6 * scale),
    new THREE.Vector2(1.0 * scale, 4.7 * scale),
    new THREE.Vector2(0.4 * scale, 5.7 * scale),
    new THREE.Vector2(0.75 * scale, 6.5 * scale),
    new THREE.Vector2(0.28 * scale, 7.3 * scale),
    new THREE.Vector2(0.18 * scale, 10.2 * scale),
    new THREE.Vector2(0.02, 11.4 * scale),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

/** Reusable bulbous turquoise Safavid dome mesh for secondary pavilions too */
export function buildBulbousDome(
  radius: number,
  height: number,
  domePair: PBRPair,
  goldMat: THREE.Material,
  emissiveIntensity = 0.28,
): THREE.Group {
  const g = new THREE.Group();
  const domeMat = new THREE.MeshStandardMaterial({
    map: domePair.map,
    bumpMap: domePair.bump,
    bumpScale: 0.08,
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.08,
    emissive: new THREE.Color(0x168092),
    emissiveMap: domePair.map,
    emissiveIntensity,
  });

  const domeGeo = new THREE.LatheGeometry(createSafavidDomeProfile(radius, height, 28), 44);
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  // Molded gold collar band right at dome base
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, radius * 0.032, 8, 40),
    goldMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.1;
  g.add(collar);

  // Golden alem finial at apex
  const finial = new THREE.Mesh(createAlemFinialGeometry(radius * 0.085), goldMat);
  finial.position.y = height - radius * 0.04;
  g.add(finial);

  return g;
}

export interface MosqueHandle {
  group: THREE.Group;
  setDay: (d: number) => void;
}

export function buildSafavidMosque(histBrickMat: THREE.MeshStandardMaterial): MosqueHandle {
  const group = new THREE.Group();
  const domePair = makeSafavidDomeTexture();
  const drumTex = makeDomeDrumTexture();
  const minaretTex = makeMinaretTileTexture();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0c969,
    metalness: 0.85,
    roughness: 0.25,
    emissive: new THREE.Color(0x8a5f14),
    emissiveIntensity: 0.25,
  });

  const iwanTileTex = makeMinaretTileTexture();
  iwanTileTex.repeat.set(3, 3);
  const lapisFrameMat = new THREE.MeshStandardMaterial({
    map: iwanTileTex,
    color: 0x4578cf,
    roughness: 0.42,
    metalness: 0.1,
    emissive: new THREE.Color(0x163878),
    emissiveIntensity: 0.28,
  });

  const turquoiseTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1ca7b8,
    roughness: 0.35,
    metalness: 0.1,
    emissive: new THREE.Color(0x0f5c68),
    emissiveIntensity: 0.28,
  });

  const drumMat = new THREE.MeshStandardMaterial({
    map: drumTex.map,
    emissiveMap: drumTex.emissiveMap,
    emissive: new THREE.Color(0xffd28a),
    emissiveIntensity: 0.95,
    roughness: 0.42,
    metalness: 0.08,
  });

  const minaretMat = new THREE.MeshStandardMaterial({
    map: minaretTex,
    roughness: 0.45,
    metalness: 0.06,
    emissive: new THREE.Color(0x19536e),
    emissiveIntensity: 0.26,
  });

  const iwanGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd088,
    emissive: new THREE.Color(0xff9c38),
    emissiveIntensity: 1.1,
    roughness: 0.8,
  });

  // 1. Sanctuary mass + flanking low winter prayer hall wings (true Shah Mosque footprint)
  const sanctuary = new THREE.Mesh(new THREE.BoxGeometry(108, 34, 86), histBrickMat);
  sanctuary.position.y = 17;
  sanctuary.castShadow = true;
  sanctuary.receiveShadow = true;
  group.add(sanctuary);

  // Hollow thin lapis roof rim around warm brick sanctuary rooftop
  const addRoofRim = (w: number, d: number, y: number, xOffset: number, zOffset: number, mat: THREE.Material) => {
    const t = 2.0, h = 2.6;
    const front = new THREE.Mesh(new THREE.BoxGeometry(w + t, h, t), mat);
    front.position.set(xOffset, y, zOffset + d / 2);
    const back = front.clone(); back.position.z = zOffset - d / 2;
    const left = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), mat);
    left.position.set(xOffset - w / 2, y, zOffset);
    const right = left.clone(); right.position.x = xOffset + w / 2;
    group.add(front, back, left, right);
  };
  addRoofRim(108, 86, 35.0, 0, 0, lapisFrameMat);

  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(58, 22, 68), histBrickMat);
    wing.position.set(side * 80, 11, -4);
    wing.receiveShadow = true;
    group.add(wing);

    // Thin turquoise cornice parapet rim leaving warm brick roof exposed around the shallow domes
    addRoofRim(58, 68, 22.8, side * 80, -4, turquoiseTrimMat);

    // Pair of plain shallow brick domes over each winter prayer hall wing
    [-14, 14].forEach((dz) => {
      [-14, 14].forEach((dx) => {
        const smallPlain = new THREE.Mesh(
          new THREE.SphereGeometry(9.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
          histBrickMat,
        );
        smallPlain.scale.y = 0.65;
        smallPlain.position.set(side * 80 + dx, 22, dz - 4);
        group.add(smallPlain);
      });
    });
  });

  // 2. Monumental Pishtaq Iwan Portal facing the river (+Z)
  const iwanW = 54, iwanH = 58, iwanD = 18;
  const iwanShape = new THREE.Shape();
  iwanShape.moveTo(-iwanW / 2, 0);
  iwanShape.lineTo(iwanW / 2, 0);
  iwanShape.lineTo(iwanW / 2, iwanH);
  iwanShape.lineTo(-iwanW / 2, iwanH);
  iwanShape.closePath();

  const archHole = new THREE.Path();
  archHole.moveTo(-16.5, 0);
  archHole.lineTo(-16.5, 24);
  archHole.quadraticCurveTo(-14.5, 38, 0, 44.5);
  archHole.quadraticCurveTo(14.5, 38, 16.5, 24);
  archHole.lineTo(16.5, 0);
  archHole.closePath();
  iwanShape.holes.push(archHole);

  const iwanGeo = new THREE.ExtrudeGeometry(iwanShape, { depth: iwanD, bevelEnabled: false });
  // Normalize UVs from raw meters so the intricate geometric kashi tilework reads crisply on the portal!
  const iuv = iwanGeo.attributes.uv;
  for (let i = 0; i < iuv.count; i++) {
    iuv.setXY(i, iuv.getX(i) / 36, iuv.getY(i) / 68);
  }
  iwanGeo.translate(0, 0, -iwanD / 2);
  const iwan = new THREE.Mesh(iwanGeo, [lapisFrameMat, histBrickMat]);
  iwan.position.set(0, 0, 44);
  iwan.castShadow = true;
  group.add(iwan);

  // Decorative lapis & gold inscription frieze band across top of the Pishtaq portal (matching dome2.jpg)
  const iwanBandGeo = new THREE.PlaneGeometry(iwanW - 2, 6.2);
  const buv = iwanBandGeo.attributes.uv;
  // Crop strictly to the clean upper Thuluth calligraphy ribbon (v in [0.75..0.98]) of drumTex!
  for (let i = 0; i < buv.count; i++) {
    buv.setXY(i, buv.getX(i) * 0.8, 0.74 + buv.getY(i) * 0.22);
  }
  const iwanBand = new THREE.Mesh(iwanBandGeo, drumMat);
  iwanBand.position.set(0, iwanH - 4.2, 44 + iwanD / 2 + 0.12);
  group.add(iwanBand);

  // Turquoise outer frame molding crowning & bordering the pishtaq
  const iwanCap = new THREE.Mesh(new THREE.BoxGeometry(iwanW + 3.4, 2.2, iwanD + 2.4), turquoiseTrimMat);
  iwanCap.position.set(0, iwanH + 1.1, 44);
  group.add(iwanCap);
  [-1, 1].forEach((side) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, iwanH, 10), turquoiseTrimMat);
    cable.position.set(side * (iwanW / 2 + 0.4), iwanH / 2, 44 + iwanD / 2 + 0.2);
    group.add(cable);
  });

  // Warm illuminated interior alcove recessed behind the pointed arch
  const iwanBack = new THREE.Mesh(new THREE.PlaneGeometry(34, 44), iwanGlowMat);
  iwanBack.position.set(0, 22, 36.2);
  group.add(iwanBack);

  // 3. Sixteen-sided Safavid transition zone (گریو ۱۶ ضلعی) beneath the drum
  const base16 = new THREE.Mesh(new THREE.CylinderGeometry(31.5, 33.5, 11, 16), histBrickMat);
  base16.position.y = 39.5;
  group.add(base16);

  const transRing = new THREE.Mesh(new THREE.CylinderGeometry(30.8, 32.0, 2.2, 16), turquoiseTrimMat);
  transRing.position.y = 45.2;
  group.add(transRing);

  // 4. Tall richly tiled cylindrical drum with calligraphic frieze & glowing lattice windows
  const drumH = 21.5, drumR = 29.5;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(drumR, drumR * 1.02, drumH, 40, 1, false), drumMat);
  drum.position.y = 45.5 + drumH / 2;
  drum.castShadow = true;
  group.add(drum);

  const drumCrown = new THREE.Mesh(new THREE.CylinderGeometry(drumR * 1.04, drumR * 1.0, 2.0, 40), turquoiseTrimMat);
  drumCrown.position.y = 66.8;
  group.add(drumCrown);

  // 5. True bulbous Safavid turquoise arabesque main dome + golden alem finial
  const mainDome = buildBulbousDome(29.8, 49, domePair, goldMat, 0.42);
  mainDome.position.y = 66.8;
  group.add(mainDome);

  // Store dome material ref for subtle day/night balance
  const mainDomeMat = (mainDome.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;

  // 6. Twin flanking Safavid minarets with 3-tier muqarnas balconies & bulbous caps
  [-36, 36].forEach((mx) => {
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, 0, 44);

    // Octagonal stone/brick base plinth
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 14, 8), histBrickMat);
    plinth.position.y = 7;
    mGroup.add(plinth);

    // Tall tapering banna'i tiled shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.1, 78, 24), minaretMat);
    shaft.position.y = 53;
    shaft.castShadow = true;
    mGroup.add(shaft);

    // Cobalt calligraphic collar band just beneath muqarnas
    const collarBand = new THREE.Mesh(new THREE.CylinderGeometry(3.92, 3.88, 4.2, 24), lapisFrameMat);
    collarBand.position.y = 90.5;
    mGroup.add(collarBand);

    // 3-tier flared muqarnas cornice supporting cantilevered balcony
    [
      [4.4, 3.9, 1.8, 93.4],
      [5.5, 4.4, 2.0, 95.3],
      [6.8, 5.5, 2.2, 97.4],
    ].forEach(([rt, rb, h, y]) => {
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 16), histBrickMat);
      tier.position.y = y;
      mGroup.add(tier);
    });

    // Balcony railing
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 6.7, 2.8, 24, 1, true), turquoiseTrimMat);
    rail.position.y = 99.8;
    mGroup.add(rail);

    // Narrow upper lantern shaft
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 10, 20), minaretMat);
    lantern.position.y = 104.5;
    mGroup.add(lantern);

    // Mini bulbous turquoise cap + gold finial
    const miniDome = buildBulbousDome(2.9, 5.8, domePair, goldMat, 0.35);
    miniDome.position.y = 109.2;
    mGroup.add(miniDome);

    group.add(mGroup);
  });

  return {
    group,
    setDay(d: number) {
      // At night, gentle floodlight keeps the iconic turquoise tilework legible; in daylight, sunlight takes over cleanly
      mainDomeMat.emissiveIntensity = THREE.MathUtils.lerp(0.42, 0.08, d);
      drumMat.emissiveIntensity = THREE.MathUtils.lerp(0.95, 0.08, d);
      iwanGlowMat.emissiveIntensity = THREE.MathUtils.lerp(1.1, 0.12, d);
      lapisFrameMat.emissiveIntensity = THREE.MathUtils.lerp(0.28, 0.04, d);
      turquoiseTrimMat.emissiveIntensity = THREE.MathUtils.lerp(0.28, 0.04, d);
      minaretMat.emissiveIntensity = THREE.MathUtils.lerp(0.26, 0.04, d);
    },
  };
}
