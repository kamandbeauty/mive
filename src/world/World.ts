import * as THREE from 'three';
import { LOT_W, LOT_D } from '../core/Config';
import { RNG } from '../core/RNG';
import * as T from './Textures';

export interface WorldRefs {
  group: THREE.Group;
  shedCrusherAnchor: THREE.Object3D;
  shedSign: THREE.Mesh;
  shopBoard: THREE.Mesh;
  streetLights: THREE.PointLight[];
  workshopLight: THREE.PointLight;
  trees: THREE.Group[];
  conveyorAnchor: THREE.Object3D;
  vacuumAnchor: THREE.Object3D;
}

function mat(map: THREE.Texture, rough = 0.9, metal = 0.0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: metal });
}

function house(rng: RNG, w: number, d: number, h: number, siding: THREE.Texture, roof: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(siding, 0.85));
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  // gabled roof (prism via extruded triangle)
  const roofH = h * 0.45;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.4, 0); shape.lineTo(w / 2 + 0.4, 0); shape.lineTo(0, roofH); shape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: d + 0.8, bevelEnabled: false });
  const roofMesh = new THREE.Mesh(roofGeo, mat(roof, 0.95));
  roofMesh.position.set(0, h, -d / 2 - 0.4); roofMesh.castShadow = true; g.add(roofMesh);
  // windows with reflective glass + curtains
  const winMat = new THREE.MeshStandardMaterial({ color: 0x9fc4d8, roughness: 0.1, metalness: 0.6, emissive: 0x223344, emissiveIntensity: 0.2 });
  for (let i = 0; i < 4; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 0.08), winMat);
    win.position.set(-w / 4 + (i % 2) * (w / 2), h * 0.55, d / 2 + 0.02);
    g.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.05), mat(siding, 0.8));
    frame.position.set(win.position.x, win.position.y, d / 2 + 0.01); g.add(frame);
  }
  // door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.08), new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.8 }));
  door.position.set(w / 4, 1.05, d / 2 + 0.02); g.add(door);
  // garage
  const garage = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 2.4, 0.15), new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.7 }));
  garage.position.set(-w / 4, 1.2, d / 2 + 0.05); g.add(garage);
  // driveway
  const drive = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 0.06, 6), mat(T.concreteTexture(), 0.95));
  drive.position.set(-w / 4, 0.03, d / 2 + 3); drive.receiveShadow = true; g.add(drive);
  // parked car (static scenery)
  if (rng.next() > 0.4) {
    const car = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(rng.next(), 0.5, 0.35), roughness: 0.25, metalness: 0.6 });
    const bodyC = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 4.2), paint);
    bodyC.position.y = 0.55; bodyC.castShadow = true; car.add(bodyC);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 2.0), new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.15, metalness: 0.4 }));
    cab.position.set(0, 1.05, -0.2); car.add(cab);
    const wheelG = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14);
    const wheelM = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
    for (const [wx, wz] of [[-0.85, 1.4], [0.85, 1.4], [-0.85, -1.4], [0.85, -1.4]]) {
      const wh = new THREE.Mesh(wheelG, wheelM); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.32, wz); car.add(wh);
    }
    car.position.set(-w / 4, 0, d / 2 + 3.2);
    g.add(car);
  }
  // mailbox + house number
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8), mat(T.woodTexture('#6a5238', 2), 0.9));
  post.position.set(w / 2 - 0.6, 0.55, d / 2 + 1.2); g.add(post);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0x2a4a8a, roughness: 0.5, metalness: 0.3 }));
  box.position.set(w / 2 - 0.6, 1.2, d / 2 + 1.2); g.add(box);
  return g;
}

