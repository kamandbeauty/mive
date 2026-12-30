import * as THREE from 'three';
import { makeGlowTexture, makeSwanWingTexture } from './textures';

export interface SwanBoatAssets {
  lanternMaterials: THREE.SpriteMaterial[];
  bodyMat: THREE.MeshStandardMaterial;
  trimMats: THREE.MeshStandardMaterial[];
  beakMat: THREE.MeshStandardMaterial;
  blackMaskMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  wingMats: THREE.MeshStandardMaterial[];
  canopyMats: THREE.MeshStandardMaterial[];
  poleMat: THREE.MeshStandardMaterial;
  seatMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  passengerMats: THREE.MeshStandardMaterial[];
  wheelMat: THREE.MeshStandardMaterial;
  hullGeo: THREE.BufferGeometry;
  bumperGeo: THREE.BufferGeometry;
  chestGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  beakGeo: THREE.BufferGeometry;
  wingGeo: THREE.BufferGeometry;
  tailGeo: THREE.BufferGeometry;
  glowTex: THREE.CanvasTexture;
}

/**
 * Custom variable-radius elliptical loft along an S-curve for an organic, graceful swan neck & head.
 * Forward = +X, Up = +Y, Width = Z.
 */
function buildSwanNeckGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.88, 0.42, 0),
    new THREE.Vector3(1.36, 0.62, 0),
    new THREE.Vector3(1.56, 0.96, 0),
    new THREE.Vector3(1.32, 1.48, 0),
    new THREE.Vector3(1.16, 1.98, 0),
    new THREE.Vector3(1.36, 2.26, 0),
    new THREE.Vector3(1.62, 2.26, 0),
    new THREE.Vector3(1.74, 2.18, 0),
  ]);

  const segments = 32;
  const radial = 16;

  // Radius profile (width Z, thickness perpendicular) along u in [0..1]
  // Starts broad where it blends into the chest, tapers to elegant neck, swells gently into head, closes at face tip.
  const radiusAt = (u: number): [number, number] => {
    if (u < 0.25) {
      const k = u / 0.25;
      return [THREE.MathUtils.lerp(0.56, 0.26, k * k * (3 - 2 * k)), THREE.MathUtils.lerp(0.42, 0.24, k)];
    }
    if (u < 0.68) {
      const k = (u - 0.25) / 0.43;
      const w = THREE.MathUtils.lerp(0.26, 0.145, Math.sin(k * Math.PI * 0.5));
      return [w, w * 1.06];
    }
    if (u < 0.88) {
      const k = (u - 0.68) / 0.20;
      const swell = Math.sin(k * Math.PI * 0.65);
      return [0.145 + swell * 0.065, 0.155 + swell * 0.055];
    }
    const k = (u - 0.88) / 0.12;
    const cap = Math.sqrt(Math.max(0.002, 1 - k * k));
    return [0.205 * cap, 0.195 * cap];
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const upRef = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPoint(u);
    const tangent = curve.getTangent(u).normalize();
    // Normal lies in XY plane perpendicular to tangent
    const normalXY = new THREE.Vector3().crossVectors(upRef, tangent).normalize();
    const [rZ, rN] = radiusAt(u);

    for (let j = 0; j <= radial; j++) {
      const v = j / radial;
      const ang = v * Math.PI * 2;
      const cz = Math.cos(ang) * rZ;
      const cn = Math.sin(ang) * rN;
      positions.push(
        p.x + normalXY.x * cn,
        p.y + normalXY.y * cn,
        p.z + cz,
      );
      uvs.push(u, v);
    }
  }

  const stride = radial + 1;
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1);
      indices.push(a + 1, b, b + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Graceful downward-curving tapered mute-swan beak oriented along +X */
function buildBeakGeometry(): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(0.115, 0.36, 12);
  geo.rotateZ(-Math.PI / 2); // tip points to +X
  geo.scale(1.0, 0.72, 0.92); // flatter duck/swan bill shape
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const t = Math.max(0, (x + 0.18) / 0.36);
    pos.setY(i, pos.getY(i) - t * t * 0.065); // subtle downward curve at tip
  }
  geo.computeVertexNormals();
  return geo;
}

