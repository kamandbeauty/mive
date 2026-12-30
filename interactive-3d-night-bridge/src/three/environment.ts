import * as THREE from 'three';
import { createRiverSurface } from './water';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  mulberry32, makeStoneTextures, makePaverTextures, makeRoadTexture,
  makeGlowTexture, makeSoftTexture, makeMoonTexture, makeSafavidDomeTexture, makeFacadeMaterials, makeStreetFacadeMaterials,
} from './textures';
import { buildBulbousDome, buildSafavidMosque } from './mosque';
import { addCityDetails } from './buildings';

export interface EnvironmentHandle {
  dispose: () => void;
  setDay: (d: number) => void;
  waterUniforms: { uTime: { value: number } };
  skyUniforms: { uTime: { value: number } };
  update: (t: number, dt: number) => void;
  benchesPositions: [number, number, number][];
}

/** Set a solid color + aGlow on non-indexed geometry for merging */
function prep(geo: THREE.BufferGeometry, hex: number, glowFn?: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  // strip extra attributes so merge always succeeds
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
  }
  if (!g.attributes.uv) {
    const n = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const ag = new Float32Array(pos.count);
  const c = new THREE.Color(hex);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const v = 0.9 + ((Math.sin(x * 12.7 + y * 7.3 + z * 5.1) + 1) * 0.5) * 0.22;
    col[i * 3] = c.r * v; col[i * 3 + 1] = c.g * v; col[i * 3 + 2] = c.b * v;
    ag[i] = glowFn ? glowFn(x, y, z) : 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(ag, 1));
  return g;
}

