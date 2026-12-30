import * as THREE from 'three';
import { CRUSHER_LEVELS, VACUUM_LEVELS, CONVEYOR_LEVELS, HOPPER_CAPACITY } from '../core/Config';
import * as T from '../world/Textures';
import { pbr } from '../world/Materials';

/** mesh + castShadow/receiveShadow helper (the equipment file builds a lot of small boxes). */
function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true, receive = true): THREE.Mesh {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = receive; return o;
}

function metal(color = 0x8a8d90, rough = 0.45): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.75 });
}

const CAN_LABELS = [0xd94f3d, 0x3f7fbf, 0x4fa45a, 0xe0a13c, 0xb8564f];

/**
 * First-person rig: work sleeves, gloves, the collection sack (left) and the vacuum lance (right).
 *
 * Deliberately kept small, low and opaque. An earlier version used a translucent 0.14 m sphere for
 * the sack half a metre in front of the eye, which filled the lower-left quadrant of the screen and
 * looked like a white dome sitting on the yard.
 */
export class Hands {
  group = new THREE.Group();
  bagMesh: THREE.Group;
  vacuumMesh: THREE.Group;
  private sack: THREE.Mesh;
  private canTops: THREE.Mesh[] = [];
  private bagLevel = 0;

  constructor() {
    const glove = new THREE.MeshStandardMaterial({ color: 0x2b3138, roughness: 0.95 });
    const cuff = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.85 }); // turned-up sleeve cuff
    // red plaid flannel, the way these yard crews actually dress
    const arm = pbr(T.plaidTexture(), { roughness: 0.97, normalStrength: 0.8, envMapIntensity: 0.3, roughBase: 0.95, roughVar: 0.08 });
    // a black plastic bin liner, not a canvas sack: slightly glossy, creased, opaque
    const canvasMat = pbr(T.plasticCreaseTexture(), { roughness: 0.34, metalness: 0.06, normalStrength: 1.6, envMapIntensity: 1.1, roughBase: 0.3, roughVar: 0.4 });

    // ---- left forearm + sack ---------------------------------------------
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 4, 10), arm);
    armL.position.set(-0.34, -0.44, -0.62);
    armL.rotation.set(-0.5, 0, -0.55);
    this.group.add(armL);
    const handL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.12), glove);
    handL.position.set(-0.3, -0.34, -0.66); handL.rotation.set(-0.4, 0.2, 0.2); this.group.add(handL);
    const cuffL = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.05, 10), cuff);
    cuffL.position.set(-0.33, -0.39, -0.6); cuffL.rotation.set(-0.5, 0, -0.55); this.group.add(cuffL);

    this.bagMesh = new THREE.Group();
    this.bagMesh.position.set(-0.24, -0.46, -0.72);
    this.sack = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), canvasMat);
    this.sack.scale.set(1, 1.12, 0.92);
    this.bagMesh.add(this.sack);
    // cinched neck + drawstring
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.06, 12), canvasMat);
    neck.position.y = 0.095; this.bagMesh.add(neck);
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.9 }));
    cord.rotation.x = Math.PI / 2; cord.position.y = 0.075; this.bagMesh.add(cord);
    // strap over the shoulder
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.03), glove);
    strap.position.set(0.03, 0.11, 0.02); strap.rotation.z = -0.5; this.bagMesh.add(strap);
    // crushed-can contents, revealed as the sack fills
    for (let i = 0; i < 5; i++) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 10),
        new THREE.MeshStandardMaterial({ color: CAN_LABELS[i % CAN_LABELS.length], roughness: 0.5, metalness: 0.35 }));
      const a = (i / 5) * Math.PI * 2;
      top.position.set(Math.cos(a) * 0.035, 0.115, Math.sin(a) * 0.035);
      top.rotation.set(Math.random() * 0.4, a, Math.random() * 0.4);
      top.visible = false;
      this.canTops.push(top);
      this.bagMesh.add(top);
    }
    this.group.add(this.bagMesh);

    // ---- right forearm + glove -------------------------------------------
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 4, 10), arm);
    armR.position.set(0.34, -0.44, -0.62);
    armR.rotation.set(-0.5, 0, 0.55);
    this.group.add(armR);
    const handR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.12), glove);
    handR.position.set(0.3, -0.34, -0.66); handR.rotation.set(-0.4, -0.2, -0.2); this.group.add(handR);
    const cuffR = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.05, 10), cuff);
    cuffR.position.set(0.33, -0.39, -0.6); cuffR.rotation.set(-0.5, 0, 0.55); this.group.add(cuffR);

    // vacuum lance (hidden until purchased)
    this.vacuumMesh = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.46, 10), metal(0x2f3236, 0.45));
    tube.rotation.x = Math.PI / 2.4; tube.position.set(0, 0, -0.14); this.vacuumMesh.add(tube);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.1, 10), metal(0x1f2124, 0.5));
    nozzle.rotation.x = Math.PI / 2.4; nozzle.position.set(0, 0.075, -0.35); this.vacuumMesh.add(nozzle);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.05), metal(0xd8b23a, 0.6));
    grip.position.set(0, 0.02, -0.08); this.vacuumMesh.add(grip);
    this.vacuumMesh.position.set(0.3, -0.34, -0.62);
    this.vacuumMesh.visible = false;
    this.group.add(this.vacuumMesh);
  }
  setBagLevel(lvl: number, fillFrac: number): void {
    this.bagLevel = lvl;
    // bigger sack as it is upgraded and fills, plus more cans poking out of the neck
    const s = 0.85 + lvl * 0.09 + fillFrac * 0.2;
    this.bagMesh.scale.set(s, s * (0.9 + fillFrac * 0.22), s);
    const shown = Math.round(fillFrac * this.canTops.length * Math.min(1, 0.3 + lvl * 0.2));
    this.canTops.forEach((c, i) => { c.visible = i < shown; });
  }
  setVacuumVisible(v: boolean): void { this.vacuumMesh.visible = v; }
  sway(dt: number, speed: number): void {
    const t = performance.now() * 0.001;
    const bob = Math.min(1, speed / 4);
    this.bagMesh.position.y = -0.42 + Math.sin(t * 2.2) * 0.008 * bob;
    this.bagMesh.rotation.z = Math.sin(t * 1.7) * 0.05 * bob;
    this.group.position.y = Math.sin(t * 4.4) * 0.006 * bob;
    this.group.position.x = Math.sin(t * 2.2) * 0.004 * bob;
  }
}