/** Flat rounded pontoon hull with twin-pontoon stern transom silhouette */
function buildHullGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.82, -0.94);
  s.lineTo(0.85, -0.96);
  s.quadraticCurveTo(1.92, -0.82, 2.02, 0);
  s.quadraticCurveTo(1.92, 0.82, 0.85, 0.96);
  s.lineTo(-1.82, 0.94);
  s.quadraticCurveTo(-1.92, 0.92, -1.92, 0.78);
  s.lineTo(-1.92, -0.78);
  s.quadraticCurveTo(-1.92, -0.92, -1.82, -0.94);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.10,
    bevelSize: 0.09,
    bevelSegments: 3,
    curveSegments: 16,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.02, 0);
  return g;
}

/** Continuous perimeter rubber bumper / decorative stripe around the hull (clears bevel cleanly) */
function buildBumperGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const raw = new THREE.Shape();
  raw.moveTo(-1.86, -1.045);
  raw.lineTo(0.86, -1.065);
  raw.quadraticCurveTo(2.04, -0.91, 2.13, 0);
  raw.quadraticCurveTo(2.04, 0.91, 0.86, 1.065);
  raw.lineTo(-1.86, 1.045);
  raw.lineTo(-2.01, 0.84);
  raw.lineTo(-2.01, -0.84);
  raw.closePath();
  raw.getPoints(48).forEach((p) => pts.push(new THREE.Vector3(p.x, 0.34, p.y)));
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 72, 0.044, 8, true);
}

/** Sculpted raised swan wing (one flank; mirrored cleanly via rotation/scale for the other side) */
function buildWingGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Starts sweeping up from front chest (x=+1.0), curves back into arched upper feather crest,
  // fans out into three layered scalloped feather tips at rear (x=-1.65)
  s.moveTo(-1.55, 0.0);
  s.lineTo(0.95, 0.0);
  s.quadraticCurveTo(1.25, 0.25, 0.95, 0.56);
  s.quadraticCurveTo(0.35, 0.42, -0.18, 0.62);
  s.quadraticCurveTo(-0.85, 0.88, -1.42, 1.05); // tall swept primary feather tip
  s.quadraticCurveTo(-1.26, 0.78, -1.62, 0.72); // secondary notch
  s.quadraticCurveTo(-1.38, 0.50, -1.72, 0.42); // lower notch
  s.quadraticCurveTo(-1.58, 0.22, -1.55, 0.0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 14,
  });
  // Normalize UVs into [0,1] for feather texture mapping
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const uv = g.attributes.uv;
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(
      i,
      (pos.getX(i) - bb.min.x) / Math.max(0.01, bb.max.x - bb.min.x),
      (pos.getY(i) - bb.min.y) / Math.max(0.01, bb.max.y - bb.min.y),
    );
  }
  g.translate(0, 0, -0.08);
  return g;
}

/** Sculpted upturned rear swan tail flanking the paddlewheel transom */
function buildTailGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.72, 0.0);
  s.lineTo(-0.98, 0.0);
  s.lineTo(-1.05, 0.34);
  s.quadraticCurveTo(-1.42, 0.58, -1.82, 0.82);
  s.quadraticCurveTo(-1.75, 0.38, -1.72, 0.0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  g.translate(0, 0, -0.48);
  return g;
}

