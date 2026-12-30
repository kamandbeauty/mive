import * as THREE from 'three';
import { CanInventory, CAN_DESIGNS } from './CanInventory';
import { TOTAL_CANS } from '../core/Config';
import { RNG } from '../core/RNG';
import * as T from '../world/Textures';
import { pbr } from '../world/Materials';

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
  private aggregateMat: THREE.MeshStandardMaterial;
  private aggregate: THREE.Mesh;
  private nearPool: THREE.InstancedMesh;
  private nearData: { active: boolean; pos: THREE.Vector3; vel: THREE.Vector3; rot: THREE.Euler; id: number; ttl: number;
    held: boolean; off: THREE.Vector3 }[] = [];
  /**
   * Registered camera. Cans that are already in the bag ride along with the view as a small
   * hand-held cluster; without this they stacked up ~200 spinning cans inside the player's head,
   * which rendered as a translucent white dome covering the lower-left of every screenshot.
   */
  private holdOrigin: THREE.Object3D | null = null;
  private tmp = new THREE.Vector3();
  private sampleIds: Int32Array;
  private maxInstances = 24000;
  private dummy = new THREE.Object3D();
  private wetness = 0;

  constructor(inv: CanInventory, private rng: RNG) {
    // Aggregate mountain mesh.
    const COLS = 150, ROWS = 225;
    const geo = new THREE.PlaneGeometry(20, 30, COLS, ROWS);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position;
    /**
     * Softened height. Sampling the exact 5x5 neighbourhood only where the pile is solid keeps the
     * carved shed/corridor edges sharp while removing the contour "terracing" that a 0.13 m grid
     * produces on the flanks — those steps were reading as vertical ribs in every wide shot.
     */
    const hAt = (x: number, z: number): number => {
      const h = CanInventory.heightAt(x, z);
      if (h < 0.9) return h;
      const s = 0.3;
      const avg = (h * 4 + CanInventory.heightAt(x + s, z) + CanInventory.heightAt(x - s, z)
        + CanInventory.heightAt(x, z + s) + CanInventory.heightAt(x, z - s)) / 8;
      return Math.max(h * 0.82, Math.min(h * 1.06, avg));
    };
    // Smooth heights are kept separately: the UV parametrisation must follow the *trend* of the
    // surface, not its per-vertex noise, otherwise neighbouring columns accumulate different arc
    // lengths and the pile breaks into radial ribs (the "waterfall" fluting on the left flank).
    const smoothY = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i), z = posAttr.getZ(i);
      const h = hAt(x, z);
      const y = h * 0.9;
      smoothY[i] = y;
      const jitter = h > 0.4 ? (rng.next() - 0.5) * Math.min(0.1, h * 0.026) : 0;
      posAttr.setY(i, y + jitter);
    }
    geo.computeVertexNormals();
    /**
     * Arc-length UVs. PlaneGeometry's planar UVs compress the can texture horizontally as the pile
     * narrows toward the crest, so on the steep flanks one texel row was smeared into a metre-long
     * ribbon — the "waterfall" stripes. Accumulating real 3D distance per row/column keeps every
     * drawn can isotropic and roughly 6 cm on the surface, whatever the slope.
     */
    {
      const nx = COLS + 1, ny = ROWS + 1, TILE = 5.5; // metres of pile per texture tile
      const uv = new Float32Array(nx * ny);
      const uv2 = new Float32Array(nx * ny);
      const d3 = (a: number, b: number) => Math.hypot(
        posAttr.getX(a) - posAttr.getX(b), smoothY[a] - smoothY[b], posAttr.getZ(a) - posAttr.getZ(b));
      for (let iy = 0; iy < ny; iy++) {
        let acc = 0;
        uv[iy * nx] = 0;
        for (let ix = 1; ix < nx; ix++) { acc += d3(iy * nx + ix - 1, iy * nx + ix); uv[iy * nx + ix] = acc / TILE; }
      }
      for (let ix = 0; ix < nx; ix++) {
        let acc = 0;
        uv2[ix] = 0;
        for (let iy = 1; iy < ny; iy++) { acc += d3((iy - 1) * nx + ix, iy * nx + ix); uv2[iy * nx + ix] = acc / TILE; }
      }
      const inter = new Float32Array(nx * ny * 2);
      for (let i = 0; i < nx * ny; i++) { inter[i * 2] = uv[i]; inter[i * 2 + 1] = uv2[i]; }
      geo.setAttribute('uv', new THREE.BufferAttribute(inter, 2));
    }
    this.aggregateMat = pbr(T.mountainTexture(1), { roughness: 0.74, metalness: 0.24, normalStrength: 0.62, roughBase: 0.72, roughVar: 0.2, envMapIntensity: 0.55 });
    this.aggregate = new THREE.Mesh(geo, this.aggregateMat);
    this.aggregate.receiveShadow = true; this.aggregate.castShadow = true;
    this.group.add(this.aggregate);

    // Instanced surface cans sampled from authoritative inventory
    const SAMPLE = 24000;
    this.maxInstances = SAMPLE;
    this.sampleIds = new Int32Array(SAMPLE);
    // Aluminium skin tinted per brand via instanceColor: reads as a heap of real cans.
    const mat = pbr(T.canSkinTexture(), { roughness: 0.36, metalness: 0.68, normalStrength: 0.9, roughBase: 0.4, roughVar: 0.35, envMapIntensity: 0.95 });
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
      // aluminium still leads, but the brand colours have to survive the distance: an earlier
      // 45% blend toward silver turned the whole mountain into one pale, colourless mass
      col.set(CAN_DESIGNS[inv.design[id] % CAN_DESIGNS.length].color).lerp(new THREE.Color(0xbfc6cc), 0.2);
      this.instanced.setColorAt(i, col);
    }
    if (this.instanced.instanceColor) this.instanced.instanceColor.needsUpdate = true;
    this.group.add(this.instanced);

    // Near-field detailed pool
    const nearMat = pbr(T.canSkinTexture(), { roughness: 0.3, metalness: 0.72, normalStrength: 1.1, roughBase: 0.34, roughVar: 0.4, envMapIntensity: 1.1 });
    this.nearPool = new THREE.InstancedMesh(detailedCanGeometry(), nearMat, 600);
    this.nearPool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.nearPool.count = 0;
    this.nearPool.castShadow = true;
    this.group.add(this.nearPool);
    for (let i = 0; i < 600; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.08 + Math.random() * 0.15;
      this.nearData.push({ active: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(),
        id: -1, ttl: 0, held: false,
        off: new THREE.Vector3(Math.cos(a) * r, -0.04 + (Math.random() - 0.5) * 0.2, 0.72 + Math.sin(a) * r) });
    }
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
    // wet aluminium: sharper speculars + stronger sky reflection
    this.aggregateMat.roughness = 0.52 - w * 0.26;
    this.aggregateMat.envMapIntensity = 0.8 + w * 0.7;
    const im = this.instanced.material as THREE.MeshStandardMaterial;
    im.roughness = 0.36 - w * 0.18;
    im.envMapIntensity = 0.95 + w * 0.7;
  }

  /** Spawn a detailed near-field can for a collected/sucked can (visual only). */
  spawnNear(id: number, inv: CanInventory): void {
    const slot = this.nearData.find((d) => !d.active);
    if (!slot) return;
    slot.active = true; slot.id = id; slot.held = false; slot.ttl = 2.2; // absorbed into the bag after a moment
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
      if (d.held && this.holdOrigin) {
        // ride along with the view, low-right, like a handful of cans carried in the bag
        this.tmp.copy(d.off);
        this.holdOrigin.localToWorld(this.tmp);
        d.pos.lerp(this.tmp, Math.min(1, dt * 9));
        d.rot.x += dt * 0.8; d.rot.y += dt * 1.4;
        this.dummy.position.copy(d.pos);
        this.dummy.rotation.copy(d.rot);
        this.dummy.scale.setScalar(0.55);
      } else {
        d.pos.lerp(target, Math.min(1, dt * speed));
        d.rot.x += dt * 6; d.rot.y += dt * 4;
        this.dummy.position.copy(d.pos);
        this.dummy.rotation.copy(d.rot);
        this.dummy.scale.setScalar(1);
      }
      this.dummy.updateMatrix();
      this.nearPool.setMatrixAt(idx++, this.dummy.matrix);
    }
    this.nearPool.count = idx;
    this.nearPool.instanceMatrix.needsUpdate = true;
    if (this.nearPool.instanceColor) this.nearPool.instanceColor.needsUpdate = true;
    return any;
  }
  setHoldOrigin(o: THREE.Object3D): void { this.holdOrigin = o; }

  /** Keep spawned near-cans visible for `sec` seconds, drawing at most `cap` of them as the held cluster. */
  holdNear(sec: number, cap = 12): void {
    let n = 0;
    for (const d of this.nearData) {
      if (!d.active) continue;
      d.ttl = Math.max(d.ttl, sec);
      d.held = n < cap;
      n++;
    }
  }
  clearNear(): void { for (const d of this.nearData) d.active = false; this.nearPool.count = 0; }
  get nearActive(): boolean { return this.nearData.some((d) => d.active); }
}
