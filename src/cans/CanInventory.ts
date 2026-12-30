import { TOTAL_CANS, MOUNTAIN_HEIGHT, LOT_W, LOT_D } from '../core/Config';
import { RNG } from '../core/RNG';

export enum CanState {
  WORLD = 0, BAG = 1, VACUUM_INTAKE = 2, VACUUM_STORAGE = 3, HOSE = 4,
  HOPPER = 5, CONVEYOR = 6, CRUSHER = 7, CRUSHED = 8,
}

// 120+ packaging designs (brand-inspired procedural labels; see ASSET_LICENSES.md).
export const CAN_DESIGNS: { brand: string; color: string; accent: string; text: string }[] = (() => {
  const base: [string, string, string][] = [
    ['Coca-Cola', '#e61a27', '#ffffff'], ['Coca-Cola Zero', '#111111', '#e61a27'],
    ['Diet Coke', '#c0c0c0', '#e61a27'], ['Pepsi', '#005cb4', '#ffffff'],
    ['Pepsi Max', '#000000', '#005cb4'], ['Sprite', '#009b4d', '#ffe600'],
    ['Fanta', '#ff7a00', '#ffffff'], ['7UP', '#007a33', '#ffffff'],
    ['Dr Pepper', '#7a1f1f', '#ffffff'], ['Mountain Dew', '#00a651', '#ffffff'],
    ['Red Bull', '#1b3a6b', '#d4af37'], ['Monster Energy', '#00ff41', '#000000'],
    ['Rockstar Energy', '#ffd200', '#000000'], ['Canada Dry', '#f5c518', '#00573f'],
    ['Arizona', '#00a9ce', '#ffffff'], ['A&W', '#8b4513', '#ffffff'],
    ['Sunkist', '#ff8c00', '#ffffff'], ['Schweppes', '#ffd700', '#00573f'],
    ['Crush', '#ff6b35', '#ffffff'], ['Celsius', '#00c2ff', '#000000'],
    ['Bang Energy', '#ff2d78', '#000000'], ['Sierra Mist', '#7ac74f', '#ffffff'],
    ['Vernors', '#d2691e', '#ffffff'], ['Mug', '#ffcc00', '#000000'],
    ['Slice', '#ffa500', '#ffffff'], ['Squirt', '#ffdd00', '#008000'],
    ['Tang', '#ff6600', '#ffffff'], ['Hi-C', '#ff4500', '#ffffff'],
    ['Snapple', '#ff1493', '#ffffff'], ['Lipton', '#ffd700', '#000000'],
    ['Nestea', '#00bfff', '#ffffff'], ['Brisk', '#ff0000', '#ffffff'],
    ['Minute Maid', '#ffa500', '#ffffff'], ['Tropicana', '#ff8c00', '#ffffff'],
    ['Simply', '#ffcc00', '#008000'], ['Ocean Spray', '#d32f2f', '#ffffff'],
    ['Welch\'s', '#800080', '#ffffff'], ['Dole', '#ffd700', '#000000'],
    ['Del Monte', '#006400', '#ffd700'], ['Campbell\'s', '#cc0000', '#ffffff'],
  ];
  const flavors = ['Original', 'Zero', 'Diet', 'Cherry', 'Vanilla', 'Lime', 'Orange', 'Grape', 'Cola', 'Lemon', 'Berry', 'Tropical', 'Classic', 'Citrus', 'Peach', 'Mango'];
  const out: { brand: string; color: string; accent: string; text: string }[] = [];
  for (const [b, c, a] of base) {
    for (const f of flavors) {
      out.push({ brand: b, color: c, accent: a, text: `${b} ${f}` });
      if (out.length >= 128) return out;
    }
  }
  return out;
})();

export const CAN_SIZES_ML = [150, 250, 330, 355, 440, 500, 568];

/** Authoritative inventory for exactly 1,000,000 cans. Typed arrays only. */
export class CanInventory {
  readonly total = TOTAL_CANS;
  readonly state = new Uint8Array(TOTAL_CANS);
  readonly design = new Uint8Array(TOTAL_CANS);
  readonly sizeIdx = new Uint8Array(TOTAL_CANS);
  readonly pos = new Float32Array(TOTAL_CANS * 3);
  readonly rot = new Float32Array(TOTAL_CANS * 4); // quaternion xyzw
  counts = new Int32Array(9);
  /** Number of cans placed in the generated volume (always TOTAL_CANS). */
  placed = 0;
  seed: number;

  constructor(seed = 1337) {
    this.seed = seed;
    this.generate(seed);
  }