export function createSwanBoatAssets(): SwanBoatAssets {
  const lanternMaterials: THREE.SpriteMaterial[] = [];
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf7f9fc,
    roughness: 0.28,
    metalness: 0.05,
  });
  const trimHexes = [0x145388, 0x16786b, 0x8f242c, 0x243b6b, 0xc28a1d];
  const trimMats = trimHexes.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.1 }));
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf05c1c, roughness: 0.32, metalness: 0.04 });
  const blackMaskMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.1, metalness: 0.3 });

  const wingAccents = ['#ffffff', '#dce9f2', '#d7ece4', '#f2e8dc'];
  const wingMats = wingAccents.map((acc) => new THREE.MeshStandardMaterial({
    map: makeSwanWingTexture(acc),
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.04,
  }));

  const canopyMats = [0xf2f5f9, 0x1a486e, 0x196658, 0x8c2a32].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, side: THREE.DoubleSide }),
  );

  const chestGeo = new THREE.SphereGeometry(0.68, 18, 14);
  chestGeo.scale(1.18, 0.72, 1.08);

  return {
    bodyMat,
    trimMats,
    beakMat,
    blackMaskMat,
    eyeMat,
    wingMats,
    canopyMats,
    poleMat: new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.25, metalness: 0.85 }),
    seatMat: new THREE.MeshStandardMaterial({ color: 0x245d78, roughness: 0.72 }),
    skinMat: new THREE.MeshStandardMaterial({ color: 0xcfa384, roughness: 0.85 }),
    passengerMats: [0x2a3347, 0x7d2b35, 0x35533b, 0xc4b494, 0x3a4f7a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })),
    wheelMat: new THREE.MeshStandardMaterial({ color: 0x394452, roughness: 0.45, metalness: 0.55 }),
    hullGeo: buildHullGeometry(),
    bumperGeo: buildBumperGeometry(),
    chestGeo,
    neckGeo: buildSwanNeckGeometry(),
    beakGeo: buildBeakGeometry(),
    wingGeo: buildWingGeometry(),
    tailGeo: buildTailGeometry(),
    glowTex: makeGlowTexture(),
    lanternMaterials,
  };
}

export interface SwanBoatInstance {
  group: THREE.Group;
  paddleWheel: THREE.Group;
}

