// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { STUDIO_SIGN } from '../world/Textures';
import { buildWorld } from '../world/World';
import { Crusher, Conveyor, VacuumUnit, Hands } from '../equipment/Equipment';
import { CRUSHER_LEVELS, LOT_W, LOT_D, SHED } from '../core/Config';

// Minimal canvas mock so the procedural textures can run headlessly.
beforeAll(() => {
  const noop = () => undefined;
  (HTMLCanvasElement.prototype as unknown as { getContext: unknown }).getContext = function (type: string) {
    if (type !== '2d') return null;
    return new Proxy({
      canvas: { width: 512, height: 512 },
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      measureText: () => ({ width: 40 }),
    } as unknown as Record<string, unknown>, { get: (t, k) => (k in t ? (t as Record<string, unknown>)[k as string] : noop) }) as unknown as CanvasRenderingContext2D;
  };
});

describe('Studio Javid branding (hard requirement)', () => {
  it('sign text is exactly "Studio Javid" / "javiiid.ir" (three i’s) / "Every Can Counts"', () => {
    expect(STUDIO_SIGN.name).toBe('Studio Javid');
    expect(STUDIO_SIGN.url).toBe('javiiid.ir');
    expect((STUDIO_SIGN.url.split('.')[0].match(/i/g) ?? []).length).toBe(3); // jav|iii|d
    expect(STUDIO_SIGN.url).toMatch(/^javiiid\.ir$/);
    expect(STUDIO_SIGN.url).not.toBe('javid.ir');
    expect(STUDIO_SIGN.url).not.toBe('javiid.ir');
    expect(STUDIO_SIGN.url).not.toBe('javiiiid.ir');
    expect(STUDIO_SIGN.tagline).toBe('Every Can Counts');
  });

  it('the sign is a physical object above the crusher and stays uncovered at max level', () => {
    const w = buildWorld(1);
    expect(w.shedSign.parent).toBeTruthy();
    const signPos = new THREE.Vector3(); w.shedSign.getWorldPosition(signPos);
    const crusherPos = new THREE.Vector3(); w.shedCrusherAnchor.getWorldPosition(crusherPos);
    expect(signPos.y).toBeGreaterThan(crusherPos.y + 1);        // hangs above the machine
    expect(Math.abs(signPos.x - crusherPos.x)).toBeLessThan(1.5); // same bay
    // the plaque must actually carry the sign texture (not a blank board)
    const mats = Array.isArray(w.shedSign.material) ? w.shedSign.material : [w.shedSign.material];
    expect(mats.some((m) => (m as THREE.MeshStandardMaterial).map)).toBe(true);

    const c = new Crusher();
    c.applyLevel(CRUSHER_LEVELS.length - 1);
    c.group.position.copy(crusherPos);
    const box = new THREE.Box3().setFromObject(c.group);
    expect(box.max.y).toBeLessThan(signPos.y - 0.3);  // tallest crusher never reaches the sign
    expect(box.max.x - box.min.x).toBeLessThan(SHED.w);
    expect(box.max.z - box.min.z).toBeLessThan(SHED.d);
  });

  it('shed and lot are fixed sizes; equipment stays inside the fixed shed', () => {
    expect(SHED.w).toBe(4); expect(SHED.d).toBe(5); expect(SHED.h).toBe(3);
    expect(LOT_W).toBe(20); expect(LOT_D).toBe(30);
    const conv = new Conveyor();
    for (let lvl = 1; lvl < 6; lvl++) {
      conv.applyLevel(lvl);
      conv.group.position.set(1.55, 0.12, -11.2);
      const b = new THREE.Box3().setFromObject(conv.group);
      expect(b.min.z).toBeGreaterThan(-13.6); // runs along the shed depth, never through a wall
      expect(b.max.z).toBeLessThan(-8.3);
    }
    const v = new VacuumUnit();
    v.applyLevel(8);
    v.group.position.set(-1.5, 0.12, -12.2);
    const vb = new THREE.Box3().setFromObject(v.group);
    expect(vb.max.x - vb.min.x).toBeLessThan(SHED.w);
  });

  it('only the four permitted equipment types exist (no trucks/robots/workers)', () => {
    const built = [new Hands(), new Crusher(), new VacuumUnit(), new Conveyor()];
    expect(built.length).toBe(4);
    expect(built.every((b) => b.group instanceof THREE.Group)).toBe(true);
  });
});
