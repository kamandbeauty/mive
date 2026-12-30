import { SAVE_SCHEMA_VERSION, TOTAL_CANS } from '../core/Config';
import type { EconomyState } from '../economy/Economy';

export interface Settings {
  quality: 'low' | 'medium' | 'high' | 'ultra' | 'cinematic';
  renderScale: number; shadowQuality: number; shadowDistance: number;
  textureQuality: number; reflectionQuality: number; ao: boolean;
  particleDensity: number; vegetationDensity: number; physicsQuality: number;
  drawDistance: number; antialias: boolean; volumetric: boolean;
  frameLimit: number; fov: number; cameraShake: number; headBob: number;
  sensitivity: number; masterVol: number; musicVol: number; envVol: number;
  equipVol: number; interactVol: number; language: 'en' | 'fa';
  touchSize: number; touchOpacity: number; touchSensitivity: number;
}

export const DEFAULT_SETTINGS: Settings = {
  quality: 'high', renderScale: 1, shadowQuality: 2, shadowDistance: 120,
  textureQuality: 1, reflectionQuality: 1, ao: true, particleDensity: 1,
  vegetationDensity: 1, physicsQuality: 1, drawDistance: 220, antialias: true,
  volumetric: true, frameLimit: 60, fov: 75, cameraShake: 0.5, headBob: 0.6,
  sensitivity: 1, masterVol: 0.8, musicVol: 0.4, envVol: 0.8, equipVol: 0.9,
  interactVol: 0.9, language: 'en', touchSize: 1, touchOpacity: 0.85, touchSensitivity: 1,
};

export interface SaveData {
  version: number; playthroughId: string; seed: number;
  crushedBits: Uint8Array;
  bag: number[]; vacuumStorage: number[]; hopper: number[]; conveyor: number[]; crusherQueue: number[];
  economy: EconomyState;
  player: { x: number; y: number; z: number; yaw: number; pitch: number };
  inGameTime: number; weather: string; settings: Settings;
  completed: boolean; completionDate: string | null;
  previousCompletions: { date: string; playtimeSec: number }[];
  checksum: number;
}

export const BITS_LEN = Math.ceil(TOTAL_CANS / 8);

/** Integrity hash over the authoritative crushed bitset (+seed). */
export function checksumOf(bits: Uint8Array, seed: number): number {
  // FNV-1a over EVERY byte: a single flipped bit anywhere must invalidate the save.
  let h = (seed ^ 0x811c9dc5) >>> 0;
  for (let i = 0; i < bits.length; i++) h = (Math.imul(h ^ bits[i], 0x01000193)) >>> 0;
  return h;
}

/** Is this a structurally valid, uncorrupted save? */
export function isSaneSave(d: unknown): d is SaveData {
  if (!d || typeof d !== 'object') return false;
  const s = d as SaveData;
  if (!(s.crushedBits instanceof Uint8Array) || s.crushedBits.length !== BITS_LEN) return false;
  if (typeof s.seed !== 'number' || typeof s.version !== 'number') return false;
  if (!Array.isArray(s.bag) || !Array.isArray(s.hopper) || !Array.isArray(s.crusherQueue)) return false;
  if (!s.economy || typeof s.economy.coins !== 'number') return false;
  if (checksumOf(s.crushedBits, s.seed) !== s.checksum) return false; // corrupted
  return true;
}

/** Additive schema migration v1 → v2 → v3. Never discards progress. */
export function migrateSave(d: SaveData): SaveData {
  if (d.version < 2) {
    d.previousCompletions = d.previousCompletions ?? [];
    d.vacuumStorage = d.vacuumStorage ?? [];
    d.version = 2;
  }
  if (d.version < 3) {
    d.settings = { ...DEFAULT_SETTINGS, ...d.settings };
    d.version = 3;
  }
  return d;
}

/** Base64 for large byte arrays (chunked — spread would blow the stack at 125 KB). */
export function bitsToBase64(bits: Uint8Array): string {
  let bin = '';
  const CH = 8192;
  for (let i = 0; i < bits.length; i += CH) {
    bin += String.fromCharCode.apply(null, Array.from(bits.subarray(i, i + CH)) as unknown as number[]);
  }
  if (typeof btoa === 'function') return btoa(bin);
  const B = (globalThis as unknown as { Buffer?: { from(b: string, enc: string): { toString(e: string): string } } }).Buffer;
  return B ? B.from(bin, 'binary').toString('base64') : bin;
}
export function base64ToBits(b64: string): Uint8Array {
  let bin: string;
  if (typeof atob === 'function') bin = atob(b64);
  else {
    const B = (globalThis as unknown as { Buffer?: { from(b: string, enc: string): { toString(e: string): string } } }).Buffer;
    bin = B ? B.from(b64, 'base64').toString('binary') : b64;
  }
  const bits = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bits[i] = bin.charCodeAt(i);
  return bits;
}