export function createSwanBoat(assets: SwanBoatAssets, variant: number, withCanopy: boolean): SwanBoatInstance {
  const group = new THREE.Group();
  const trimMat = assets.trimMats[variant % assets.trimMats.length];
  const wingMat = assets.wingMats[variant % assets.wingMats.length];

  // 1. Flat rounded fiberglass pontoon base hull + perimeter rubber bumper/stripe
  const hull = new THREE.Mesh(assets.hullGeo, assets.bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  const bumper = new THREE.Mesh(assets.bumperGeo, trimMat);
  group.add(bumper);

  // Subtle decorative lower waterline stripe
  const stripe = new THREE.Mesh(assets.bumperGeo, trimMat);
  stripe.position.y = -0.16;
  stripe.scale.set(1.0, 0.65, 1.0);
  group.add(stripe);

  // 2. Sculpted swan breast / chest blending seamlessly into the S-curved neck
  const chest = new THREE.Mesh(assets.chestGeo, assets.bodyMat);
  chest.position.set(0.96, 0.52, 0);
  chest.castShadow = true;
  group.add(chest);

  // 3. Graceful custom-lofted S-curved swan neck & head
  const neck = new THREE.Mesh(assets.neckGeo, assets.bodyMat);
  neck.castShadow = true;
  group.add(neck);

  // 4. Mute swan facial details: orange-red tapered beak, black basal knob, black eye mask & glossy eyes
  const beak = new THREE.Mesh(assets.beakGeo, assets.beakMat);
  beak.position.set(1.86, 2.16, 0);
  group.add(beak);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), assets.blackMaskMat);
  knob.scale.set(1.15, 0.85, 0.85);
  knob.position.set(1.76, 2.24, 0);
  group.add(knob);

  [-1, 1].forEach((s) => {
    // Black lore / eye-mask triangle from eye toward base of beak
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), assets.blackMaskMat);
    mask.scale.set(1.6, 0.72, 0.45);
    mask.position.set(1.68, 2.22, s * 0.135);
    group.add(mask);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), assets.eyeMat);
    eye.position.set(1.62, 2.24, s * 0.165);
    group.add(eye);
  });

  // 5. Raised sculpted wings flanking the open cockpit (flared slightly outward like real swan boats!)
  [-1, 1].forEach((s) => {
    const wing = new THREE.Mesh(assets.wingGeo, wingMat);
    wing.position.set(0.05, 0.42, s * 0.76);
    wing.rotation.y = -s * 0.08;
    wing.rotation.x = s * 0.08;
    wing.castShadow = true;
    wing.receiveShadow = true;
    group.add(wing);
  });

  // 6. Upturned sculpted tail fairing behind seats
  const tail = new THREE.Mesh(assets.tailGeo, assets.bodyMat);
  tail.position.set(-0.02, 0.44, 0);
  tail.castShadow = true;
  group.add(tail);

  // 7. Recessed rear paddlewheel (spins smoothly with motion!)
  const paddleWheel = new THREE.Group();
  paddleWheel.position.set(-1.72, 0.30, 0);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.74, 8), assets.wheelMat);
  axle.rotation.x = Math.PI / 2;
  paddleWheel.add(axle);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.64), trimMat);
    blade.rotation.z = (i / 6) * Math.PI;
    paddleWheel.add(blade);
  }
  group.add(paddleWheel);

  // 8. Cockpit bench seat, front pedal crank well & steering handle + two passengers
  const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.32), assets.seatMat);
  cockpitFloor.position.set(-0.18, 0.48, 0);
  group.add(cockpitFloor);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 1.24), assets.seatMat);
  bench.position.set(-0.62, 0.66, 0);
  group.add(bench);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 1.22), assets.seatMat);
  backrest.position.set(-0.88, 0.96, 0);
  backrest.rotation.z = 0.14;
  group.add(backrest);

  // Steering console & tiller handle
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.42), assets.bodyMat);
  consoleBox.position.set(0.32, 0.64, 0);
  group.add(consoleBox);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 12), assets.wheelMat);
  wheel.rotation.y = Math.PI / 2;
  wheel.position.set(0.16, 0.88, 0);
  group.add(wheel);

  // Two seated passengers facing forward (+X) between the raised swan wings
  [-0.31, 0.31].forEach((pz, pIdx) => {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.46, 0.32),
      assets.passengerMats[(variant + pIdx) % assets.passengerMats.length],
    );
    body.position.set(-0.56, 1.02, pz);
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), assets.skinMat);
    head.position.set(-0.54, 1.38, pz);
    group.add(head);
  });

  // 9. Optional curved Bimini sun canopy on slim stainless poles (authentic swan1/swan2 look!)
  if (withCanopy) {
    const cGeo = new THREE.PlaneGeometry(1.42, 1.56, 8, 8);
    cGeo.rotateX(-Math.PI / 2);
    const cp = cGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i);
      const z = cp.getZ(i);
      // Graceful shallow arch bowing higher at center along both X and Z
      const arch = 0.20 * (1 - (x / 0.71) * (x / 0.71)) + 0.07 * (1 - (z / 0.78) * (z / 0.78));
      cp.setY(i, arch);
    }
    cGeo.computeVertexNormals();
    const canopy = new THREE.Mesh(cGeo, assets.canopyMats[variant % assets.canopyMats.length]);
    canopy.position.set(-0.34, 1.82, 0);
    canopy.castShadow = true;
    group.add(canopy);

    [[-0.90, -0.68, -0.09], [-0.90, 0.68, -0.09], [0.20, -0.68, 0.07], [0.20, 0.68, 0.07]].forEach(([px, pz, tilt]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.34, 6), assets.poleMat);
      pole.position.set(px, 1.22, pz);
      pole.rotation.z = tilt;
      group.add(pole);
    });
  } else {
    // Soft warm lantern glow at stern at night
    const sm = new THREE.SpriteMaterial({
      map: assets.glowTex,
      color: 0xffd796,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    assets.lanternMaterials.push(sm);
    const spr = new THREE.Sprite(sm);
    spr.position.set(-1.68, 1.18, 0);
    spr.scale.setScalar(1.4);
    group.add(spr);
  }

  // Slightly scale up so the iconic swan silhouette reads effortlessly from the river postcard angle
  group.scale.setScalar(1.25);
  return { group, paddleWheel };
}