/**
 * The crusher: a red shop/arbor press bolted to a steel bench, rebuilt from photographs of the real
 * machines rather than from imagination.
 *
 * Reference details that make it read as a piece of equipment instead of a box:
 *  - oxide-red powder coating with chipped edges and a sunned/faded upper half
 *  - two machined columns, a bolted crossbeam and a chrome ram that actually slides
 *  - a cream analog tonnage dial with a needle that swings with the load
 *  - yellow/black hazard chevrons on the front lip of the bed and a DANGER band on the frame
 *  - the cans standing *upright in a row* on the bed, squashing under a flat plate
 *  - a bell-crank lever with a black grip, a hydraulic pump and hose on the powered tiers
 *  - a bolted galvanised nameplate and a triangular pinch-point sticker
 *
 * Height and footprint are bounded so a maxed machine can never grow into the Studio Javid plaque
 * above it (asserted by tests/branding.test.ts).
 */
const PRESS_RED = '#b8261e';

export class Crusher {
  group = new THREE.Group();
  private lever: THREE.Group;
  private ram: THREE.Group;
  private plate: THREE.Mesh;
  private row: THREE.Group;
  private rowCans: THREE.Mesh[] = [];
  private needle: THREE.Group;
  private outputTray: THREE.Group;
  private crushedPool: THREE.Mesh[] = [];
  private crushT = 0;
  private outputT = 0;
  level = 0;
  busy = false;