export function buildEnvironment(scene: THREE.Scene): EnvironmentHandle {
  const rnd = mulberry32(12345);
  const envGroup = new THREE.Group(); scene.add(envGroup);
  const cityNight = { value: 1 }; // 1 = city lights on, 0 = day (all city/street lights off)

  // ================= SKY, MOON, STARS =================
  const skyUniforms = {
    uTime: { value: 0 },
    uTop: { value: new THREE.Color(0x020713) },
    uMid: { value: new THREE.Color(0x0a1c3c) },
    uHor: { value: new THREE.Color(0x1b355c) },
    uCity: { value: new THREE.Color(0x5a3822) },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: skyUniforms,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uTop,uMid,uHor,uCity; varying vec3 vDir;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      float noise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uTop, smoothstep(0.22, 0.75, h));
        // city warm glow strongest toward north (-z) horizon
        float cityAmt = (0.55 + 0.45 * (-d.z * 0.7 + d.x * 0.3));
        col += uCity * exp(-max(h,0.0)*16.0) * cityAmt * 0.85;
        // faint Milky Way band
        vec3 md = normalize(vec3(0.55, 0.72, -0.42));
        float band = exp(-pow(dot(d, md)*6.5, 2.0));
        float neb = noise(d*14.0)*0.6 + noise(d*34.0)*0.4;
        col += vec3(0.05,0.075,0.13) * band * neb * smoothstep(0.05,0.35,h) * 0.8;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3600, 48, 32), skyMat);
  sky.renderOrder = -100; envGroup.add(sky);

  // Twinkling stars (3800 points with individual sizes & phases)
  const starCount = 3800;
  const sPos = new Float32Array(starCount * 3), sPhase = new Float32Array(starCount), sSize = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = rnd() * Math.PI * 2;
    const phi = Math.acos(0.02 + rnd() * 0.97);
    const r = 3200;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi);
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    sPhase[i] = rnd() * Math.PI * 2; sSize[i] = 1.0 + rnd() * rnd() * 3.2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: skyUniforms.uTime, uVis: { value: 1 } },
    vertexShader: `
      attribute float aPhase; attribute float aSize; uniform float uTime; uniform float uVis; varying float vA;
      void main(){
        vA = (0.45 + 0.55*sin(uTime*(1.2 + aSize*0.4) + aPhase*7.0)) * (0.5 + aSize*0.18) * uVis;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * 1.7;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = length(c)*2.0;
        float a = exp(-d*d*4.5) * vA;
        gl_FragColor = vec4(vec3(0.82, 0.90, 1.0) * a, a);
      }`,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.layers.set(1);
  stars.renderOrder = -90; envGroup.add(stars);

  // Moon placed on northwest-ish sky so it is visible in main view above the bridge & reflects in water
  const glowTex = makeGlowTexture(), softTex = makeSoftTexture();
  const moonPos = new THREE.Vector3(-560, 235, -640);
  const moonGroup = new THREE.Group(); moonGroup.position.copy(moonPos);
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 32), new THREE.MeshBasicMaterial({ map: makeMoonTexture(), color: new THREE.Color(1.6, 1.65, 1.8), fog: false }));
  moonGroup.add(moonMesh);
  const mHalo1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xbcd8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  mHalo1.scale.setScalar(250); moonGroup.add(mHalo1);
  const mHalo2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0x6f9be8, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  mHalo2.scale.set(680, 420, 1); moonGroup.add(mHalo2);
  envGroup.add(moonGroup);

  // Drifting moonlit clouds
  const clouds: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const sm = new THREE.SpriteMaterial({ map: softTex, color: 0x7c99c9, transparent: true, opacity: 0.08 + rnd() * 0.07, depthWrite: false, fog: false });
    const sp = new THREE.Sprite(sm);
    sp.position.set((rnd() - 0.5) * 2600, 330 + rnd() * 260, (rnd() - 0.5) * 2600);
    sp.scale.set(520 + rnd() * 420, 110 + rnd() * 90, 1);
    clouds.push(sp); envGroup.add(sp);
  }

  // Shooting star (occasional meteor)
  const meteor = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xdcebff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  meteor.layers.set(1);
  meteor.scale.set(28, 4, 1); envGroup.add(meteor);

  // Distant mountain silhouettes: one continuous rugged Zagros ridge ring (not cones!)
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x182238, roughness: 1, flatShading: true });
  {
    const NSEG = 220, R_IN = 1750, R_TOP = 2050;
    const pos: number[] = [], idx: number[] = [];
    const hAt = (a: number) => {
      const southBoost = Math.max(0, Math.sin(a)) * 140; // Soffeh higher to south (+Z)
      return 85 + southBoost * 0.8 + 55 * Math.sin(a * 9 + 0.8) + 36 * Math.sin(a * 23 + 2.1) + 26 * Math.abs(Math.sin(a * 61)) + 20 * (rnd() - 0.5);
    };
    for (let i = 0; i <= NSEG; i++) {
      const a = (i / NSEG) * Math.PI * 2;
      const h = Math.max(45, hAt(a));
      // base point (outer, y=-30), peak point (inner ridge, y=h), outer foothill
      pos.push(Math.cos(a) * (R_TOP + 280), -40, Math.sin(a) * (R_TOP + 280));
      pos.push(Math.cos(a) * R_TOP, h, Math.sin(a) * R_TOP);
      pos.push(Math.cos(a) * (R_IN + 120), h * 0.28, Math.sin(a) * (R_IN + 120));
      pos.push(Math.cos(a) * R_IN, -40, Math.sin(a) * R_IN);
    }
    for (let i = 0; i < NSEG; i++) {
      const b0 = i * 4, b1 = (i + 1) * 4;
      for (let k = 0; k < 3; k++) {
        idx.push(b0 + k, b1 + k, b1 + k + 1, b0 + k, b1 + k + 1, b0 + k + 1);
      }
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    mg.setIndex(idx); mg.computeVertexNormals();
    const mtn = new THREE.Mesh(mg, mountainMat);
    envGroup.add(mtn);
  }

  const riverSurface = createRiverSurface();
  envGroup.add(riverSurface.mesh);
  const waterUniforms = { uTime: riverSurface.uniforms.uTime };

  // ================= EMBANKMENTS, PLATFORMS, PROMENADES, STEPS =================
  const sP = makeStoneTextures(77); sP.map.repeat.set(1 / 4, 1 / 4); sP.bump.repeat.set(1 / 4, 1 / 4);
  const pP = makePaverTextures(); pP.map.repeat.set(1 / 4, 1 / 4); pP.bump.repeat.set(1 / 4, 1 / 4);
  const stoneMat = new THREE.MeshStandardMaterial({ map: sP.map, bumpMap: sP.bump, bumpScale: 0.12, roughness: 0.88, color: 0xd6cbb8 });
  const paverMat = new THREE.MeshStandardMaterial({ map: pP.map, bumpMap: pP.bump, bumpScale: 0.12, roughness: 0.92, color: 0xb8b0a2 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x1a2e1c, roughness: 1 });
  const roadTex = makeRoadTexture();
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88, color: 0xc8d2e0 });

  const metersBox = (w: number, h: number, d: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k; uv.setXY(i, uv.getX(i) * sizes[f][0], uv.getY(i) * sizes[f][1]);
    }
    return g;
  };

  const bankY = 2.0; // promenade level
  const benchesPositions: [number, number, number][] = [];

  [-1, 1].forEach((side) => {
    // Main land mass (top at y = 2.0) from riverbank z=136 outward to z=1300
    const land = new THREE.Mesh(metersBox(3400, 6, 1200), grassMat);
    land.position.set(0, bankY - 3, side * (136 + 600)); land.receiveShadow = true;
    envGroup.add(land);

    // Stone embankment wall
    const wall = new THREE.Mesh(metersBox(3400, 5, 3.2), stoneMat);
    wall.position.set(0, 0.4, side * 136.5); wall.receiveShadow = true; wall.castShadow = true;
    envGroup.add(wall);

    // Flagstone promenade strip (width 30m along river)
    const promGeo = new THREE.PlaneGeometry(3400, 30);
    const uv = promGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3400, uv.getY(i) * 30);
    const prom = new THREE.Mesh(promGeo, paverMat);
    prom.rotation.x = -Math.PI / 2; prom.position.set(0, bankY + 0.03, side * 151);
    prom.receiveShadow = true; envGroup.add(prom);

    // Low river parapet (broken at stairways) + wide stone steps into the water
    const stairX: number[] = [];
    for (let x = -520; x <= 520; x += 95) if (Math.abs(x) > 26) stairX.push(x);
    stairX.forEach((sx) => {
      for (let s = 0; s < 6; s++) {
        const st = new THREE.Mesh(metersBox(38, 0.34, 1.5), stoneMat);
        st.position.set(sx, bankY - 0.17 - s * 0.32, side * (135.2 - s * 1.25));
        st.receiveShadow = true; st.castShadow = true; envGroup.add(st);
      }
      // people sitting positions on steps handled by life module
    });
    // Continuous low stone coping segments between stairs
    for (let x = -480; x <= 480; x += 12) {
      if (stairX.some(sx => Math.abs(x - sx) < 20)) continue;
      const cp = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.48, 0.6), stoneMat);
      cp.position.set(x, bankY + 0.25, side * 137.2); envGroup.add(cp);
    }

    // Riverfront road along X at |z| = 171 (width 14m)
    const road = new THREE.Mesh(new THREE.PlaneGeometry(2600, 14), roadMat);
    road.rotation.x = -Math.PI / 2; road.position.set(0, bankY + 0.06, side * 171);
    road.receiveShadow = true; envGroup.add(road);
    // Sidewalk curbs
    [163, 179].forEach(zz => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(2600, 0.2, 1.6), stoneMat);
      curb.position.set(0, bankY + 0.08, side * zz); curb.receiveShadow = true; envGroup.add(curb);
    });

    // Benches along promenade facing river
    for (let x = -420; x <= 420; x += 26) {
      if (Math.abs(x) < 24) continue;
      benchesPositions.push([x, bankY, side * 145]);
    }
  });

  // ================= CHAHARBAGH BOULEVARD (along Z on both banks, axis of bridge) =================
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x202830, roughness: 0.45, metalness: 0.75 });
  const lampGlobeMat = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffcf7d, emissiveIntensity: 3.4, roughness: 0.3 });
  const lampHaloMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffc978, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });

  // Ornate Isfahan double-globe street lamps via InstancedMesh
  interface LampSpot { x: number; y: number; z: number; scale: number; }
  const lampSpots: LampSpot[] = [];
  [-1, 1].forEach(side => {
    for (let x = -640; x <= 640; x += 26) {
      lampSpots.push({ x, y: bankY, z: side * 164.5, scale: 1.0 });
      if (Math.abs(x) > 28) lampSpots.push({ x: x + 13, y: bankY, z: side * 141.5, scale: 0.72 });
    }
    // Chaharbagh boulevard ornate lamps along promenade
    for (let z = 196; z <= 880; z += 26) {
      lampSpots.push({ x: -9.5, y: bankY, z: side * z, scale: 1.0 });
      lampSpots.push({ x: 9.5, y: bankY, z: side * z, scale: 1.0 });
      lampSpots.push({ x: -29, y: bankY, z: side * (z + 13), scale: 1.05 });
      lampSpots.push({ x: 29, y: bankY, z: side * (z + 13), scale: 1.05 });
    }
  });
  const lampPoleGeo = new THREE.CylinderGeometry(0.07, 0.14, 6.2, 8); lampPoleGeo.translate(0, 3.1, 0);
  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, lampPoleMat, lampSpots.length * 2);
  const lampGlobeGeo = new THREE.SphereGeometry(0.34, 12, 10);
  const lampGlobes = new THREE.InstancedMesh(lampGlobeGeo, lampGlobeMat, lampSpots.length * 2);
  const lm = new THREE.Matrix4(), ls = new THREE.Vector3(), lq = new THREE.Quaternion(), lp = new THREE.Vector3();
  lampSpots.forEach((sp, i) => {
    [-1, 1].forEach((dx, k) => {
      ls.setScalar(sp.scale);
      lm.compose(lp.set(sp.x + dx * 0.65 * sp.scale, sp.y, sp.z), lq, ls);
      // pole single at center, globes two -> compose custom:
      if (k === 0) lm.compose(lp.set(sp.x, sp.y, sp.z), lq, ls);
      else { lm.makeScale(0, 0, 0); }
      lampPoles.setMatrixAt(i * 2 + k, lm);
      ls.setScalar(sp.scale);
      lm.compose(lp.set(sp.x + dx * 0.62 * sp.scale, sp.y + 6.25 * sp.scale, sp.z), lq, ls);
      lampGlobes.setMatrixAt(i * 2 + k, lm);
      // glow sprite (single merged via sprite group — sprites not instanced here, use Points for halos!)
    });
  });
  envGroup.add(lampPoles, lampGlobes);

  // All streetlamp halos rendered with ONE Points draw call using custom soft point shader!
  const haloPos = new Float32Array(lampSpots.length * 2 * 3);
  let hi = 0;
  lampSpots.forEach(sp => {
    [-1, 1].forEach(dx => {
      haloPos[hi++] = sp.x + dx * 0.62 * sp.scale;
      haloPos[hi++] = sp.y + 6.25 * sp.scale;
      haloPos[hi++] = sp.z;
    });
  });
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
  const haloPtsMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { tMap: { value: glowTex }, uNight: cityNight },
    vertexShader: `void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = clamp(2100.0 / max(-mv.z, 1.0), 3.0, 96.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D tMap; uniform float uNight; void main(){ vec4 c = texture2D(tMap, gl_PointCoord); gl_FragColor = vec4(vec3(1.0,0.76,0.38)*c.a*0.65*uNight, c.a*0.5*uNight); }`,
  });
  envGroup.add(new THREE.Points(haloGeo, haloPtsMat));
  void lampHaloMat;

  const fountainJetMats: THREE.MeshBasicMaterial[] = [];
  const rillMats: THREE.MeshStandardMaterial[] = [];
  // Chaharbagh avenues + central pedestrian esplanade with water rill!
  [-1, 1].forEach(side => {
    // Esplanade floor
    const esp = new THREE.Mesh(new THREE.PlaneGeometry(20, 740), paverMat);
    esp.rotation.x = -Math.PI / 2; esp.position.set(0, bankY + 0.04, side * (166 + 370)); esp.receiveShadow = true;
    envGroup.add(esp);
    // Water channel down the center of Chaharbagh (historical feature!)
    const chGeo = new THREE.PlaneGeometry(2.6, 720);
    const chMat = new THREE.MeshStandardMaterial({ color: 0x123a52, roughness: 0.15, metalness: 0.8, emissive: 0x1a4a66, emissiveIntensity: 0.35 });
    rillMats.push(chMat);
    const ch = new THREE.Mesh(chGeo, chMat);
    ch.rotation.x = -Math.PI / 2; ch.position.set(0, bankY + 0.09, side * (178 + 360)); envGroup.add(ch);
    // Fountain jets along the rill
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.42 });
    fountainJetMats.push(jetMat);
    for (let z = 190; z < 880; z += 18) {
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.5, 8), jetMat);
      jet.position.set(0, bankY + 0.7, side * z); envGroup.add(jet);
    }
    // Two carriage roads on each side of Chaharbagh (x from ±11 to ±28)
    [-1, 1].forEach(sx => {
      const rGeo = new THREE.PlaneGeometry(17, 740);
      const uv = rGeo.attributes.uv; // orient dashes along length (y -> z)
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 36, uv.getY(i));
      const r = new THREE.Mesh(rGeo, roadMat);
      r.rotation.x = -Math.PI / 2; r.position.set(sx * 19.5, bankY + 0.05, side * (166 + 370)); r.receiveShadow = true;
      envGroup.add(r);
      // Sidewalks between road & buildings
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(32, 740), paverMat);
      sw.rotation.x = -Math.PI / 2; sw.position.set(sx * 44, bankY + 0.035, side * (166 + 370)); sw.receiveShadow = true;
      envGroup.add(sw);
    });
  });

  // Localized warm lights for city/banks/trees ONLY (kept far from bridge so bridge gets MOONLIGHT ONLY!)
  const warmBankLights: THREE.PointLight[] = [];
  [-1, 1].forEach(side => {
    [-235, -85, 85, 235].forEach(x => {
      const l = new THREE.PointLight(0xffc477, 900, 90, 1.8);
      l.position.set(x, bankY + 7, side * 147); l.userData.baseIntensity = l.intensity; envGroup.add(l); warmBankLights.push(l);
    });
    // Chaharbagh boulevard warm pools (distance 48 so never reach bridge!)
    [232].forEach(z => {
      const l = new THREE.PointLight(0xffd18a, 1100, 48, 1.8);
      l.position.set(0, bankY + 8, side * z); l.userData.baseIntensity = l.intensity; envGroup.add(l); warmBankLights.push(l);
    });
  });

  // ================= TREES (plane trees چنار, willows بید مجنون, cypress سرو) =================
  const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, color: 0xd4e8c8 });
  leafMat.color.setHex(0xffffff);
  leafMat.onBeforeCompile = (shader) => {
    shader.uniforms.uCityNight = cityNight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uCityNight; varying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.055, 0.085, 0.025) * vGlow * uCityNight;');
  };

  // Plane tree (Chenar) prototype: trunk + branches (bark) & broad multi-blob crown (foliage with uplight aGlow)
  function makePlaneTreeProto(seed: number) {
    const r = mulberry32(seed);
    const bParts: THREE.BufferGeometry[] = [], fParts: THREE.BufferGeometry[] = [];
    // Root flare + two-segment slightly leaning trunk (mottled plane-tree bark: cream/grey patches)
    const flare = new THREE.CylinderGeometry(0.48, 0.85, 0.95, 8); flare.translate(0, 0.45, 0);
    bParts.push(prep(flare, 0x8d7c64, () => 0.05));
    const trunk = new THREE.CylinderGeometry(0.3, 0.5, 2.9, 8); trunk.translate(0, 1.85, 0);
    bParts.push(prep(trunk, 0x77664f, (_x, y) => (y < 2 ? 0.08 : 0.04)));
    const trunk2 = new THREE.CylinderGeometry(0.2, 0.32, 2.7, 7);
    trunk2.rotateZ(0.11); trunk2.translate(0.18, 4.35, 0);
    bParts.push(prep(trunk2, 0x6e5d49, () => 0.04));
    for (let b = 0; b < 5; b++) {
      const ang = b * 1.35 + r() * 0.5;
      const br = new THREE.CylinderGeometry(0.07, 0.19, 3.8, 5);
      br.rotateZ((b % 2 === 0 ? 1 : -1) * (0.42 + r() * 0.3));
      br.rotateY(ang);
      br.translate(Math.cos(ang) * 1.15, 5.35, Math.sin(ang) * 1.15);
      bParts.push(prep(br, 0x625645));
      // Secondary twigs reaching up into the canopy blobs
      for (let t = 0; t < 2; t++) {
        const tw = new THREE.CylinderGeometry(0.03, 0.09, 2.0, 4);
        tw.rotateZ((b % 2 === 0 ? -1 : 1) * (0.3 + r() * 0.35));
        tw.rotateY(ang + 0.6 + t * 0.9);
        tw.translate(Math.cos(ang + 0.6 + t * 0.9) * 2.1, 6.4 + t * 0.5, Math.sin(ang + 0.6 + t * 0.9) * 2.1);
        bParts.push(prep(tw, 0x5a4c3a));
      }
    }
    const blobs: [number, number, number, number][] = [
      [0, 7.5, 0, 2.5], [2.8, 6.7, 1.4, 2.3], [-2.7, 6.8, -1.3, 2.4],
      [0.9, 6.2, -2.8, 2.2], [-1.6, 6.2, 2.7, 2.3], [2.1, 8.8, -1.5, 2.2],
      [-1.9, 8.6, 1.5, 2.15], [0.3, 9.5, 0.2, 2.2], [3.2, 5.8, -1.8, 1.7], [-3.3, 5.9, 1.6, 1.8],
      [1.4, 8.3, 0.7, 1.5], [-1.2, 7.7, -0.9, 1.6], [0.2, 6.3, 2.1, 1.45],
      [-0.7, 10.0, -1.1, 1.35], [2.7, 7.9, -0.7, 1.4], [-2.9, 7.3, 1.0, 1.45],
    ];
    const blobShades = [0x366b31, 0x285628, 0x447a38, 0x55883e, 0x6f9a44, 0x1e4526];
    blobs.forEach(([x, y, z, rad], idx) => {
      const ig = new THREE.IcosahedronGeometry(rad, 2);
      const p = ig.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const nz = Math.sin(vx * 2.7 + idx) * Math.cos(vz * 2.3 - vy * 1.9) * 0.34 + Math.sin(vx * 6.1 + vz * 5.3) * 0.16;
        p.setXYZ(i, vx * (1 + nz), vy * 0.78 * (1 + nz * 0.8), vz * (1 + nz));
      }
      ig.computeVertexNormals();
      ig.translate(x, y, z);
      const shade = blobShades[idx % blobShades.length];
      fParts.push(prep(ig, shade, (_vx, vy) => {
        const low = Math.max(0, 1 - (vy - 4.0) / 6.5);
        return 0.25 + low * 0.75;
      }));
    });
    return { bark: mergeGeometries(bParts)!, foliage: mergeGeometries(fParts)! };
  }

  // Weeping willow prototype (drooping foliage strands hanging down over water)
  function makeWillowProto() {
    const bParts: THREE.BufferGeometry[] = [], fParts: THREE.BufferGeometry[] = [];
    const r = mulberry32(77);
    const tr = new THREE.CylinderGeometry(0.22, 0.42, 3.8, 7); tr.rotateZ(0.22); tr.translate(0.35, 1.9, 0);
    bParts.push(prep(tr, 0x4a3d30));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + r() * 0.3;
      const rad = 1.4 + (i % 4) * 0.85 + r() * 0.5;
      const h = 4.6 + r() * 2.2;
      const g = new THREE.CylinderGeometry(0.85, 0.22, h, 6, 2);
      g.translate(0, -h / 2, 0); // top of strand at y=0, hangs down to -h
      g.rotateZ((r() - 0.5) * 0.22);
      g.translate(Math.cos(a) * rad, 6.9 + r() * 0.8, Math.sin(a) * rad);
      fParts.push(prep(g, i % 2 ? 0x3f7238 : 0x4b8240, (_x, y) => 0.15 + Math.max(0, 1 - y / 6) * 0.35));
    }
    const crown = new THREE.SphereGeometry(3.2, 12, 8); crown.scale(1, 0.52, 1); crown.translate(0, 6.9, 0);
    fParts.push(prep(crown, 0x4a803d, () => 0.28));
    return { bark: mergeGeometries(bParts)!, foliage: mergeGeometries(fParts)! };
  }

  // Cypress prototype (tall slim dark cypress for Persian gardens)
  function makeCypressProto() {
    const bParts: THREE.BufferGeometry[] = [], fParts: THREE.BufferGeometry[] = [];
    const tr = new THREE.CylinderGeometry(0.1, 0.18, 1.2, 6); tr.translate(0, 0.6, 0);
    bParts.push(prep(tr, 0x3d2f22));
    // Flame-shaped layered cones (dark Persian cypress سرو)
    const tiers: [number, number, number, number][] = [
      [1.3, 7.5, 4.4, 0x1d3b25], [0.98, 6.2, 7.8, 0x23452c], [0.58, 4.8, 10.6, 0x1a3524],
    ];
    tiers.forEach(([rad, h, cy, col]) => {
      const c = new THREE.ConeGeometry(rad, h, 10);
      c.translate(0, cy, 0);
      fParts.push(prep(c, col, (_x, y) => Math.max(0, 1 - y / 9) * 0.22));
    });
    return { bark: mergeGeometries(bParts)!, foliage: mergeGeometries(fParts)! };
  }

  const planePositions: { x: number; z: number; s: number; rot: number }[] = [];
  const willowPositions: { x: number; z: number; s: number; rot: number }[] = [];
  const cypressPositions: { x: number; z: number; s: number }[] = [];

  [-1, 1].forEach(side => {
    // Promenade rows & street rows of plane trees
    for (let x = -640; x <= 640; x += 15.5) {
      if (Math.abs(x) < 24) continue; // keep bridge causeway & Chaharbagh axis clear!
      const xx = x + (rnd() - 0.5) * 3;
      planePositions.push({ x: xx, z: side * 150 + (rnd() - 0.5) * 2, s: 0.85 + rnd() * 0.4, rot: rnd() * 6.28 });
      if (rnd() > 0.25) planePositions.push({ x: xx + 6, z: side * 160.5 + (rnd() - 0.5) * 1.5, s: 0.9 + rnd() * 0.35, rot: rnd() * 6.28 });
    }
    // Weeping willows along river edge (drooping over water, near stairs gaps!)
    for (let x = -660; x <= 660; x += 21) {
      if (Math.abs(x) < 26) continue;
      willowPositions.push({ x: x + (rnd() - 0.5) * 5, z: side * 137.8, s: 0.9 + rnd() * 0.45, rot: rnd() * 6.28 });
    }
    // Chaharbagh plane tree avenues — as in real photos: a dense row planted at the edges of the
    // central pedestrian mall (x=±8.6, canopy tunnel over the walk) plus a street row behind
    // the carriage roads (x=±34). NOT in the carriageway itself (cars drive at x≈±15.5/23.5).
    for (let z = 190; z <= 920; z += 15) {
      [-8.6, 8.6, -34, 34].forEach(lx => {
        planePositions.push({ x: lx + (rnd() - 0.5) * 1.2, z: side * z + (rnd() - 0.5) * 2, s: 1.05 + rnd() * 0.3, rot: rnd() * 6.28 });
      });
    }
    // Garden trees behind streets & cypresses around historic pavilions
    for (let i = 0; i < 160; i++) {
      const gx = (rnd() - 0.5) * 1200;
      if (Math.abs(gx) < 52) continue;
      const gz = side * (192 + rnd() * 420);
      planePositions.push({ x: gx, z: gz, s: 0.9 + rnd() * 0.55, rot: rnd() * 6.28 });
      if (i % 3 === 0) cypressPositions.push({ x: gx + 9, z: gz + 4, s: 0.9 + rnd() * 0.4 });
    }
    for (let z = 210; z <= 800; z += 34) {
      cypressPositions.push({ x: -44, z: side * z, s: 1.1 }); cypressPositions.push({ x: 44, z: side * (z + 15), s: 1.1 });
    }
  });

  function instantiateTrees(proto: { bark: THREE.BufferGeometry; foliage: THREE.BufferGeometry }, list: { x: number; z: number; s: number; rot?: number }[], tint = false) {
    const n = list.length;
    const bm = new THREE.InstancedMesh(proto.bark, barkMat, n);
    const fm = new THREE.InstancedMesh(proto.foliage, leafMat, n);
    bm.castShadow = true; fm.castShadow = true; fm.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
    const tr = mulberry32(4242);
    list.forEach((p, i) => {
      e.set(0, p.rot || 0, 0); q.setFromEuler(e);
      v.set(p.x, bankY, p.z); sv.setScalar(p.s);
      m.compose(v, q, sv);
      bm.setMatrixAt(i, m); fm.setMatrixAt(i, m);
      if (tint) {
        // Per-tree foliage tint: mostly varied summer greens, some sunlit yellow-green,
        // and a minority of autumn-gold plane trees (Isfahan turns gold in late autumn).
        const pick = tr();
        const col = pick < 0.14 ? new THREE.Color(1.3, 0.72, 0.3)
          : pick < 0.3 ? new THREE.Color(1.15, 1.05, 0.55)
          : new THREE.Color(0.9, 1, 0.9).multiplyScalar(0.82 + tr() * 0.35);
        fm.setColorAt(i, col);
      }
    });
    if (tint && fm.instanceColor) fm.instanceColor.needsUpdate = true;
    envGroup.add(bm, fm);
  }
  instantiateTrees(makePlaneTreeProto(11), planePositions, true);
  instantiateTrees(makePlaneTreeProto(22), planePositions.filter((_, i) => i % 3 === 0).map(p => ({ ...p, x: p.x + 5.5, z: p.z + 5 })), true);
  instantiateTrees(makeWillowProto(), willowPositions, true);
  instantiateTrees(makeCypressProto(), cypressPositions.map(c => ({ ...c, rot: rnd() * 3 })));

  // Benches along river promenades (wood slats + dark legs via instancing)
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x6a4527, roughness: 0.8 });
  const benchLegMat = lampPoleMat;
  const seatGeo = new THREE.BoxGeometry(2.3, 0.1, 0.65), backGeo = new THREE.BoxGeometry(2.3, 0.55, 0.08), legGeo = new THREE.BoxGeometry(0.12, 0.48, 0.55);
  const bSeats = new THREE.InstancedMesh(seatGeo, benchWoodMat, benchesPositions.length);
  const bBacks = new THREE.InstancedMesh(backGeo, benchWoodMat, benchesPositions.length);
  const bLegs = new THREE.InstancedMesh(legGeo, benchLegMat, benchesPositions.length * 2);
  benchesPositions.forEach(([x, y, z], i) => {
    const side = z > 0 ? 1 : -1;
    m4Set(bSeats, i, x, y + 0.48, z, 0);
    m4Set(bBacks, i, x, y + 0.82, z + side * 0.3, 0);
    m4Set(bLegs, i * 2, x - 0.95, y + 0.24, z, 0);
    m4Set(bLegs, i * 2 + 1, x + 0.95, y + 0.24, z, 0);
  });
  envGroup.add(bSeats, bBacks, bLegs);

  // ================= CITY BUILDINGS (lit windows, lit shopfronts, rooftop detail) =================
  const facMats = makeFacadeMaterials(cityNight);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.95 });
  // Real photos around Si-o-se-Pol show a LOW-RISE historic city: mostly 2–4 storey
  // buildings (≈7–14 m) near the river/Chaharbagh, at most 5–6 storeys (≈19 m) far away.
  // There are NO residential towers around the bridge — so no bucket exceeds 19 m,
  // and a radial height cap (applied below) keeps the centre strictly low-rise.
  const buckets = [
    { h: 7.5, count: 110, mats: [facMats[0], facMats[4]] },
    { h: 10.5, count: 105, mats: [facMats[1], facMats[5]] },
    { h: 13.5, count: 65, mats: [facMats[2]] },
    { h: 16.5, count: 28, mats: [facMats[3]] },
    { h: 19, count: 10, mats: [facMats[2]] },
  ];
  interface BldInfo { x: number; z: number; w: number; d: number; h: number; rot: number }
  const placed: BldInfo[] = [];

  // Place buildings on a loose city grid on both banks avoiding Chaharbagh axis & riverfront promenade
  buckets.forEach(bk => {
    const bw = 20; // nominal width -> UV scaled for 6 windows across ~20m, 12 floors over h
    const boxG = new THREE.BoxGeometry(1, 1, 1);
    const uv = boxG.attributes.uv;
    const vRep = bk.h / (12 * 3.1); // 12 floors in texture; floor height ~3.1m
    for (let i = 0; i < uv.count; i++) {
      // sides vs top/bottom groups handled by material index; scale all u/v so side faces repeat properly
      uv.setXY(i, uv.getX(i) * (bw / 20), uv.getY(i) * vRep);
    }
    // Top faces UV (0..1) doesn't matter since roofMat has no map!
    const spots: BldInfo[] = [];
    for (let attempt = 0; attempt < bk.count * 8 && spots.length < bk.count; attempt++) {
      const side = rnd() > 0.5 ? 1 : -1;
      const bx = (rnd() - 0.5) * 1750;
      const bz = side * (210 + rnd() * rnd() * 890);
      // Keep Chaharbagh corridor & building setbacks open, avoid overlapping placed buildings
      if (Math.abs(bx) < 66 && Math.abs(bz) < 920) continue;
      // Keep clear plaza around the Safavid Shah Mosque at (-330, -890)
      if (Math.abs(bx + 330) < 145 && Math.abs(bz + 890) < 130) continue;
      // Radial height cap from the bridge: low-rise centre, never towers (see buckets note)
      const radial = Math.hypot(bx, bz);
      const capH = radial < 400 ? 13.5 : radial < 750 ? 16.5 : 19.5;
      if (bk.h > capH) continue;
      // Sparse grid rows so avenues stay open
      const rowBlock = Math.abs(((Math.abs(bz) - 188) % 78) - 39) < 27;
      if (rowBlock && Math.abs(bx) % 95 > 32) continue;
      const w = 14 + rnd() * 16, d = 14 + rnd() * 14;
      if (placed.some(p => Math.abs(p.x - bx) < (p.w + w) * 0.55 + 4 && Math.abs(p.z - bz) < (p.d + d) * 0.55 + 4)) continue;
      const info: BldInfo = { x: bx, z: bz, w, d, h: bk.h * (0.92 + rnd() * 0.16), rot: 0 };
      placed.push(info); spots.push(info);
    }
    bk.mats.forEach((mat, mi) => {
      const sub = spots.filter((_, idx) => idx % bk.mats.length === mi);
      if (!sub.length) return;
      const im = new THREE.InstancedMesh(boxG, [mat, mat, roofMat, roofMat, mat, mat], sub.length);
      im.castShadow = true; im.receiveShadow = true;
      sub.forEach((s, i) => {
        m4Set(im, i, s.x, bankY + s.h / 2, s.z, 1, s.w, s.h, s.d);
      });
      envGroup.add(im);
    });
  });

  // Rooftop boxes / water tanks / stair bulkheads (InstancedMesh)
  const roofBoxMat = new THREE.MeshStandardMaterial({ color: 0x3c3f48, roughness: 0.95 });
  const rbCount = Math.min(420, placed.length * 2);
  const rBoxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), roofBoxMat, rbCount);
  for (let i = 0; i < rbCount; i++) {
    const b = placed[i % placed.length];
    m4Set(rBoxes, i, b.x + (rnd() - 0.5) * b.w * 0.4, bankY + b.h + 1.2, b.z + (rnd() - 0.5) * b.d * 0.4, 1, 3 + rnd() * 3, 2.4, 3 + rnd() * 3);
  }
  envGroup.add(rBoxes);

  // Real street-front buildings (riverfront roads & Chaharbagh): continuous rows of
  // 3–5 storey buildings whose street facade is a full drawn elevation — ground-floor
  // shopfronts with signs, upper floors of windows — plus real 3D cornice bands, roof
  // parapets, slanted shop awnings, front balconies and rooftop boxes (all instanced).
  const streetMats = makeStreetFacadeMaterials(cityNight);
  const streetSideMat = new THREE.MeshStandardMaterial({ color: 0x6b5f4f, roughness: 0.92 });
  const trimStoneMatE = new THREE.MeshStandardMaterial({ color: 0xbfae92, roughness: 0.9 });
  const SHOP_H = 4.2; // ground-floor shopfront height, matches the drawn elevation bands
  interface StreetBld { x: number; z: number; w: number; d: number; rotY: number; h: number; variant: number }
  const shopBuildings: StreetBld[] = [];
  [-1, 1].forEach(side => {
    for (let x = -760; x <= 760; x += 38) {
      if (Math.abs(x) < 58) continue;
      shopBuildings.push({ x, z: side * 187, w: 34, d: 12, rotY: side > 0 ? Math.PI : 0, h: 9.8 + rnd() * 3.4, variant: Math.floor(rnd() * 3) });
    }
    // Chaharbagh street frontage along boulevard (long side along Z at x = ±54 facing roads)
    for (let z = 222; z <= 860; z += 46) {
      [-55, 55].forEach(xx => shopBuildings.push({ x: xx, z: side * z, w: 36, d: 15, rotY: (xx > 0 ? -1 : 1) * Math.PI / 2, h: 9.8 + rnd() * 3.4, variant: Math.floor(rnd() * 3) }));
    }
  });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const corniceInst = new THREE.InstancedMesh(unitBox, trimStoneMatE, shopBuildings.length);
  const parapetInst = new THREE.InstancedMesh(unitBox, trimStoneMatE, shopBuildings.length);
  const awningSpots: { pos: THREE.Vector3; quat: THREE.Quaternion; w: number }[] = [];
  const balconySpots: { pos: THREE.Vector3; rotY: number }[] = [];
  const roofBoxSpots: { x: number; y: number; z: number; rotY: number; sx: number; sz: number }[] = [];
  const _qYaw = new THREE.Quaternion(), _qTilt = new THREE.Quaternion(), _m4 = new THREE.Matrix4();
  const _up = new THREE.Vector3(0, 1, 0), _xAxis = new THREE.Vector3(1, 0, 0);

  shopBuildings.forEach((s) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d),
      [streetSideMat, streetSideMat, roofMat, streetSideMat, streetMats[s.variant], streetSideMat]);
    body.position.set(s.x, bankY + s.h / 2, s.z);
    body.rotation.y = s.rotY;
    body.castShadow = true; body.receiveShadow = true;
    envGroup.add(body);

    const fwd = new THREE.Vector3(Math.sin(s.rotY), 0, Math.cos(s.rotY)); // street-facing direction (local +Z)
    const right = new THREE.Vector3(Math.cos(s.rotY), 0, -Math.sin(s.rotY)); // local +X along the facade
    const at = (along: number, out: number, y: number) =>
      new THREE.Vector3(s.x, y, s.z).addScaledVector(right, along).addScaledVector(fwd, out);

    // Segmented slanted awnings over the shopfronts (3 per building)
    _qYaw.setFromAxisAngle(_up, s.rotY);
    _qTilt.setFromAxisAngle(_xAxis, -0.38);
    const awnQuat = _qYaw.clone().multiply(_qTilt);
    for (let k = -1; k <= 1; k++) {
      awningSpots.push({ pos: at(k * s.w * 0.32, s.d / 2 + 0.85, bankY + SHOP_H - 0.35), quat: awnQuat.clone(), w: s.w * 0.3 });
    }
    // Balconies on the 2nd/3rd upper floors at drawn window bays (8 bays across the facade)
    const balFloors = s.h > 13.2 ? [7.35, 10.55] : [7.35];
    balFloors.forEach(fy => {
      const nBal = rnd() > 0.4 ? 2 : 1;
      for (let k = 0; k < nBal; k++) {
        const bay = Math.floor(rnd() * 8);
        const along = -s.w / 2 + (bay + 0.5) * (s.w / 8);
        balconySpots.push({ pos: at(along, s.d / 2 + 0.55, bankY + fy), rotY: s.rotY });
      }
    });
    if (rnd() < 0.45) {
      roofBoxSpots.push({
        x: s.x + (rnd() - 0.5) * s.w * 0.5, y: bankY + s.h + 0.85, z: s.z + (rnd() - 0.5) * s.d * 0.4,
        rotY: s.rotY, sx: 2.6 + rnd() * 2.2, sz: 2.2 + rnd() * 1.6,
      });
    }
  });
  shopBuildings.forEach((s, i) => {
    const q = new THREE.Quaternion().setFromAxisAngle(_up, s.rotY);
    _m4.compose(new THREE.Vector3(s.x, bankY + SHOP_H - 0.05, s.z), q, new THREE.Vector3(s.w + 0.55, 0.38, s.d + 0.55));
    corniceInst.setMatrixAt(i, _m4);
    _m4.compose(new THREE.Vector3(s.x, bankY + s.h + 0.18, s.z), q, new THREE.Vector3(s.w + 0.45, 0.36, s.d + 0.45));
    parapetInst.setMatrixAt(i, _m4);
  });
  corniceInst.castShadow = parapetInst.castShadow = true;
  envGroup.add(corniceInst, parapetInst);

  const awningInst = new THREE.InstancedMesh(unitBox, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), awningSpots.length);
  const awningColors = [0x8e3436, 0x2e6b6b, 0xd8c8a8, 0x34445e].map(h => new THREE.Color(h));
  awningSpots.forEach((a, i) => {
    _m4.compose(a.pos, a.quat, new THREE.Vector3(a.w, 0.1, 1.8));
    awningInst.setMatrixAt(i, _m4);
    awningInst.setColorAt(i, awningColors[Math.floor(rnd() * awningColors.length)]);
  });
  if (awningInst.instanceColor) awningInst.instanceColor.needsUpdate = true;
  awningInst.castShadow = true;
  envGroup.add(awningInst);

  const balSlabInst = new THREE.InstancedMesh(unitBox, trimStoneMatE, balconySpots.length);
  const balRailInst = new THREE.InstancedMesh(unitBox, new THREE.MeshStandardMaterial({ color: 0x2e343c, roughness: 0.5, metalness: 0.6 }), balconySpots.length);
  balconySpots.forEach((b, i) => {
    const q = new THREE.Quaternion().setFromAxisAngle(_up, b.rotY);
    const fwd = new THREE.Vector3(Math.sin(b.rotY), 0, Math.cos(b.rotY));
    _m4.compose(b.pos, q, new THREE.Vector3(3.4, 0.16, 1.15));
    balSlabInst.setMatrixAt(i, _m4);
    const railPos = b.pos.clone().addScaledVector(fwd, 0.52); railPos.y += 0.5;
    _m4.compose(railPos, q, new THREE.Vector3(3.4, 0.85, 0.07));
    balRailInst.setMatrixAt(i, _m4);
  });
  balSlabInst.castShadow = true;
  envGroup.add(balSlabInst, balRailInst);

  const streetRoofBoxes = new THREE.InstancedMesh(unitBox, new THREE.MeshStandardMaterial({ color: 0x55565c, roughness: 0.95 }), roofBoxSpots.length);
  roofBoxSpots.forEach((b, i) => {
    _m4.compose(new THREE.Vector3(b.x, b.y, b.z), new THREE.Quaternion().setFromAxisAngle(_up, b.rotY), new THREE.Vector3(b.sx, 1.7, b.sz));
    streetRoofBoxes.setMatrixAt(i, _m4);
  });
  envGroup.add(streetRoofBoxes);

  // ================= HISTORIC SAFAVID BUILDINGS WITH ARCH VERANDAS + MOSQUE DOME & MINARETS =================
  const histBrick = new THREE.MeshStandardMaterial({ color: 0xb88e5c, roughness: 0.9 });
  const warmArchMat = new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xffa040, emissiveIntensity: 1.8, roughness: 0.7 });

  // Balconies, cornices, badgir windcatcher houses, brick domes & Chaharbagh garden details
  addCityDetails(envGroup, placed, rnd, bankY, cityNight, warmArchMat);

  const pavDomePair = makeSafavidDomeTexture();
  const pavGoldMat = new THREE.MeshStandardMaterial({ color: 0xf0c969, metalness: 0.85, roughness: 0.25, emissive: 0x8a5f14, emissiveIntensity: 0.2 });

  function makeSafavidPavilion(x: number, z: number, rotY: number) {
    const g = new THREE.Group(); g.position.set(x, bankY, z); g.rotation.y = rotY;
    const W = 56, H = 15, D = 26;
    const body = new THREE.Mesh(metersBox(W, H, D), histBrick);
    body.position.y = H / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
    // Pointed arch veranda facade in front with warm glowing arcade
    const fs = new THREE.Shape();
    fs.moveTo(-W / 2 - 1, 0); fs.lineTo(W / 2 + 1, 0); fs.lineTo(W / 2 + 1, H + 2); fs.lineTo(-W / 2 - 1, H + 2); fs.closePath();
    for (let a = 0; a < 7; a++) {
      const cx = -W / 2 + 4.5 + a * 8.3;
      const hp = new THREE.Path();
      hp.moveTo(cx - 2.6, 0.3); hp.lineTo(cx - 2.6, 5.5); hp.quadraticCurveTo(cx - 2.2, 8.8, cx, 10.2); hp.quadraticCurveTo(cx + 2.2, 8.8, cx + 2.6, 5.5); hp.lineTo(cx + 2.6, 0.3); hp.closePath();
      fs.holes.push(hp);
    }
    const fGeo = new THREE.ExtrudeGeometry(fs, { depth: 2.5, bevelEnabled: false });
    const facade = new THREE.Mesh(fGeo, histBrick); facade.position.set(0, 0, D / 2); facade.castShadow = true; g.add(facade);
    // Warm lit interior behind arches (glowing veranda hall)
    const glowWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H - 2), warmArchMat);
    glowWall.position.set(0, (H - 2) / 2, D / 2 - 0.4); g.add(glowWall);
    // Cornice & refined bulbous turquoise dome with golden finial
    const roofC = new THREE.Mesh(metersBox(W + 2, 1.0, D + 4), histBrick); roofC.position.set(0, H + 2.4, 1); g.add(roofC);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.4, 6.2, 24), histBrick); drum.position.y = H + 5.2; g.add(drum);
    const pavDome = buildBulbousDome(9.2, 14.5, pavDomePair, pavGoldMat, 0.3);
    pavDome.position.y = H + 8.1; g.add(pavDome);
    envGroup.add(g);
  }
  makeSafavidPavilion(-135, -310, Math.PI * 0.42);
  makeSafavidPavilion(145, -355, -Math.PI * 0.42);
  makeSafavidPavilion(-140, 335, Math.PI * 0.58);
  makeSafavidPavilion(150, 390, -Math.PI * 0.58);

  // Authentic Safavid Mosque inspired by Shah Mosque (Masjid-e Shah) in Isfahan
  const mosque = buildSafavidMosque(histBrick);
  mosque.group.position.set(-330, bankY, -890);
  envGroup.add(mosque.group);

  // ================= DISTANT KHAJU BRIDGE (پل خواجو) — lit warm far downriver along river =================
  const khajuGlowSprites: THREE.SpriteMaterial[] = [];
  const khajuMats: THREE.MeshStandardMaterial[] = [];
  const khaju = new THREE.Group(); khaju.position.set(-1120, 0, 0);
  {
    const shape = new THREE.Shape();
    const KL = 272, KH = 14;
    shape.moveTo(-KL / 2, -1); shape.lineTo(KL / 2, -1); shape.lineTo(KL / 2, KH); shape.lineTo(-KL / 2, KH); shape.closePath();
    const nK = 23, sp = KL / nK;
    for (let i = 0; i < nK; i++) {
      const cx = -KL / 2 + (i + 0.5) * sp, r = 3.4;
      const hp = new THREE.Path();
      hp.moveTo(cx - r, -0.5); hp.lineTo(cx - r, 3.4); hp.absarc(cx, 3.4, r, Math.PI, 0, true); hp.lineTo(cx + r, -0.5); hp.closePath();
      shape.holes.push(hp);
    }
    const kg = new THREE.ExtrudeGeometry(shape, { depth: 12, bevelEnabled: false, curveSegments: 8 });
    kg.translate(0, 0, -6); kg.rotateY(Math.PI / 2);
    const kArchMat = new THREE.MeshStandardMaterial({ color: 0xff9a40, emissive: 0xff7a20, emissiveIntensity: 0.75 });
    kArchMat.userData.baseEmissive = 0.75; khajuMats.push(kArchMat);
    const km = new THREE.Mesh(kg, [new THREE.MeshStandardMaterial({ color: 0x5c4c38, roughness: 0.9 }), kArchMat]);
    khaju.add(km);
    // Upper row of smaller openings glow & central pavilion (شاه‌نشین)
    const kUpperMat = new THREE.MeshStandardMaterial({ color: 0x9a7d58, emissive: 0xff9040, emissiveIntensity: 0.12, roughness: 0.9 });
    kUpperMat.userData.baseEmissive = 0.12; khajuMats.push(kUpperMat);
    const upperRow = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, KL), kUpperMat);
    upperRow.position.set(0, 15.8, 0); khaju.add(upperRow);
    const kPavMat = new THREE.MeshStandardMaterial({ color: 0x6e5840, emissive: 0xff9040, emissiveIntensity: 0.18 });
    kPavMat.userData.baseEmissive = 0.18; khajuMats.push(kPavMat);
    const pav = new THREE.Mesh(new THREE.BoxGeometry(18, 9, 26), kPavMat);
    pav.position.set(0, 22, 0); khaju.add(pav);
    const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(17, 5, 8), new THREE.MeshStandardMaterial({ color: 0x6a523a, roughness: 0.9 }));
    pavRoof.position.set(0, 29, 0); pavRoof.rotation.y = Math.PI / 8; pavRoof.scale.set(0.75, 1, 1.5); khaju.add(pavRoof);
    // Warm glow sprites along Khaju arches
    for (let z = -125; z <= 125; z += 23) {
      const sm = new THREE.SpriteMaterial({ map: glowTex, color: 0xffaa44, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
      khajuGlowSprites.push(sm);
      const s = new THREE.Sprite(sm);
      s.position.set(7, 5, z); s.scale.setScalar(11); khaju.add(s);
    }
  }
  envGroup.add(khaju);

  // ================= RIVERSIDE TEA HOUSE (چایخانهٔ سنتی ساحلی) — sits on north bank beside bridge =================
  const teaGroup = new THREE.Group(); teaGroup.position.set(62, bankY, -150); envGroup.add(teaGroup);
  const teaLanternSprites: THREE.SpriteMaterial[] = [];
  let tlLightRef!: THREE.PointLight;
  const tlLight = { get intensity() { return tlLightRef.intensity; }, set intensity(v: number) { tlLightRef.intensity = v; } };
  {
    // Stone terrace deck slightly over riverbank
    const terr = new THREE.Mesh(metersBox(38, 1.2, 16), stoneMat); terr.position.set(0, -0.3, 0); terr.receiveShadow = true; teaGroup.add(terr);
    // Brick tea house building with warm arched facade
    const ts = new THREE.Shape();
    ts.moveTo(-14, 0); ts.lineTo(14, 0); ts.lineTo(14, 8.5); ts.lineTo(-14, 8.5); ts.closePath();
    for (let i = 0; i < 4; i++) {
      const cx = -9.5 + i * 6.3, r = 2.1;
      const hp = new THREE.Path();
      hp.moveTo(cx - r, 0.3); hp.lineTo(cx - r, 3.4); hp.quadraticCurveTo(cx - r * 0.7, 5.6, cx, 6.1); hp.quadraticCurveTo(cx + r * 0.7, 5.6, cx + r, 3.4); hp.lineTo(cx + r, 0.3); hp.closePath();
      ts.holes.push(hp);
    }
    const tg = new THREE.ExtrudeGeometry(ts, { depth: 16, bevelEnabled: false }); tg.translate(0, 0, -8);
    const tm = new THREE.Mesh(tg, histBrick); tm.position.set(0, 0.3, -2); tm.castShadow = true; tm.receiveShadow = true; teaGroup.add(tm);
    const teaGlowMat = new THREE.MeshStandardMaterial({ color: 0xffcb80, emissive: 0xffa040, emissiveIntensity: 2.2 });
    teaGlowMat.userData.baseEmissive = 2.2;
    khajuMats.push(teaGlowMat);
    const interiorGlow = new THREE.Mesh(new THREE.PlaneGeometry(26, 7.5), teaGlowMat);
    interiorGlow.position.set(0, 4, -7.5); teaGroup.add(interiorGlow);
    // Striped awning (crimson & cream Persian stripes)
    const awC = document.createElement('canvas'); awC.width = 256; awC.height = 64;
    const acx = awC.getContext('2d')!;
    for (let x = 0; x < 256; x += 32) { acx.fillStyle = (x / 32) % 2 ? '#8f1f24' : '#e8d8b8'; acx.fillRect(x, 0, 32, 64); }
    const awTex = new THREE.CanvasTexture(awC); awTex.colorSpace = THREE.SRGBColorSpace;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(30, 0.18, 7), new THREE.MeshStandardMaterial({ map: awTex, roughness: 0.85 }));
    awning.position.set(0, 6.4, 7); awning.rotation.x = 0.22; awning.castShadow = true; teaGroup.add(awning);
    // Warm outdoor lantern glow + soft string lights on terrace
    const tl = new THREE.PointLight(0xffaa4d, 700, 42, 1.8); tl.position.set(0, 5, 5); teaGroup.add(tl);
    tlLightRef = tl;
    for (let i = 0; i < 16; i++) {
      const sm = new THREE.SpriteMaterial({ map: glowTex, color: 0xffc068, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      teaLanternSprites.push(sm);
      const s = new THREE.Sprite(sm);
      s.position.set(-14 + i * 1.87, 6.1 - Math.sin((i / 15) * Math.PI) * 0.7, 10.2); s.scale.setScalar(1.8); teaGroup.add(s);
    }
    // Low wooden tables & benches on terrace (tea house tables!)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.8 });
    for (let i = 0; i < 8; i++) {
      const tx = -12 + (i % 4) * 8, tz = 2.5 + Math.floor(i / 4) * 4.2;
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 1.3), woodMat); tbl.position.set(tx, 0.58, tz); tbl.castShadow = true; teaGroup.add(tbl);
      [-1.15, 1.15].forEach(dz => { const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.55), woodMat); bench.position.set(tx, 0.46, tz + dz); teaGroup.add(bench); });
    }
  }

  // Gentle evening river mist drifting just above water (very subtle)
  const mists: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const msp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0x8fb8e8, transparent: true, opacity: 0.035 + rnd() * 0.02, depthWrite: false }));
    msp.position.set((rnd() - 0.5) * 900, 2.2 + rnd() * 2, (rnd() - 0.5) * 200);
    msp.scale.set(120 + rnd() * 120, 14 + rnd() * 10, 1);
    mists.push(msp); envGroup.add(msp);
  }

  // ================= DAY / NIGHT =================
  const starUniforms = starMat.uniforms as unknown as { uVis: { value: number } };
  const nTop = new THREE.Color(0x020713), nMid = new THREE.Color(0x0a1c3c), nHor = new THREE.Color(0x1b355c), nCity = new THREE.Color(0x5a3822);
  const dTop = new THREE.Color(0x2c6cc4), dMid = new THREE.Color(0x7fb6ea), dHor = new THREE.Color(0xd9eefa), dCity = new THREE.Color(0x000000);
  const nFog = new THREE.Color(0x081527), dFog = new THREE.Color(0xbcdcec);
  const lampOffColor = new THREE.Color(0xdbe4ec), lampOnColor = new THREE.Color(0xfff0c8);
  function setDay(d: number) {
    const night = 1 - d;
    cityNight.value = night;
    skyUniforms.uTop.value.lerpColors(nTop, dTop, d);
    skyUniforms.uMid.value.lerpColors(nMid, dMid, d);
    skyUniforms.uHor.value.lerpColors(nHor, dHor, d);
    skyUniforms.uCity.value.lerpColors(nCity, dCity, d);
    starUniforms.uVis.value = night;
    moonGroup.visible = d < 0.55;
    riverSurface.setDay(d);
    mosque.setDay(d);
    if (scene.fog) (scene.fog as THREE.FogExp2).color.lerpColors(nFog, dFog, d);

    // All city / street / boulevard lights switch off by day
    lampGlobeMat.emissiveIntensity = 3.4 * night;
    lampGlobeMat.color.lerpColors(lampOffColor, lampOnColor, night);
    warmBankLights.forEach(l => (l.intensity = l.userData.baseIntensity * night));
    rillMats.forEach(m => (m.emissiveIntensity = 0.35 * night));
    fountainJetMats.forEach(m => (m.opacity = 0.22 + 0.20 * night));
    warmArchMat.emissiveIntensity = 1.8 * night;
    tlLight.intensity = 700 * night;
    teaLanternSprites.forEach(m => (m.opacity = 0.9 * night));
    khajuGlowSprites.forEach(m => (m.opacity = 0.32 * night));
    khajuMats.forEach(m => (m.emissiveIntensity = m.userData.baseEmissive * night));
  }

  // ================= ANIMATION =================
  let meteorTimer = 12, meteorLife = -1;
  const meteorStart = new THREE.Vector3(), meteorVel = new THREE.Vector3();

  function update(t: number, dt: number) {
    skyUniforms.uTime.value = t;
    waterUniforms.uTime.value = t;
    clouds.forEach((c, i) => { c.position.x += dt * (4 + (i % 4)); if (c.position.x > 1600) c.position.x = -1600; });
    moonMesh.rotation.y = t * 0.01;
    mists.forEach((m, i) => { m.position.x += dt * (1.5 + (i % 3)); if (m.position.x > 500) m.position.x = -500; });

    // meteor occasionally streaks
    meteorTimer -= dt;
    if (meteorTimer <= 0 && meteorLife < 0) {
      meteorTimer = 18 + rnd() * 22; meteorLife = 0;
      meteorStart.set((rnd() - 0.5) * 1800, 700 + rnd() * 300, -900 - rnd() * 800);
      meteorVel.set(260 + rnd() * 200, -150 - rnd() * 90, 60);
    }
    if (meteorLife >= 0) {
      meteorLife += dt;
      const dur = 1.15, k = meteorLife / dur;
      if (k >= 1) { meteorLife = -1; meteor.material.opacity = 0; }
      else {
        meteor.position.copy(meteorStart).addScaledVector(meteorVel, meteorLife);
        meteor.material.opacity = Math.sin(k * Math.PI) * 0.95;
        meteor.material.rotation = -0.38;
      }
    }
  }

  return { waterUniforms, skyUniforms, update, benchesPositions, setDay, dispose: riverSurface.dispose };
}

function m4Set(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s = 1, sx?: number, sy?: number, sz?: number) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx ?? s, sy ?? s, sz ?? s));
  mesh.setMatrixAt(i, m);
}

