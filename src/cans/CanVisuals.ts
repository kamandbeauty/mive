import * as THREE from 'three';
import { CanInventory, CAN_DESIGNS } from './CanInventory';
import { TOTAL_CANS } from '../core/Config';
import { RNG } from '../core/RNG';
import * as T from '../world/Textures';

/** Detailed can geometry: lathe profile with rim, lid recess, curved bottom. */
export function detailedCanGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const r = 0.033, h = 0.115;
  pts.push(new THREE.Vector2(0, 0));
  pts.push(new THREE.Vector2(r * 0.82, 0));
  pts.push(new THREE.Vector2(r * 0.95, 0.004));
  pts.push(new THREE.Vector2(r, 0.012));
  pts.push(new THREE.Vector2(r, h - 0.012));
  pts.push(new THREE.Vector2(r * 0.94, h - 0.004));
  pts.push(new THREE.Vector2(r * 0.88, h));
  pts.push(new THREE.Vector2(r * 0.8, h));
  pts.push(new THREE.Vector2(r * 0.78, h - 0.006)); // recessed lid
  pts.push(new THREE.Vector2(0, h - 0.006));
  return new THREE.LatheGeometry(pts, 20);
}

export function lowCanGeometry(): THREE.CylinderGeometry {
  return new THREE.CylinderGeometry(0.033, 0.033, 0.115, 10, 1);
}

/**
 * Hybrid mountain rendering:
 * - Aggregate displaced mesh (silhouette + density) that shrinks with remaining fraction.
 * - Instanced surface cans (~24k) sampled from authoritative positions; count scales with remaining.
 * - Near-field pool of detailed cans with simple physics for collection/vacuum interaction.
 * Visual sampling never changes authoritative counts.
 */
export class CanVisuals {
  group = new THREE.Group();
  private instanced: THREE.InstancedMesh;
  private aggregate: THREE.Mesh;
  private nearPool: THREE.InstancedMesh;
  private nearData: { active: boolean; pos: THREE.Vector3; vel: THREE.Vector3; rot: THREE.Euler; id: number; ttl: number }[] = [];
  private sampleIds: Int32Array;
  private maxInstances = 24000;
  private dummy = new THREE.Object3D();
  private wetness = 0;

