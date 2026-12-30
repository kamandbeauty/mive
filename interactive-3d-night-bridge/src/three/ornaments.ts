import * as THREE from 'three';
import { makeTurquoiseTileTexture } from './textures';

export interface BridgeOrnamentParams {
  group: THREE.Group;
  L: number;
  halfW: number;
  halfL: number;
  pitch: number;
  archHalf: number;
  lowSpring: number;
  lowRise: number;
  upTop: number;
  smallCenters: number[];
  smallSill: number;
  smallSpring: number;
  smallRise: number;
  allPierPos: number[];
  lowerCenters: number[];
  s99: number;
  brickMat: THREE.Material;
  voussoirMat: THREE.Material;
  trimMat: THREE.Material;
  darkWindowMat: THREE.Material;
  ironMat: THREE.Material;
  uBridgeGlow: { value: number };
  mBox: (w: number, h: number, d: number) => THREE.BoxGeometry;
}

/**
 * Architectural ornamentation of Si-o-se Pol: brick chevron spandrel fans (شاخ بزی / بنايی),
 * corbelled capitals, 99 stone sill copings & keystones, dentil tower cornices, carved
 * cutwater caps, submerged stone foundation apron, lantern niches, and turquoise central accents.
 */
export function addBridgeOrnaments(p: BridgeOrnamentParams) {
  const {
    group, L, halfW, halfL, pitch, archHalf, lowSpring, lowRise, upTop,
    smallCenters, smallSill, smallSpring, smallRise, allPierPos, lowerCenters, s99,
    brickMat, voussoirMat, trimMat, darkWindowMat, ironMat, uBridgeGlow, mBox,
  } = p;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3(1, 1, 1);

  const place = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rotY = 0, rotZ = 0, sx = 1, sy = 1, sz = 1) => {
    q.setFromEuler(new THREE.Euler(0, rotY, rotZ));
    m4.compose(pos.set(x, y, z), q, scale.set(sx, sy, sz));
    mesh.setMatrixAt(i, m4);
  };

  // 1. Submerged wet-stone foundation apron (real Safavid foundation slab is ~30m wide, below waterline)
  const wetStoneMat = new THREE.MeshStandardMaterial({ color: 0x4a453d, roughness: 0.95 });
  const apron = new THREE.Mesh(mBox(L + 12, 1.4, W_APRON), wetStoneMat);
  apron.position.set(0, -1.35, 0);
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Diagonal brick chevron ribs (شاخ بزی) radiating from each lower arch apex across its spandrel
  const chevronGeo = mBox(1.35, 0.13, 0.10);
  const chevInst = new THREE.InstancedMesh(chevronGeo, voussoirMat, lowerCenters.length * 2 * 2 * 3);
  let ci = 0;
  lowerCenters.forEach(cx => {
    [1, -1].forEach(side => {
      [-1, 1].forEach(dir => {
        for (let k = 0; k < 3; k++) {
          const y0 = lowSpring + lowRise + 0.25 + k * 0.34;
          const x0 = cx + dir * (0.55 + k * 0.52);
          place(chevInst, ci++, x0, y0, side * (halfW + 0.12), 0, -dir * 0.68);
        }
      });
    });
  });
  chevInst.receiveShadow = true;
  group.add(chevInst);

  // 3. Molded brick capitals crowning each lower pier pilaster (stepped corbel pairs)
  const capGeo1 = mBox(0.82, 0.20, 0.32);
  const capGeo2 = mBox(1.06, 0.16, 0.40);
  const capInst1 = new THREE.InstancedMesh(capGeo1, trimMat, allPierPos.length * 2);
  const capInst2 = new THREE.InstancedMesh(capGeo2, brickMat, allPierPos.length * 2);
  let pi = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    place(capInst1, pi, xp, 8.18, s * (halfW + 0.12));
    place(capInst2, pi, xp, 8.34, s * (halfW + 0.14));
    pi++;
  }));
  group.add(capInst1, capInst2);

  // 4. Continuous stone sill coping under the 99 small arches + tiny projection corbels
  [1, -1].forEach(s => {
    const sill = new THREE.Mesh(mBox(L, 0.16, 0.44), trimMat);
    sill.position.set(0, smallSill - 0.04, s * (halfW + 0.12));
    group.add(sill);

    // Thin decorative brick herringbone band just below the top roofline
    const band = new THREE.Mesh(mBox(L, 0.28, 0.18), voussoirMat);
    band.position.set(0, upTop - 0.55, s * (halfW + 0.14));
    group.add(band);
    const band2 = new THREE.Mesh(mBox(L, 0.11, 0.24), trimMat);
    band2.position.set(0, upTop - 0.78, s * (halfW + 0.15));
    group.add(band2);
  });

  // 5. Keystone at apex of each of the 99 small arches + small brick corbel between every 3 arches
  const keyGeo = mBox(0.26, 0.34, 0.18);
  const keyInst = new THREE.InstancedMesh(keyGeo, trimMat, smallCenters.length * 2);
  let ki = 0;
  smallCenters.forEach(cx => [1, -1].forEach(s => {
    place(keyInst, ki++, cx, smallSpring + smallRise + 0.06, s * (halfW + 0.16), 0, 0, 1, 1, 1);
  }));
  group.add(keyInst);

  const corbelGeo = mBox(0.42, 0.24, 0.32);
  const corbelInst = new THREE.InstancedMesh(corbelGeo, voussoirMat, 100 * 2);
  let corbi = 0;
  for (let j = 0; j <= 99; j++) {
    const x = -halfL + j * s99;
    [1, -1].forEach(s => place(corbelInst, corbi++, x, upTop - 0.16, s * (halfW + 0.18)));
  }
  group.add(corbelInst);

  // 6. Dentil brick cornice (دندان موشی) around the 4 round stone corner towers
  const dentilGeo = mBox(0.34, 0.34, 0.42);
  const towerX = halfL - 0.8, towerZ = 5.0, towerR = 2.88;
  const dentilInst = new THREE.InstancedMesh(dentilGeo, brickMat, 4 * 32);
  let di = 0;
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      place(dentilInst, di++, sx * towerX + Math.sin(a) * (towerR + 0.06), 14.88, sz * towerZ + Math.cos(a) * (towerR + 0.06), a);
    }
  }));
  dentilInst.castShadow = true;
  group.add(dentilInst);

  // 7. Carved stone capstones on the cutwater triangular noses + molded rim around pier platforms
  const capStoneGeo = mBox(1.6, 0.22, 2.5);
  const capStoneInst = new THREE.InstancedMesh(capStoneGeo, trimMat, allPierPos.length);
  allPierPos.forEach((xp, i) => place(capStoneInst, i, xp, 3.42, -halfW - 0.65));
  capStoneInst.castShadow = true;
  group.add(capStoneInst);

  // Stone curb strips around platform slabs on both facades
  const curbGeo = mBox(4.55, 0.16, 0.24);
  const curbInst = new THREE.InstancedMesh(curbGeo, trimMat, allPierPos.length * 2 * 2);
  let cui = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    place(curbInst, cui++, xp, 1.52, s * (halfW + 3.32));
    place(curbInst, cui++, xp, 1.52, s * (halfW - 0.02));
  }));
  group.add(curbInst);

  // 8. Iron wall lanterns on every pier pilaster (both facades): bracket arm, drop rod,
  //    pyramidal cap, corner posts, amber glass core and drip tray. The glass glows
  //    warm orange (with bloom) only when the bridge lights are switched on.
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffd9a0, roughness: 0.35, metalness: 0,
    emissive: new THREE.Color(0xff9a3d), emissiveIntensity: 0,
  });
  const pierCount = allPierPos.length * 2;
  const bracketGeo = mBox(0.13, 0.13, 0.92);
  const rodGeo = mBox(0.05, 0.42, 0.05);
  const capLampGeo = new THREE.CylinderGeometry(0.05, 0.3, 0.2, 4, 1);
  const glassGeo = new THREE.BoxGeometry(0.36, 0.44, 0.36);
  const trayGeo = mBox(0.46, 0.06, 0.46);
  const postGeo = mBox(0.045, 0.46, 0.045);
  const bracketInst = new THREE.InstancedMesh(bracketGeo, ironMat, pierCount);
  const rodInst = new THREE.InstancedMesh(rodGeo, ironMat, pierCount);
  const capLampInst = new THREE.InstancedMesh(capLampGeo, ironMat, pierCount);
  const glassInst = new THREE.InstancedMesh(glassGeo, lanternGlassMat, pierCount);
  const trayInst = new THREE.InstancedMesh(trayGeo, ironMat, pierCount);
  const postInst = new THREE.InstancedMesh(postGeo, ironMat, pierCount * 4);
  let bi = 0, poi = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    const lz = s * (halfW + 0.88); // lantern centre, clear of the pilaster face
    place(bracketInst, bi, xp, 5.72, s * (halfW + 0.5));
    place(rodInst, bi, xp, 5.5, lz);
    place(capLampInst, bi, xp, 5.22, lz, Math.PI / 4);
    place(glassInst, bi, xp, 4.92, lz);
    place(trayInst, bi, xp, 4.67, lz);
    [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]].forEach(([dx, dz]) => {
      place(postInst, poi++, xp + dx, 4.92, lz + dz);
    });
    bi++;
  }));
  [bracketInst, rodInst, capLampInst, glassInst, trayInst, postInst].forEach(m => {
    m.castShadow = true;
    group.add(m);
  });

  // 9. Dark turquoise tile-inlay medallions in spandrels of the 5 central lower arches,
  //    illuminated in turquoise only when the bridge lights are switched on (like real night panorama!)
  const turqTex = makeTurquoiseTileTexture();
  const turqMat = new THREE.MeshStandardMaterial({
    map: turqTex,
    color: 0x1e7e8e,
    roughness: 0.25,
    metalness: 0.15,
    emissive: new THREE.Color(0x22c9d8),
    emissiveIntensity: 0,
  });
  const medGeo = new THREE.CircleGeometry(0.52, 16);
  const medInst = new THREE.InstancedMesh(medGeo, turqMat, 5 * 2);
  let mi = 0;
  [-2, -1, 0, 1, 2].forEach(i => {
    const cx = lowerCenters[16 + i];
    [1, -1].forEach(s => {
      place(medInst, mi++, cx, lowSpring + lowRise + 0.45, s * (halfW + 0.16), s > 0 ? 0 : Math.PI);
    });
  });
  group.add(medInst);

  // Subtle teal wash inside the central 5 lower vaults when bridge lights are ON
  const tealMat = new THREE.MeshStandardMaterial({
    map: turqTex,
    color: 0x166d80,
    roughness: 0.65,
    emissive: new THREE.Color(0x16c2d4),
    emissiveIntensity: 0,
    side: THREE.DoubleSide,
  });
  const innerTealGeo = mBox(pitch - 0.5, 0.14, 0.14);
  const innerTealInst = new THREE.InstancedMesh(innerTealGeo, tealMat, 5 * 2);
  let ti = 0;
  [-2, -1, 0, 1, 2].forEach(i => {
    const cx = lowerCenters[16 + i];
    [1, -1].forEach(s => place(innerTealInst, ti++, cx, lowSpring + lowRise + 0.25, s * (halfW - 0.7)));
  });
  group.add(innerTealInst);

  // 10. Decorative recessed arched doorway on the four corner towers' lower drums
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-0.72, 0);
  doorShape.lineTo(-0.72, 1.55);
  doorShape.quadraticCurveTo(-0.55, 1.98, 0, 2.15);
  doorShape.quadraticCurveTo(0.55, 1.98, 0.72, 1.55);
  doorShape.lineTo(0.72, 0);
  doorShape.closePath();
  const doorGeo = new THREE.ExtrudeGeometry(doorShape, { depth: 0.14, bevelEnabled: false });
  doorGeo.translate(0, 0, -0.07);
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
    const door = new THREE.Mesh(doorGeo, darkWindowMat);
    door.position.set(sx * towerX, 1.0, sz * towerZ + sz * (towerR + 0.02));
    group.add(door);
  }));

  // 11. Transverse brick ribs (پشت‌بند طاق) following the pointed-arch intrados inside
  //     every lower vault — four ribs per arch, near both faces and mid-tunnel.
  const ribArchPts: THREE.Vector3[] = (() => {
    const c = Math.max(0, (lowRise * lowRise - archHalf * archHalf) / (2 * archHalf));
    const R = archHalf + c;
    const thMax = Math.acos(Math.min(1, Math.max(-1, c / R)));
    const pts: THREE.Vector3[] = [];
    const seg = 10;
    for (let i = 0; i <= seg; i++) {
      const t = Math.PI - (i / seg) * thMax;
      pts.push(new THREE.Vector3(c + R * Math.cos(t), lowSpring + R * Math.sin(t), 0));
    }
    for (let i = 1; i <= seg; i++) {
      const t = thMax * (1 - i / seg);
      pts.push(new THREE.Vector3(-c + R * Math.cos(t), lowSpring + R * Math.sin(t), 0));
    }
    return pts;
  })();
  const ribCurve = new THREE.CatmullRomCurve3(ribArchPts);
  const ribTubeGeo = new THREE.TubeGeometry(ribCurve, 24, 0.11, 6, false);
  const ribZ = [-5.9, -2.0, 2.0, 5.9];
  const ribInst2 = new THREE.InstancedMesh(ribTubeGeo, voussoirMat, lowerCenters.length * ribZ.length);
  let vbi = 0;
  lowerCenters.forEach(cx => ribZ.forEach(z => place(ribInst2, vbi++, cx, 0, z)));
  ribInst2.receiveShadow = true;
  group.add(ribInst2);

  // 12. Stone benches with backrests on every pier platform (سکوهای پایه), facing the river
  const benchSeatGeo = mBox(2.4, 0.14, 0.55);
  const benchBackGeo = mBox(2.4, 0.48, 0.09);
  const benchLegGeo = mBox(0.2, 0.42, 0.45);
  const benchPostGeo = mBox(0.1, 1.0, 0.09);
  const benchSeatInst = new THREE.InstancedMesh(benchSeatGeo, trimMat, pierCount);
  const benchBackInst = new THREE.InstancedMesh(benchBackGeo, trimMat, pierCount);
  const benchLegInst = new THREE.InstancedMesh(benchLegGeo, trimMat, pierCount * 2);
  const benchPostInst = new THREE.InstancedMesh(benchPostGeo, trimMat, pierCount * 2);
  let bei = 0, bli = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    const bz = s * (halfW + 2.55);
    const backZ = s * (halfW + 2.26);
    place(benchSeatInst, bei, xp, 1.97, bz);
    place(benchBackInst, bei, xp, 2.28, backZ);
    [-0.92, 0.92].forEach(dx => {
      place(benchLegInst, bli, xp + dx, 1.69, bz);
      place(benchPostInst, bli, xp + dx, 1.95, backZ);
      bli++;
    });
    bei++;
  }));
  [benchSeatInst, benchBackInst, benchLegInst, benchPostInst].forEach(m => {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  return {
    setGlow(level: number) {
      turqMat.emissiveIntensity = level * 0.55;
      tealMat.emissiveIntensity = level * 0.45;
      lanternGlassMat.emissiveIntensity = level * 2.6;
      void uBridgeGlow;
    },
  };
}

const W_APRON = 21; // submerged stone foundation apron total width