function tree(rng: RNG, kind: 'oak' | 'maple' | 'pine'): THREE.Group {
  const g = new THREE.Group();
  const trunkH = kind === 'pine' ? rng.range(3, 5) : rng.range(2.2, 3.5);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, trunkH, 8), mat(T.woodTexture('#5a4230', 3), 0.95));
  trunk.position.y = trunkH / 2; trunk.castShadow = true; g.add(trunk);
  const leafColors = kind === 'maple' ? [0x7a9a3a, 0xb56a2a, 0xc94f2a] : [0x4a7c3a, 0x3d6b30, 0x5d9b4a];
  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 - i * 0.55, 2.2, 10), new THREE.MeshStandardMaterial({ color: 0x2e5a34, roughness: 0.95 }));
      cone.position.y = trunkH + 0.8 + i * 1.1; cone.castShadow = true; g.add(cone);
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const s = rng.range(1.2, 2.2);
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), new THREE.MeshStandardMaterial({ color: leafColors[Math.floor(rng.next() * leafColors.length)], roughness: 0.95, flatShading: true }));
      blob.position.set(rng.range(-1.2, 1.2), trunkH + rng.range(0.5, 2.2), rng.range(-1.2, 1.2));
      blob.castShadow = true; g.add(blob);
    }
  }
  return g;
}