  constructor(inv: CanInventory, private rng: RNG) {
    // Aggregate mountain mesh
    const geo = new THREE.PlaneGeometry(20, 30, 90, 135);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position;
    // Per-vertex lumpiness so the pile never looks like a smooth cliff face.
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i), z = posAttr.getZ(i);
      const h = CanInventory.heightAt(x, z);
      const jitter = h > 0.4 ? (rng.next() - 0.5) * Math.min(0.22, h * 0.055) : 0;
      posAttr.setY(i, h * 0.9 + jitter);
    }
    geo.computeVertexNormals();
    this.aggregate = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: T.mountainTexture(), roughness: 0.55, metalness: 0.35 }));
    this.aggregate.receiveShadow = true; this.aggregate.castShadow = true;
    this.group.add(this.aggregate);

    // Instanced surface cans sampled from authoritative inventory
    const SAMPLE = 24000;
    this.maxInstances = SAMPLE;
    this.sampleIds = new Int32Array(SAMPLE);
    const mat = new THREE.MeshStandardMaterial({ map: T.canAtlasTexture(), roughness: 0.35, metalness: 0.65 });
    this.instanced = new THREE.InstancedMesh(lowCanGeometry(), mat, SAMPLE);
    this.instanced.castShadow = false; this.instanced.receiveShadow = true;
    this.instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const col = new THREE.Color();
    for (let i = 0; i < SAMPLE; i++) {
      // Coat the visible surface: keep the authoritative can id, but draw it on the
      // pile's skin (y = local height) so instanced cans are never buried in the mesh.
      const id = Math.floor(rng.next() * TOTAL_CANS);
      this.sampleIds[i] = id;
      const x = inv.pos[id * 3], z = inv.pos[id * 3 + 2];
      const h = CanInventory.heightAt(x, z);
      const y = h > 0.05 ? h * 0.9 + rng.range(0.0, 0.16) : inv.pos[id * 3 + 1];
      this.dummy.position.set(x, y, z);
      this.dummy.rotation.set(rng.next() * 3, rng.next() * 3, rng.next() * 3);
      this.dummy.scale.setScalar(rng.range(0.85, 1.25));
      this.dummy.updateMatrix();
      this.instanced.setMatrixAt(i, this.dummy.matrix);
      col.set(CAN_DESIGNS[inv.design[id] % CAN_DESIGNS.length].color);
      this.instanced.setColorAt(i, col);
    }
    if (this.instanced.instanceColor) this.instanced.instanceColor.needsUpdate = true;
    this.group.add(this.instanced);

    // Near-field detailed pool
    const nearMat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.7 });
    this.nearPool = new THREE.InstancedMesh(detailedCanGeometry(), nearMat, 600);
    this.nearPool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.nearPool.count = 0;
    this.nearPool.castShadow = true;
    this.group.add(this.nearPool);
    for (let i = 0; i < 600; i++) this.nearData.push({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(), id: -1, ttl: 0 });
  }

  /** Sync visual mountain to authoritative remaining fraction. */
  sync(remaining: number, crushed: number): void {
    const frac = remaining / TOTAL_CANS;
    // Aggregate height scales with remaining volume (cube-root-ish for believable shrink)
    const hScale = Math.pow(Math.max(frac, 0), 0.42);
    this.aggregate.scale.y = Math.max(hScale, 0.0001);
    this.aggregate.visible = remaining > 0;
    // Instanced surface cans follow the same collapse, so nothing hovers over the depleted pile.
    this.instanced.scale.set(1, Math.max(hScale, 0.0001), 1);
    // Instanced count proportional to remaining (each instance ≈ 40 cans)
    const visible = Math.floor(Math.min(this.sampleIds.length, this.maxInstances) * Math.min(frac * 1.15, 1));
    this.instanced.count = remaining > 0 ? Math.max(visible, 0) : 0;
    // Hide instances whose can is crushed (swap with a live sample is overkill; count-based is enough
    // because samples are uniformly distributed — crushed cans are removed uniformly by gameplay).
    void crushed;
  }

  /** Cap the instanced surface detail (used by the Low quality preset / weak GPUs). */
  setMaxInstances(n: number): void {
    this.maxInstances = Math.max(0, Math.min(n, this.sampleIds.length));
  }

  setWetness(w: number): void {
    this.wetness = w;
    const m = this.aggregate.material as THREE.MeshStandardMaterial;
    m.roughness = 0.55 - w * 0.3; // wetter = shinier
  }

  /** Spawn a detailed near-field can for a collected/sucked can (visual only). */
  spawnNear(id: number, inv: CanInventory): void {
    const slot = this.nearData.find((d) => !d.active);
    if (!slot) return;
    slot.active = true; slot.id = id; slot.ttl = 2.2; // absorbed into the bag after a moment
    slot.pos.set(inv.pos[id * 3], inv.pos[id * 3 + 1], inv.pos[id * 3 + 2]);
    slot.vel.set(0, 0, 0);
    slot.rot.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    const d = CAN_DESIGNS[inv.design[id] % CAN_DESIGNS.length];
    this.nearPool.setColorAt(this.nearData.indexOf(slot), new THREE.Color(d.color));
  }

  /** Animate near cans toward a target (hand / vacuum nozzle). Returns true when arrived. */
  updateNear(dt: number, target: THREE.Vector3, speed: number): boolean {
    let any = false;
    let idx = 0;
    for (const d of this.nearData) {
      if (!d.active) continue;
      d.ttl -= dt;
      if (d.ttl <= 0) { d.active = false; continue; }
      any = true;
      d.pos.lerp(target, Math.min(1, dt * speed));
      d.rot.x += dt * 6; d.rot.y += dt * 4;
      this.dummy.position.copy(d.pos);
      this.dummy.rotation.copy(d.rot);
      this.dummy.updateMatrix();
      this.nearPool.setMatrixAt(idx++, this.dummy.matrix);
    }
    this.nearPool.count = idx;
    this.nearPool.instanceMatrix.needsUpdate = true;
    if (this.nearPool.instanceColor) this.nearPool.instanceColor.needsUpdate = true;
    return any;
  }
  holdNear(sec: number): void { for (const d of this.nearData) if (d.active) d.ttl = Math.max(d.ttl, sec); }
  clearNear(): void { for (const d of this.nearData) d.active = false; this.nearPool.count = 0; }
  get nearActive(): boolean { return this.nearData.some((d) => d.active); }
}