  constructor() {
    const red = pbr(T.barnSidingTexture(PRESS_RED), {
      roughness: 0.42, metalness: 0.35, normalStrength: 1.2, envMapIntensity: 0.9, roughBase: 0.38, roughVar: 0.35,
    });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.52, metalness: 0.7 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd4d8, roughness: 0.16, metalness: 0.95, envMapIntensity: 1.4 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.92 });
    const hazard = pbr(T.hazardStripeTexture(), { roughness: 0.55, metalness: 0.2, normalStrength: 0.8 });
    const decal = pbr(T.pressDecalTexture(), { roughness: 0.6, metalness: 0.25, envMapIntensity: 0.8 });

    // ---- bench -------------------------------------------------------------
    const bedY = 0.5;
    const bed = mesh(new THREE.BoxGeometry(1.12, 0.09, 0.66), darkSteel, 0, bedY, 0);
    this.group.add(bed);
    // hazard-chevron front lip
    this.group.add(mesh(new THREE.BoxGeometry(1.12, 0.1, 0.02), hazard, 0, bedY - 0.02, 0.34, false, false));
    // bench legs + lower shelf
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      this.group.add(mesh(new THREE.BoxGeometry(0.09, bedY, 0.09), darkSteel, sx * 0.48, bedY / 2, sz * 0.25));
    }
    this.group.add(mesh(new THREE.BoxGeometry(1.06, 0.05, 0.56), darkSteel, 0, 0.2, 0));
    // adjustable levelling feet
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      this.group.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 10), rubber, sx * 0.48, 0.02, sz * 0.25));
    }

    // ---- press frame: two columns + bolted crossbeam -----------------------
    const colH = 0.68;
    for (const sx of [-1, 1]) {
      const col = mesh(new THREE.BoxGeometry(0.11, colH, 0.13), red, sx * 0.37, bedY + 0.05 + colH / 2, 0);
      this.group.add(col);
      // machined flat + bolt row down the column
      this.group.add(mesh(new THREE.BoxGeometry(0.02, colH - 0.06, 0.05), chrome, sx * 0.32, bedY + 0.05 + colH / 2, 0, false, false));
      for (let i = 0; i < 4; i++) {
        const bolt = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6), darkSteel, sx * 0.37, bedY + 0.14 + i * 0.22, 0.08, false, false);
        bolt.rotation.x = Math.PI / 2; this.group.add(bolt);
      }
    }
    const beamY = bedY + 0.05 + colH;
    const beam = mesh(new THREE.BoxGeometry(0.94, 0.16, 0.2), red, 0, beamY, 0);
    this.group.add(beam);
    this.group.add(mesh(new THREE.BoxGeometry(0.96, 0.04, 0.22), red, 0, beamY + 0.1, 0)); // cap plate
    // DANGER band across the crossbeam face
    this.group.add(mesh(new THREE.BoxGeometry(0.62, 0.11, 0.012), decal, -0.06, beamY, 0.107, false, false));
    // guide bushings where the ram passes through the beam
    for (const sz of [-1, 1]) this.group.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14), darkSteel, 0, beamY - 0.11, sz * 0.05));

    // ---- tonnage gauge -----------------------------------------------------
    const gaugeFace = pbr(T.gaugeTexture(), { roughness: 0.14, metalness: 0.1, envMapIntensity: 1.2 });
    const gauge = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.035, 24), gaugeFace, -0.3, beamY - 0.2, 0.1);
    gauge.rotation.x = Math.PI / 2; this.group.add(gauge);
    this.group.add(mesh(new THREE.TorusGeometry(0.102, 0.012, 8, 24), new THREE.MeshStandardMaterial({ color: 0x8a8f94, roughness: 0.3, metalness: 0.9 }), -0.3, beamY - 0.2, 0.115, false, false));
    // needle that swings with the applied load
    this.needle = new THREE.Group();
    const ndl = mesh(new THREE.BoxGeometry(0.008, 0.075, 0.006), new THREE.MeshStandardMaterial({ color: 0xc02a22, roughness: 0.5 }), 0, 0.03, 0, false, false);
    this.needle.add(ndl);
    this.needle.position.set(-0.3, beamY - 0.2, 0.13);
    this.needle.rotation.z = 0.9;
    this.group.add(this.needle);

    // ---- ram + press plate -------------------------------------------------
    this.ram = new THREE.Group();
    this.ram.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 18), chrome, 0, 0.25, 0));
    this.plate = mesh(new THREE.BoxGeometry(0.56, 0.07, 0.34), darkSteel, 0, -0.02, 0);
    this.ram.add(this.plate);
    this.ram.add(mesh(new THREE.BoxGeometry(0.58, 0.03, 0.36), red, 0, 0.03, 0)); // plate backing
    this.ram.position.set(0, beamY - 0.12, 0);
    this.group.add(this.ram);

    // ---- the cans: standing upright in a row on the bed --------------------
    this.row = new THREE.Group();
    this.row.position.y = bedY + 0.055;
    for (let i = 0; i < 6; i++) {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.033, 0.033, 0.115, 14),
        new THREE.MeshStandardMaterial({
          color: CAN_LABELS[i % CAN_LABELS.length], map: T.canSkinTexture(),
          roughness: 0.3, metalness: 0.65, envMapIntensity: 1.1,
        }),
      );
      can.position.set(-0.2 + i * 0.08, 0.058, 0);
      can.castShadow = true;
      this.row.add(can); this.rowCans.push(can);
    }
    this.group.add(this.row);

    // ---- bell-crank lever --------------------------------------------------
    this.lever = new THREE.Group();
    const armL = mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), darkSteel, 0, 0.25, 0);
    this.lever.add(armL);
    this.lever.add(mesh(new THREE.BoxGeometry(0.05, 0.12, 0.16), darkSteel, 0, 0.1, 0)); // crank web
    const grip = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.18, 12), rubber, 0, 0.56, 0);
    this.lever.add(grip);
    this.lever.add(mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc81f1f, roughness: 0.35, metalness: 0.3 }), 0, 0.65, 0));
    this.lever.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), chrome, 0, 0, 0)); // pivot boss
    this.lever.children[4] && (this.lever.children[4].rotation.x = Math.PI / 2);
    this.lever.position.set(0.42, beamY - 0.14, 0.02);
    this.lever.rotation.z = -0.62;
    this.group.add(this.lever);

    // ---- powered tier: pump, motor, hoses ---------------------------------
    const powered = new THREE.Group(); powered.name = 'motor';
    const body = mesh(new THREE.BoxGeometry(0.32, 0.24, 0.28), new THREE.MeshStandardMaterial({ color: 0x2f4f7a, roughness: 0.55, metalness: 0.4 }), -0.3, 0.3, -0.02);
    powered.add(body);
    const fins = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.22, 16), new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.62, metalness: 0.5 }), -0.3, 0.3, -0.02);
    powered.add(fins);
    powered.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.13, 12), chrome, -0.16, 0.3, -0.02)); // pump head
    powered.add(mesh(new THREE.BoxGeometry(0.09, 0.13, 0.06), new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.5 }), -0.43, 0.4, 0.06)); // junction box
    // hydraulic hose from pump up to the ram
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.13, 0.38, -0.02), new THREE.Vector3(-0.05, 0.5, -0.14),
      new THREE.Vector3(0.02, beamY - 0.2, -0.12), new THREE.Vector3(0, beamY - 0.04, -0.02),
    ]), 20, 0.018, 8, false), rubber);
    hose.castShadow = true; powered.add(hose);
    this.group.add(powered);
    powered.visible = false;

    // ---- nameplate on the bed rail ----------------------------------------
    this.group.add(mesh(new THREE.BoxGeometry(0.26, 0.16, 0.012), decal, 0.34, bedY - 0.16, 0.34, false, false));

    // ---- crushed output: discs drop into a bin behind the bench -----------
    this.outputTray = new THREE.Group();
    this.outputTray.position.set(0.1, 0.06, -0.5);
    const bin = mesh(new THREE.BoxGeometry(0.6, 0.26, 0.4), new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.8, metalness: 0.3 }), 0, 0.13, 0);
    this.outputTray.add(bin);
    this.group.add(this.outputTray);
    for (let i = 0; i < 8; i++) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 14),
        new THREE.MeshStandardMaterial({ color: 0xc3c7cb, roughness: 0.42, metalness: 0.8, envMapIntensity: 1.2 }));
      d.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.5;
      d.position.set((Math.random() - 0.5) * 0.4, 0.28 + i * 0.012, (Math.random() - 0.5) * 0.24);
      d.visible = false;
      this.outputTray.add(d); this.crushedPool.push(d);
    }
    this.applyLevel(0);
  }
  applyLevel(lvl: number): void {
    this.level = lvl;
    const powered = this.group.getObjectByName('motor');
    if (powered) powered.visible = lvl >= 3;
    // more cans in the chamber as the batch grows: 1, 2, 3, 4, 5, 6 upright cans
    const shown = Math.min(6, 1 + Math.round(lvl * 0.62));
    this.rowCans.forEach((c, i) => { c.visible = i < shown; });
    const s = 1 + lvl * 0.028;
    // Capped so a maxed machine can never grow into the Studio Javid sign above it.
    this.group.scale.setScalar(Math.min(s, 1.15));
  }
  /**
   * Mirror the player's grip on the handle (0 = at rest, 1 = pulled through the whole stroke).
   * The lever and ram track this between cycles too, so a half-pull visibly stops half-down.
   */
  setLeverPull(v: number): void {
    const e = THREE.MathUtils.clamp(v, 0, 1);
    if (this.busy) return;                    // update() owns the animation mid-stroke
    this.lever.rotation.z = -0.62 + e * 1.05;
    this.needle.rotation.z = 0.9 - e * 1.4;
    this.ram.position.y = ((this.ram.userData.top as number) ?? this.ram.position.y) - e * 0.06;
  }
  /** Start a crush cycle. Returns cycle duration. */
  startCycle(): number {
    this.busy = true; this.crushT = 0;
    this.rowCans.forEach((c) => { c.visible = c.userData.on !== false; c.scale.set(1, 1, 1); });
    return CRUSHER_LEVELS[this.level].cycleSec;
  }
  /** progress 0..1; drives ram, lever, gauge needle and the can squash. Returns true when done. */
  update(dt: number, cycleSec: number): boolean {
    if (!this.busy) return false;
    this.crushT += dt;
    const p = Math.min(1, this.crushT / cycleSec);
    // down 0-45 %, hold 45-55 %, up 55-100 % — a real press dwells at the bottom of the stroke
    const press = p < 0.45 ? p / 0.45 : p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.45);
    const ease = press * press * (3 - 2 * press);
    this.ram.position.y = (this.ram.userData.top as number ?? this.ram.position.y) - ease * 0.2;
    if (!this.ram.userData.top) this.ram.userData.top = this.ram.position.y;
    this.lever.rotation.z = -0.62 + ease * 1.05;
    this.needle.rotation.z = 0.9 - ease * 2.1; // needle sweeps toward the red band
    const flat = Math.max(0.1, 1 - ease * 0.88);
    for (const c of this.rowCans) {
      if (!c.visible) continue;
      c.scale.set(1 + ease * 0.55, flat, 1 + ease * 0.55);
      c.position.y = 0.058 * flat + (1 - flat) * 0.006;
    }
    if (p >= 1) {
      this.busy = false;
      this.ram.position.y = this.ram.userData.top as number;
      this.lever.rotation.z = -0.62;
      this.needle.rotation.z = 0.9;
      this.rowCans.forEach((c) => { c.scale.set(1, 1, 1); c.position.y = 0.058; });
      this.spawnCrushed();
      return true;
    }
    return false;
  }
  private spawnCrushed(): void {
    const c = this.crushedPool.find((m) => !m.visible);
    if (!c) return;
    c.visible = true; this.outputT = 0;
    c.userData.life = 0;
    c.scale.setScalar(1);
  }
  updateOutput(dt: number): void {
    this.outputT += dt;
    for (const c of this.crushedPool) {
      if (!c.visible) continue;
      const life = (c.userData.life = (c.userData.life ?? 0) + dt);
      if (life > 3) { // pile settles, then the discs are cleared away
        const s = Math.max(0, 1 - (life - 3));
        c.scale.setScalar(s);
        if (s <= 0) { c.visible = false; c.scale.setScalar(1); }
      }
    }
  }
}

