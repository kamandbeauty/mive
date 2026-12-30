import { describe, it, expect } from 'vitest';
import {
  SaveSystem, DEFAULT_SETTINGS, isSaneSave, migrateSave, checksumOf,
  bitsToBase64, base64ToBits, BITS_LEN, type SaveBackend, type SaveData,
} from '../save/SaveSystem';
import { freshEconomy } from '../economy/Economy';
import { TOTAL_CANS } from '../core/Config';
import { t, STR_KEYS } from '../ui/Localization';

function memoryBackend(): SaveBackend & { store: Map<string, unknown> } {
  const store = new Map<string, unknown>();
  return { store, async get(k) { return store.get(k); }, async put(k, v) { store.set(k, structuredClone(v)); } };
}

function makeSave(seed = 1337): SaveData {
  return {
    version: 3, playthroughId: 'p-1', seed,
    crushedBits: new Uint8Array(BITS_LEN),
    bag: [], vacuumStorage: [], hopper: [], conveyor: [], crusherQueue: [],
    economy: freshEconomy(),
    player: { x: 4, y: 1.7, z: 4, yaw: 0.47, pitch: 0 },
    inGameTime: 0.3, weather: 'clear', settings: { ...DEFAULT_SETTINGS },
    completed: false, completionDate: null, previousCompletions: [], checksum: 0,
  };
}

describe('SaveSystem (IndexedDB-equivalent backend)', () => {
  it('round-trips a save and stamps a valid checksum', async () => {
    const sys = new SaveSystem(memoryBackend());
    const d = makeSave();
    d.crushedBits[10] |= 1; d.crushedBits[5000] |= 4;
    expect(await sys.save(d)).toBe(true);
    const loaded = await sys.load();
    expect(loaded).not.toBeNull();
    expect(loaded!.crushedBits[10]).toBe(d.crushedBits[10]);
    expect(loaded!.seed).toBe(1337);
    expect(loaded!.completed).toBe(false);
    expect(sys.recoveredFromBackup).toBe(false);
  });

  it('recovers from the backup when the latest save is corrupted', async () => {
    const be = memoryBackend();
    const sys = new SaveSystem(be);
    const good = makeSave(); good.crushedBits[7] |= 1;
    await sys.save(good);                      // latest = good (backup empty)
    const second = makeSave(); second.crushedBits[7] |= 1; second.crushedBits[9] |= 2;
    await sys.save(second);                    // rotation: backup = good, latest = second
    // corrupt latest in place (bad checksum)
    const latest = structuredClone(be.store.get('latest')) as SaveData;
    latest.crushedBits[123] ^= 0xff;
    be.store.set('latest', latest);
    const loaded = await sys.load();
    expect(loaded).not.toBeNull();
    expect(sys.recoveredFromBackup).toBe(true);
    expect(loaded!.crushedBits[9]).toBe(0);    // rolled back to the known-good backup
    expect(loaded!.crushedBits[7]).toBe(1);
  });

  it('returns null (fresh start) when every save source is corrupt, but keeps settings', async () => {
    const be = memoryBackend();
    const sys = new SaveSystem(be);
    const d = makeSave(); d.settings.language = 'fa'; d.settings.fov = 90;
    await sys.save(d);
    be.store.set('latest', { ...makeSave(), crushedBits: new Uint8Array(3), checksum: 999 });
    be.store.set('backup', null);
    expect(await sys.load()).toBeNull();
    const settings = await sys.loadSettings();
    expect(settings?.language).toBe('fa');     // settings survive progress loss
    expect(settings?.fov).toBe(90);
  });

  it('rejects structurally invalid saves and foreign/future versions', () => {
    expect(isSaneSave(null)).toBe(false);
    expect(isSaneSave({})).toBe(false);
    const wrongLen = makeSave(); wrongLen.crushedBits = new Uint8Array(10);
    expect(isSaneSave(wrongLen)).toBe(false);
    const tampered = makeSave(); tampered.checksum = 12345;
    expect(isSaneSave(tampered)).toBe(false);
    const future = makeSave(); future.version = 99; future.checksum = checksumOf(future.crushedBits, future.seed);
    expect(isSaneSave(future)).toBe(true); // sane, but load() refuses to guess a newer schema
  });

  it('migrates v1 and v2 saves additively without losing crushed cans', () => {
    const v1 = makeSave(); v1.version = 1;
    delete (v1 as unknown as Record<string, unknown>).vacuumStorage;
    delete (v1 as unknown as Record<string, unknown>).previousCompletions;
    v1.settings = { language: 'en' } as never; // partial old settings
    const m = migrateSave(structuredClone(v1));
    expect(m.version).toBe(3);
    expect(Array.isArray(m.vacuumStorage)).toBe(true);
    expect(Array.isArray(m.previousCompletions)).toBe(true);
    expect(m.settings.quality).toBe(DEFAULT_SETTINGS.quality); // missing keys filled in
    expect(m.crushedBits.length).toBe(BITS_LEN);
  });

  it('exports/imports a full-size save (1,000,000-can bitset) without stack overflow', () => {
    const sys = new SaveSystem(memoryBackend());
    const d = makeSave();
    for (let i = 0; i < TOTAL_CANS; i += 3) d.crushedBits[i >> 3] |= 1 << (i & 7);
    const json = sys.exportJson(d);
    expect(json.length).toBeGreaterThan(100000);
    const back = sys.importJson(json);
    expect(back).not.toBeNull();
    expect(back!.crushedBits.length).toBe(BITS_LEN);
    let n = 0;
    for (let i = 0; i < TOTAL_CANS; i++) if (back!.crushedBits[i >> 3] & (1 << (i & 7))) n++;
    expect(n).toBe(Math.ceil(TOTAL_CANS / 3));
    expect(isSaneSave(back)).toBe(true);
  });

  it('base64 helpers round-trip arbitrary bytes', () => {
    const raw = new Uint8Array(5000);
    for (let i = 0; i < raw.length; i++) raw[i] = (i * 37) & 0xff;
    expect(base64ToBits(bitsToBase64(raw))).toEqual(raw);
  });

  it('survives a rejecting backend without throwing (reports failure)', async () => {
    const sys = new SaveSystem({ async get() { throw new Error('quota'); }, async put() { throw new Error('quota'); } });
    expect(await sys.save(makeSave())).toBe(false);
    expect(sys.lastError).toContain('quota');
    expect(await sys.load()).toBeNull();
  });
});

describe('Localization', () => {
  it('every key has both English and Persian text', () => {
    expect(STR_KEYS.length).toBeGreaterThan(30);
    for (const k of STR_KEYS) {
      expect(t(k, 'en')).not.toBe(k);
      expect(t(k, 'fa')).not.toBe(k);
      expect(t(k, 'fa').length).toBeGreaterThan(0);
    }
  });
  it('restart button label is exact in both languages', () => {
    expect(t('restartGame', 'en')).toBe('Restart Game');
    expect(t('restartGame', 'fa')).toBe('شروع مجدد');
  });
});