/** Storage backend abstraction so the logic is testable; IndexedDB is the real one. */
export interface SaveBackend {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<void>;
}

const DB_NAME = 'one-million-cans';
const STORE = 'saves';

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

export function indexedDBBackend(): SaveBackend {
  return {
    async get(key) {
      const db = await openDb();
      return new Promise((res, rej) => {
        const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
        req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error);
      });
    },
    async put(key, value) {
      const db = await openDb();
      return new Promise((res, rej) => {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
      });
    },
  };
}

/** localStorage fallback (only used when IndexedDB is unavailable, e.g. some private modes). */
export function localStorageBackend(): SaveBackend {
  return {
    async get(key) {
      const raw = localStorage.getItem(`omc:${key}`);
      if (!raw) return undefined;
      const o = JSON.parse(raw) as Record<string, unknown>;
      return { ...o, crushedBits: base64ToBits(String(o.crushedBits)) } as SaveData;
    },
    async put(key, value) {
      const d = value as SaveData;
      const rec: Record<string, unknown> = { ...d };
      if (d.crushedBits) rec.crushedBits = bitsToBase64(d.crushedBits);
      localStorage.setItem(`omc:${key}`, JSON.stringify(rec));
    },
  };
}

export class SaveSystem {
  private backend: SaveBackend;
  private saving = false;
  private queued: SaveData | null = null;
  lastSavedAt = 0;
  lastError: string | null = null;
  recoveredFromBackup = false;
  /** Keys: 'latest' (current), 'backup' (previous known-good), 'settings' (survives wipe). */
  constructor(backend?: SaveBackend) {
    this.backend = backend ?? (typeof indexedDB !== 'undefined' ? indexedDBBackend() : localStorageBackend());
  }

  async save(data: SaveData): Promise<boolean> {
    if (this.saving) { this.queued = data; return true; }
    this.saving = true;
    try {
      data.version = SAVE_SCHEMA_VERSION;
      data.checksum = checksumOf(data.crushedBits, data.seed);
      // rotate: the previously validated save becomes the backup before we overwrite latest
      const prev = await this.backend.get('latest');
      if (isSaneSave(prev)) await this.backend.put('backup', prev);
      await this.backend.put('latest', data);
      await this.backend.put('settings', data.settings); // settings survive even if progress is lost
      this.lastSavedAt = Date.now();
      this.lastError = null;
      return true;
    } catch (e) {
      this.lastError = String(e);
      return false;
    } finally {
      this.saving = false;
      if (this.queued) { const q = this.queued; this.queued = null; void this.save(q); }
    }
  }

  async load(): Promise<SaveData | null> {
    this.recoveredFromBackup = false;
    for (const [key, isBackup] of [['latest', false], ['backup', true]] as const) {
      try {
        const d = await this.backend.get(key);
        if (!d) continue;
        if (!isSaneSave(d)) continue; // corrupted → fall through to backup
        if (d.version > SAVE_SCHEMA_VERSION) continue; // newer build → do not guess
        if (isBackup) this.recoveredFromBackup = true;
        return migrateSave(d);
      } catch { /* try next source */ }
    }
    return null;
  }

  /** Settings load independently of progress (survives a corrupted/reset save). */
  async loadSettings(): Promise<Settings | null> {
    try {
      const s = await this.backend.get('settings');
      return s ? { ...DEFAULT_SETTINGS, ...(s as Settings) } : null;
    } catch { return null; }
  }

  /** Exports a self-validating file: the checksum is (re)stamped on the way out. */
  exportJson(data: SaveData): string {
    const out: Record<string, unknown> = { ...data };
    out.checksum = checksumOf(data.crushedBits, data.seed);
    out.crushedBits = bitsToBase64(data.crushedBits);
    return JSON.stringify(out);
  }

  importJson(json: string): SaveData | null {
    try {
      const raw = JSON.parse(json) as SaveData & { crushedBits: string };
      const d = { ...raw, crushedBits: base64ToBits(raw.crushedBits) } as SaveData;
      if (!isSaneSave(d)) return null;
      return migrateSave(d);
    } catch { return null; }
  }

  async requestPersistence(): Promise<boolean> {
    try { return await navigator.storage?.persist?.() ?? false; } catch { return false; }
  }
}