/** Stationary vacuum unit + flexible hose (visual) + portable nozzle. */
export class VacuumUnit {
  group = new THREE.Group();
  hose: THREE.Mesh;
  private hoseCurve: THREE.CatmullRomCurve3;
  private hoseGeo: THREE.TubeGeometry;
  level = 0;
  active = false;
  constructor() {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.6), metal(0x2a4a6b, 0.45));
    body.position.y = 0.45; body.castShadow = true; this.group.add(body);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 14), metal(0x8a8d90, 0.35));
    tank.position.set(0, 1.1, 0); this.group.add(tank);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.25, 12), metal(0x333333, 0.4));
    motor.position.set(0, 0.35, 0.35); this.group.add(motor);
    this.hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.8, 0.3), new THREE.Vector3(0.4, 0.5, 1.2),
      new THREE.Vector3(0.8, 0.4, 2.2), new THREE.Vector3(1.2, 0.6, 3.2),
    ]);
    this.hoseGeo = new THREE.TubeGeometry(this.hoseCurve, 24, 0.05, 8, false);
    this.hose = new THREE.Mesh(this.hoseGeo, new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 }));
    this.hose.castShadow = true;
    this.group.add(this.hose);
    this.group.visible = false;
  }
  applyLevel(lvl: number): void {
    this.level = lvl;
    this.group.visible = lvl >= 1;
    const s = 1 + (lvl - 1) * 0.06;
    // Unit must stay inside the fixed 4x5 m shed footprint.
    this.group.scale.setScalar(Math.min(s, 1.15));
  }
  /** Hose reaches toward the nozzle target, but is clamped to a realistic 3.5 m reach. */
  updateHose(playerPos: THREE.Vector3): void {
    if (!this.group.visible) return;
    const pts = this.hoseCurve.points;
    const w = this.group.getWorldPosition(new THREE.Vector3());
    const dx = playerPos.x - w.x, dz = playerPos.z - w.z;
    const len = Math.hypot(dx, dz) || 1;
    const reach = Math.min(len, 3.5);
    pts[3].set((dx / len) * reach, 0.8, (dz / len) * reach);
    pts[2].lerp(pts[3], 0.4);
    this.hose.geometry.dispose();
    this.hose.geometry = new THREE.TubeGeometry(this.hoseCurve, 20, 0.05, 6, false);
  }
}

