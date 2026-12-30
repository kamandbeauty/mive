import * as THREE from 'three';
import { CRUSHER_LEVELS, VACUUM_LEVELS, CONVEYOR_LEVELS, HOPPER_CAPACITY } from '../core/Config';
import * as T from '../world/Textures';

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
    const glove = new THREE.MeshStandardMaterial({ color: 0x2f4f6d, roughness: 0.95 });
    const cuff = new THREE.MeshStandardMaterial({ color: 0xd8b23a, roughness: 0.85 }); // hi-vis band
    const arm = new THREE.MeshStandardMaterial({ color: 0x3a5a78, roughness: 1 });
    const canvasMat = new THREE.MeshStandardMaterial({ color: 0xb39a6a, roughness: 0.95, metalness: 0 });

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
    this.bagMesh.position.set(-0.34, -0.42, -0.74);
    this.sack = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), canvasMat);
    this.sack.scale.set(1, 0.86, 0.9);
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

/** Crusher with animated lever/piston + deforming can + crushed output tray. */
export class Crusher {
  group = new THREE.Group();
  private lever: THREE.Group;
  private piston: THREE.Mesh;
  private chamberCan: THREE.Mesh;
  private outputTray: THREE.Group;
  private crushedPool: THREE.Mesh[] = [];
  private crushT = 0;
  private outputT = 0;
  level = 0;
  busy = false;

  constructor() {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.7), metal(0x5a5e62, 0.5));
    frame.position.y = 0.55; frame.castShadow = true; this.group.add(frame);
    // chamber
    const chamber = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), metal(0x33363a, 0.35));
    chamber.position.set(0, 0.95, 0); this.group.add(chamber);
    // piston
    this.piston = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.35, 12), metal(0xb0b4b8, 0.25));
    this.piston.position.set(0, 1.35, 0); this.group.add(this.piston);
    // lever
    this.lever = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), metal(0x8a2a2a, 0.5));
    arm.position.y = 0.35; this.lever.add(arm);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), metal(0x222222, 0.4));
    knob.position.y = 0.72; this.lever.add(knob);
    this.lever.position.set(0.5, 0.9, 0); this.lever.rotation.z = -0.5;
    this.group.add(this.lever);
    // motor (visible from L4+)
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 12), metal(0x2a4a8a, 0.4));
    motor.rotation.z = Math.PI / 2; motor.position.set(-0.55, 0.5, 0); motor.name = 'motor';
    this.group.add(motor);
    // can inside chamber (deforms)
    this.chamberCan = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.115, 14), new THREE.MeshStandardMaterial({ color: 0xe61a27, roughness: 0.3, metalness: 0.7 }));
    this.chamberCan.position.set(0, 0.82, 0); this.chamberCan.visible = false;
    this.group.add(this.chamberCan);
    // output tray
    this.outputTray = new THREE.Group();
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.4), metal(0x6a6e72, 0.5));
    tray.position.y = 0.02; this.outputTray.add(tray);
    this.outputTray.position.set(0, 0.02, 0.65);
    this.group.add(this.outputTray);
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.012, 14), new THREE.MeshStandardMaterial({ color: 0xc0c4c8, roughness: 0.4, metalness: 0.8 }));
      c.rotation.x = Math.PI / 2; c.visible = false;
      c.position.set((Math.random() - 0.5) * 0.4, 0.05, (Math.random() - 0.5) * 0.2);
      this.outputTray.add(c); this.crushedPool.push(c);
    }
    this.applyLevel(0);
  }
  applyLevel(lvl: number): void {
    this.level = lvl;
    const motor = this.group.getObjectByName('motor');
    if (motor) motor.visible = lvl >= 3;
    const s = 1 + lvl * 0.06;
    // Capped so a maxed machine can never grow into the Studio Javid sign above it.
    this.group.scale.setScalar(Math.min(s, 1.2));
  }
  /** Start a crush cycle. Returns cycle duration. */
  startCycle(): number {
    this.busy = true; this.crushT = 0;
    this.chamberCan.visible = true;
    this.chamberCan.scale.set(1, 1, 1);
    return CRUSHER_LEVELS[this.level].cycleSec;
  }
  /** progress 0..1; animates lever/piston/can deformation. Returns true when done. */
  update(dt: number, cycleSec: number): boolean {
    if (!this.busy) return false;
    this.crushT += dt;
    const p = Math.min(1, this.crushT / cycleSec);
    const press = p < 0.5 ? p * 2 : 2 - p * 2; // press then release
    this.piston.position.y = 1.35 - press * 0.22;
    this.lever.rotation.z = -0.5 + press * 0.9;
    // deform can: flatten vertically, bulge horizontally
    const flat = 1 - press * 0.88;
    this.chamberCan.scale.set(1 + press * 0.6, Math.max(flat, 0.08), 1 + press * 0.6);
    if (p >= 1) {
      this.busy = false;
      this.chamberCan.visible = false;
      this.piston.position.y = 1.35;
      this.lever.rotation.z = -0.5;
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
  }
  updateOutput(dt: number): void {
    for (const c of this.crushedPool) {
      if (!c.visible) continue;
      c.userData.life = (c.userData.life ?? 0) + dt;
      const life = c.userData.life as number;
      if (life > 3) { // fade out after 2-4s visual cleanup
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
    this.group.scale.setScalar(Math.min(s, 1.2));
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