  /**
   * Mountain height field (metres). One continuous ring of cans surrounding the
   * shed at the rear/sides of the lot, with a flattened access path at the front.
   * Peak height is exactly MOUNTAIN_HEIGHT (12 m) on the ring crest.
   */
  static heightAt(x: number, z: number): number {
    const cx = 0, cz = -11; // mountain + shed centre (rear of lot)
    const dx = (x - cx) / (LOT_W * 0.62);
    const dz = (z - cz) / (LOT_D * 0.62);
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d >= 1) return 0;
    // Ring profile: crest at d0 -> exact peak, falling to 0 at the outer edge.
    const d0 = 0.42;
    const profile = d < d0
      ? Math.pow(d / d0, 0.7)
      : Math.pow(Math.cos(((d - d0) / (1 - d0)) * Math.PI * 0.5), 1.15);
    let h = MOUNTAIN_HEIGHT * profile;
    // Irregularity, then hard clamp so the maximum is never exceeded.
    h *= 1 + 0.08 * Math.sin(x * 2.3 + z * 1.7) * Math.cos(z * 2.9 - x * 1.3);
    h = Math.min(h, MOUNTAIN_HEIGHT);
    // Corridor from the street to the shed's open front: kept flat and walkable.
    if (Math.abs(x) < 2.4 && z > -8.6) h *= 0.02;
    // Carve the shed footprint: 4x5x3 m shed, cans surround it, never fill it.
    if (Math.abs(x) < 2.4 && z > -13.6 && z < -8.4) h *= 0.04;
    return Math.max(0, h);
  }

  // --- Spatial grid (built once; query cost independent of TOTAL_CANS) ---
  static readonly CELL = 1.5;
  private gw = 0;
  private gh = 0;
  private cellStart = new Int32Array(1);
  private cursor = new Int32Array(1);
  private order = new Int32Array(0);

  private cellOf(i: number): number {
    const gx = Math.min(this.gw - 1, Math.max(0, Math.floor((this.pos[i * 3] + LOT_W / 2) / CanInventory.CELL)));
    const gz = Math.min(this.gh - 1, Math.max(0, Math.floor((this.pos[i * 3 + 2] + LOT_D / 2) / CanInventory.CELL)));
    return gz * this.gw + gx;
  }
  private buildGrid(): void {
    this.gw = Math.ceil(LOT_W / CanInventory.CELL);
    this.gh = Math.ceil(LOT_D / CanInventory.CELL);
    const n = this.gw * this.gh;
    const counts = new Int32Array(n);
    for (let i = 0; i < this.placed; i++) counts[this.cellOf(i)]++;
    const start = new Int32Array(n + 1);
    for (let c = 0; c < n; c++) start[c + 1] = start[c] + counts[c];
    this.cellStart = start;
    this.cursor = start.slice(0, n);
    this.order = new Int32Array(this.placed);
    const fill = start.slice(0, n);
    for (let i = 0; i < this.placed; i++) this.order[fill[this.cellOf(i)]++] = i;
  }
  /** Iterate cells intersecting a circle, nearest-cell-first. */
  private cellsIn(x: number, z: number, radius: number, out: Int32Array): number {
    const c = Math.ceil(radius / CanInventory.CELL);
    const gx0 = Math.max(0, Math.floor((x + LOT_W / 2) / CanInventory.CELL) - c);
    const gx1 = Math.min(this.gw - 1, Math.floor((x + LOT_W / 2) / CanInventory.CELL) + c);
    const gz0 = Math.max(0, Math.floor((z + LOT_D / 2) / CanInventory.CELL) - c);
    const gz1 = Math.min(this.gh - 1, Math.floor((z + LOT_D / 2) / CanInventory.CELL) + c);
    let m = 0;
    for (let gz = gz0; gz <= gz1; gz++) for (let gx = gx0; gx <= gx1; gx++) out[m++] = gz * this.gw + gx;
    return m;
  }
  private cellBuf = new Int32Array(4096);

  /**
   * Nearest WORLD can within radius. Each cell only ever exposes its leading
   * window (CAP entries) so queries stay cheap even with 1,000,000 cans; the
   * window slides forward automatically as those cans are collected/crushed,
   * which mirrors real digging into the pile. No can is ever skipped
   * permanently: the cursor only advances past cans that are no longer WORLD.
   */
  nearest(x: number, y: number, z: number, radius: number): number {
    const CAP = 32;
    const r2 = radius * radius;
    const nc = this.cellsIn(x, z, radius, this.cellBuf);
    let best = -1, bestD = r2;
    for (let ci = 0; ci < nc; ci++) {
      const c = this.cellBuf[ci];
      const end = this.cellStart[c + 1];
      let k = this.cursor[c];
      while (k < end && this.state[this.order[k]] !== CanState.WORLD) k++; // slide past taken cans
      this.cursor[c] = k;
      let seen = 0;
      for (; k < end && seen < CAP; k++) {
        const id = this.order[k];
        if (this.state[id] !== CanState.WORLD) continue;
        seen++;
        const dx = this.pos[id * 3] - x, dy = this.pos[id * 3 + 1] - y, dz = this.pos[id * 3 + 2] - z;
        const d = dx * dx + dy * dy + dz * dz;
        if (d < bestD) { bestD = d; best = id; }
      }
    }
    return best;
  }

  /** Up to `max` WORLD cans within radius (grid-based, bounded work). */
  findNear(x: number, y: number, z: number, radius: number, max: number, _rng?: RNG): number[] {
    const CAP = 12;
    const r2 = radius * radius;
    const out: number[] = [];
    const nc = this.cellsIn(x, z, radius, this.cellBuf);
    for (let ci = 0; ci < nc && out.length < max; ci++) {
      const c = this.cellBuf[ci];
      const end = this.cellStart[c + 1];
      let k = this.cursor[c];
      while (k < end && this.state[this.order[k]] !== CanState.WORLD) k++;
      this.cursor[c] = k;
      let seen = 0;
      for (; k < end && seen < CAP && out.length < max; k++) {
        const id = this.order[k];
        if (this.state[id] !== CanState.WORLD) continue;
        seen++;
        const dx = this.pos[id * 3] - x, dy = this.pos[id * 3 + 1] - y, dz = this.pos[id * 3 + 2] - z;
        if (dx * dx + dy * dy + dz * dz <= r2) out.push(id);
      }
    }
    return out;
  }

  generate(seed: number): void {
    this.seed = seed;
    const rng = new RNG(seed);
    this.state.fill(CanState.WORLD);
    this.counts.fill(0);
    this.counts[CanState.WORLD] = TOTAL_CANS;
    // Rejection-sample positions inside mountain volume (density ~ uniform in volume).
    let placed = 0;
    let guard = 0;
    while (placed < TOTAL_CANS && guard < TOTAL_CANS * 40) {
      guard++;
      const x = rng.range(-LOT_W / 2 + 0.3, LOT_W / 2 - 0.3);
      const z = rng.range(-LOT_D / 2 + 0.3, LOT_D / 2 - 0.3);
      const h = CanInventory.heightAt(x, z);
      if (h <= 0.05) continue;
      const y = rng.next() * h;
      const i = placed;
      this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
      // Random orientation quaternion
      const u = rng.next(), v = rng.next(), w = rng.next();
      const qx = Math.sqrt(1 - u) * Math.sin(2 * Math.PI * v);
      const qy = Math.sqrt(1 - u) * Math.cos(2 * Math.PI * v);
      const qz = Math.sqrt(u) * Math.sin(2 * Math.PI * w);
      const qw = Math.sqrt(u) * Math.cos(2 * Math.PI * w);
      this.rot[i * 4] = qx; this.rot[i * 4 + 1] = qy; this.rot[i * 4 + 2] = qz; this.rot[i * 4 + 3] = qw;
      this.design[i] = Math.floor(rng.next() * CAN_DESIGNS.length) % CAN_DESIGNS.length;
      this.sizeIdx[i] = Math.floor(rng.next() * CAN_SIZES_ML.length) % CAN_SIZES_ML.length;
      placed++;
    }
    if (placed !== TOTAL_CANS) throw new Error(`Mountain generation placed ${placed}, expected ${TOTAL_CANS}`);
    this.placed = placed;
    this.buildGrid();
  }

  getState(id: number): CanState { return this.state[id] as CanState; }
  setState(id: number, s: CanState): void {
    const prev = this.state[id];
    if (prev === s) return;
    this.counts[prev]--; this.counts[s]++; this.state[id] = s;
  }
  /** Move a can; returns false if already in target state (prevents double-count). */
  transition(id: number, to: CanState): boolean {
    if (this.state[id] === to) return false;
    this.setState(id, to); return true;
  }
  remaining(): number { return this.counts[CanState.WORLD] + this.counts[CanState.BAG] + this.counts[CanState.VACUUM_INTAKE] + this.counts[CanState.VACUUM_STORAGE] + this.counts[CanState.HOSE] + this.counts[CanState.HOPPER] + this.counts[CanState.CONVEYOR] + this.counts[CanState.CRUSHER]; }
  crushed(): number { return this.counts[CanState.CRUSHED]; }
  validate(): boolean {
    let sum = 0; for (let i = 0; i < 9; i++) sum += this.counts[i];
    return sum === TOTAL_CANS;
  }
  /** Export crushed bitset (125 KB). */
  exportCrushedBitset(): Uint8Array {
    const bits = new Uint8Array(Math.ceil(TOTAL_CANS / 8));
    for (let i = 0; i < TOTAL_CANS; i++) if (this.state[i] === CanState.CRUSHED) bits[i >> 3] |= 1 << (i & 7);
    return bits;
  }
  importCrushedBitset(bits: Uint8Array): void {
    this.state.fill(CanState.WORLD);
    this.counts.fill(0);
    for (let i = 0; i < TOTAL_CANS; i++) {
      if (bits[i >> 3] & (1 << (i & 7))) this.state[i] = CanState.CRUSHED;
    }
    for (let i = 0; i < TOTAL_CANS; i++) this.counts[this.state[i]]++;
    this.placed = TOTAL_CANS;
    this.buildGrid();
  }
}