/** Conveyor belt at predetermined position. */
export class Conveyor {
  group = new THREE.Group();
  private belt: THREE.Mesh;
  private rollers: THREE.Mesh[] = [];
  private beltOffset = 0;
  level = 0;
  running = false;
  constructor() {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 4.2), metal(0x5a5e62, 0.5));
    frame.position.y = 0.75; frame.castShadow = true; this.group.add(frame);
    this.belt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 4.2), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.85 }));
    this.belt.position.y = 0.83; this.group.add(this.belt);
    for (let i = 0; i < 8; i++) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 10), metal(0x9a9eA2, 0.3));
      r.rotation.z = Math.PI / 2; r.position.set(0, 0.78, -1.9 + i * 0.545);
      this.group.add(r); this.rollers.push(r);
    }
    for (const [lx, lz] of [[-0.35, -1.7], [0.35, -1.7], [-0.35, 1.7], [0.35, 1.7]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.06), metal(0x5a5e62, 0.5));
      leg.position.set(lx, 0.37, lz); this.group.add(leg);
    }
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.25, 10), metal(0x2a4a8a, 0.4));
    motor.rotation.x = Math.PI / 2; motor.position.set(0, 0.78, 2.05); this.group.add(motor);
    this.group.visible = false;
  }
  applyLevel(lvl: number): void {
    this.level = lvl;
    this.group.visible = lvl >= 1;
    const len = 1 + (lvl - 1) * 0.15;
    // Shed is fixed 4x5 m and never expanded, so the belt may only grow to its depth.
    this.group.scale.set(1, 1, Math.min(len, 1.05));
  }
  update(dt: number): void {
    if (!this.running) return;
    this.beltOffset += dt * 1.2;
    for (const r of this.rollers) r.rotation.x += dt * 6;
    // belt texture scroll illusion via position jitter of rollers is enough at this scale
  }
}

export { HOPPER_CAPACITY, VACUUM_LEVELS, CONVEYOR_LEVELS };