export function buildWorld(vegDensity = 1): WorldRefs {
  const rng = new RNG(2024);
  const group = new THREE.Group();
  const streetLights: THREE.PointLight[] = [];

  // Ground: player lot + surrounding lawns
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), mat(T.grassTexture(), 1));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; group.add(ground);

  // Road in front (z > LOT_D/2), sidewalk strip
  const road = new THREE.Mesh(new THREE.PlaneGeometry(240, 8), mat(T.asphaltTexture(), 0.95));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, LOT_D / 2 + 6); road.receiveShadow = true; group.add(road);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(240, 2), mat(T.concreteTexture(), 0.95));
  walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.03, LOT_D / 2 + 1); walk.receiveShadow = true; group.add(walk);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(240, 0.14, 0.3), mat(T.concreteTexture(), 0.9));
  curb.position.set(0, 0.07, LOT_D / 2 + 2.05); group.add(curb);
  // centre line
  const line = new THREE.Mesh(new THREE.PlaneGeometry(240, 0.15), new THREE.MeshBasicMaterial({ color: 0xd8c84a }));
  line.rotation.x = -Math.PI / 2; line.position.set(0, 0.04, LOT_D / 2 + 6); group.add(line);

  // Player lot driveway + path
  const pdrive = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 8), mat(T.concreteTexture(), 0.95));
  pdrive.rotation.x = -Math.PI / 2; pdrive.position.set(4.5, 0.04, LOT_D / 2 - 4); pdrive.receiveShadow = true; group.add(pdrive);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 12), mat(T.concreteTexture(), 0.95));
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.04, -2); path.receiveShadow = true; group.add(path);

  // Fences along lot sides
  const fenceMat = mat(T.woodTexture('#9a7a58', 5), 0.9);
  for (const side of [-1, 1]) {
    const fence = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, LOT_D), fenceMat);
    fence.position.set(side * LOT_W / 2, 0.7, 0); fence.castShadow = true; fence.receiveShadow = true; group.add(fence);
  }

  // Neighbouring houses (visual scenery only) — identical lot sizes
  const sidings = ['#c9b8a3', '#a8c0d8', '#d8d0c0', '#b8d0b0', '#e0c8b8'].map((c) => T.sidingTexture(c));
  const roofT = T.roofTexture();
  const houseSpots: [number, number, number][] = [
    [-LOT_W, 0, 0], [LOT_W, 0, 0], [-LOT_W, 0, -LOT_D], [LOT_W, 0, -LOT_D],
    [-LOT_W, 0, LOT_D], [LOT_W, 0, LOT_D], [0, 0, -LOT_D - 6], [-LOT_W * 2, 0, 0], [LOT_W * 2, 0, 0],
  ];
  for (const [hx, , hz] of houseSpots) {
    const h = house(rng, LOT_W * 0.55, 9, rng.range(4.5, 6), sidings[Math.floor(rng.next() * sidings.length)], roofT);
    h.position.set(hx, 0, hz);
    if (hz > 0) h.rotation.y = Math.PI; // face street
    group.add(h);
  }

  // Vegetation
  const trees: THREE.Group[] = [];
  const kinds: ('oak' | 'maple' | 'pine')[] = ['oak', 'maple', 'pine'];
  const nTrees = Math.floor(26 * vegDensity);
  for (let i = 0; i < nTrees; i++) {
    const t = tree(rng, kinds[Math.floor(rng.next() * 3)]);
    // scatter outside player lot mostly, few inside corners
    let x = rng.range(-70, 70), z = rng.range(-60, 60);
    if (Math.abs(x) < LOT_W / 2 + 2 && Math.abs(z) < LOT_D / 2 + 2) { x += (x > 0 ? 1 : -1) * (LOT_W / 2 + 4); }
    t.position.set(x, 0, z);
    t.scale.setScalar(rng.range(0.8, 1.4));
    group.add(t); trees.push(t);
  }
  // bushes + weeds + stones
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x3d6b30, roughness: 1, flatShading: true });
  for (let i = 0; i < 40 * vegDensity; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rng.range(0.3, 0.8), 0), bushMat);
    let x = rng.range(-60, 60), z = rng.range(-50, 50);
    if (Math.abs(x) < LOT_W / 2 && Math.abs(z) < LOT_D / 2) continue;
    b.position.set(x, 0.3, z); b.castShadow = true; group.add(b);
  }

  // Utility poles + power lines + streetlights
  const poleMat = mat(T.woodTexture('#4a3826', 2), 0.95);
  for (let i = -2; i <= 2; i++) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 8, 8), poleMat);
    pole.position.set(i * 28, 4, LOT_D / 2 + 9); pole.castShadow = true; group.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.1), poleMat);
    arm.position.set(i * 28, 7.4, LOT_D / 2 + 8.2); group.add(arm);
    const lamp = new THREE.PointLight(0xffd9a0, 0, 18, 1.8);
    lamp.position.set(i * 28, 7.2, LOT_D / 2 + 7.4); group.add(lamp); streetLights.push(lamp);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe0b0 }));
    bulb.position.copy(lamp.position); group.add(bulb);
  }
  // power lines (catenary-ish via TubeGeometry)
  const lineMat = new THREE.LineBasicMaterial({ color: 0x111111 });
  for (const off of [-0.8, 0, 0.8]) {
    const pts: THREE.Vector3[] = [];
    for (let i = -2; i <= 2; i++) {
      for (let s = 0; s <= 8; s++) {
        const t = s / 8;
        const x = i * 28 + t * 28;
        const y = 7.4 - Math.sin(t * Math.PI) * 0.9;
        pts.push(new THREE.Vector3(x, y, LOT_D / 2 + 9 + off));
      }
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
  }

  // ---- Player shed (4w x 5d x 3h, open front, never upgraded) ----
  const shed = new THREE.Group();
  const wood = mat(T.woodTexture('#7a5c3e', 6), 0.9);
  const shedW = 4, shedD = 5, shedH = 3;
  const shedZ = -11;
  // floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(shedW, 0.12, shedD), mat(T.concreteTexture(), 0.95));
  floor.position.set(0, 0.06, shedZ); floor.receiveShadow = true; shed.add(floor);
  // back + side walls
  const back = new THREE.Mesh(new THREE.BoxGeometry(shedW, shedH, 0.1), wood);
  back.position.set(0, shedH / 2, shedZ - shedD / 2); back.castShadow = true; back.receiveShadow = true; shed.add(back);
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.1, shedH, shedD), wood);
    wall.position.set(side * shedW / 2, shedH / 2, shedZ); wall.castShadow = true; wall.receiveShadow = true; shed.add(wall);
  }
  // roof: corrugated metal, slight gable
  const roofM = mat(T.corrugatedTexture(), 0.55, 0.6);
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(shedW / 2 + 0.4, 0.06, shedD + 0.6), roofM);
    panel.position.set(side * shedW / 4, shedH + 0.45, shedZ);
    panel.rotation.z = -side * 0.28; panel.castShadow = true; shed.add(panel);
  }
  // support beams
  for (const bx of [-1.8, 0, 1.8]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, shedD), wood);
    beam.position.set(bx, shedH - 0.1, shedZ); shed.add(beam);
  }
  // workshop light
  const workshopLight = new THREE.PointLight(0xffe8c0, 12, 10, 1.6);
  workshopLight.position.set(0, 2.6, shedZ);
  // Interior fill light: a cube-shadow map here costs 6 renders and produces blob artefacts
  // on low presets, so the shed relies on the directional sun + geometry shading instead.
  workshopLight.castShadow = false;
  shed.add(workshopLight);
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff2d0 }));
  bulbMesh.position.copy(workshopLight.position); shed.add(bulbMesh);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  cord.position.set(0, 2.9, shedZ); shed.add(cord);

  // Studio Javid sign — physical plaque above crusher on back wall (exact: javiiid.ir)
  const signTex = T.studioSignTexture();
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.95, 0.05),
    [mat(T.woodTexture('#3a2a1c', 2), 0.9), mat(T.woodTexture('#3a2a1c', 2), 0.9), mat(T.woodTexture('#3a2a1c', 2), 0.9),
     mat(T.woodTexture('#3a2a1c', 2), 0.9), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, metalness: 0.2 }), mat(T.woodTexture('#3a2a1c', 2), 0.9)],
  );
  sign.position.set(0, 2.45, shedZ - shedD / 2 + 0.09);
  sign.castShadow = true; shed.add(sign);
  // mounting screws
  const screwM = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.35, metalness: 0.9 });
  for (const [sx, sy] of [[-0.85, 0.4], [0.85, 0.4], [-0.85, -0.4], [0.85, -0.4]]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8), screwM);
    screw.rotation.x = Math.PI / 2; screw.position.set(sx, 2.45 + sy, shedZ - shedD / 2 + 0.13); shed.add(screw);
  }

  // Crusher anchor (equipment built by Crusher module, positioned here)
  const crusherAnchor = new THREE.Object3D();
  crusherAnchor.position.set(0, 0.12, shedZ - 1.2);
  shed.add(crusherAnchor);

  // Equipment purchase board beside shed entrance
  const boardTex = T.shopBoardTexture();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.15, 0.06),
    [mat(T.woodTexture('#4a3826', 2), 0.9), mat(T.woodTexture('#4a3826', 2), 0.9), mat(T.woodTexture('#4a3826', 2), 0.9),
     mat(T.woodTexture('#4a3826', 2), 0.9), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 }), mat(T.woodTexture('#4a3826', 2), 0.9)],
  );
  board.position.set(2.8, 1.5, shedZ + 2.6);
  board.rotation.y = -0.5; board.castShadow = true; shed.add(board);
  const boardPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), mat(T.woodTexture('#4a3826', 2), 0.9));
  boardPost.position.set(2.8, 0.5, shedZ + 2.6); shed.add(boardPost);

  // Vacuum + conveyor predetermined anchors (inside shed footprint, compact)
  const vacuumAnchor = new THREE.Object3D(); vacuumAnchor.position.set(-1.5, 0.12, shedZ - 1.2); shed.add(vacuumAnchor);
  const conveyorAnchor = new THREE.Object3D(); conveyorAnchor.position.set(1.5, 0.12, shedZ); shed.add(conveyorAnchor);

  group.add(shed);
  return { group, shedCrusherAnchor: crusherAnchor, shedSign: sign, shopBoard: board, streetLights, workshopLight, trees, conveyorAnchor, vacuumAnchor };
}
