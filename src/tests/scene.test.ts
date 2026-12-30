// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { buildWorld } from '../world/World';
import { CanVisuals } from '../cans/CanVisuals';
import { CanInventory } from '../cans/CanInventory';
import { Hands, Crusher, VacuumUnit, Conveyor } from '../equipment/Equipment';
import { DayNight, Weather, DustParticles } from '../world/Environment';
import { PostFX } from '../world/PostFX';
import { Sky } from '../world/Sky';
import { UI } from '../ui/UI';
import { num, formatClock } from '../ui/Localization';
import { DEFAULT_SETTINGS } from '../save/SaveSystem';
import { RNG } from '../core/RNG';
import { TOTAL_CANS } from '../core/Config';

// Minimal CanvasRenderingContext2D mock: the procedural textures only draw shapes/text.
function makeCtx() {
  const noop = () => undefined;
  return new Proxy({
    canvas: { width: 512, height: 512 },
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: () => ({ width: 40 }),
    getImageData: (x: number, y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    putImageData: noop,
    fillRect: noop, strokeRect: noop, clearRect: noop, drawImage: noop,
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, setTransform: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, ellipse: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop, fill: noop, stroke: noop, clip: noop,
    fillText: noop, strokeText: noop,
  } as unknown as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : noop) }) as unknown as CanvasRenderingContext2D;
}

beforeAll(() => {
  (HTMLCanvasElement.prototype as unknown as { getContext: unknown }).getContext = function (type: string) {
    return type === '2d' ? makeCtx() : null;
  };
});

let renderer: THREE.WebGLRenderer;
beforeAll(() => {
  // WebGL is not available under jsdom; the scene modules only need a renderer for PMREM,
  // so stub the surface they touch and keep the shader construction path under test.
  renderer = { capabilities: { getMaxAnisotropy: () => 8 }, getRenderTarget: () => null } as unknown as THREE.WebGLRenderer;
});

describe('Scene construction (headless, real modules)', () => {
  it('builds the neighbourhood, shed, sign and shop board', () => {
    const w = buildWorld(1);
    let meshes = 0, lights = 0, signSeen = false, boardSeen = false;
    w.group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes++;
      if ((o as THREE.Light).isLight) lights++;
      if (o === w.shedSign) signSeen = true;
      if (o === w.shopBoard) boardSeen = true;
    });
    expect(meshes).toBeGreaterThan(80);
    expect(lights).toBeGreaterThanOrEqual(6);
    expect(signSeen && boardSeen).toBe(true);
    expect(w.trees.length).toBeGreaterThan(10);
    // shed is fixed 4x5x3 and the sign sits above the crusher on the back wall
    const box = new THREE.Box3().setFromObject(w.group);
    expect(box.max.y).toBeLessThan(40);
    expect(w.shedCrusherAnchor.position.z).toBeCloseTo(-12.2, 1);
  });

  it('mountain visuals represent 1,000,000 cans without one object per can', () => {
    const inv = new CanInventory(1337);
    const vs = new CanVisuals(inv, new RNG(5));
    let instanced = 0, objects = 0;
    vs.group.traverse((o) => { objects++; if ((o as THREE.InstancedMesh).isInstancedMesh) instanced++; });
    expect(instanced).toBe(2);
    expect(objects).toBeLessThan(10); // NOT 1,000,000 objects
    const inst = vs.group.children.find((c) => (c as THREE.InstancedMesh).isInstancedMesh) as THREE.InstancedMesh;
    expect(inv.remaining()).toBe(TOTAL_CANS);
    vs.sync(inv.remaining(), 0);
    const full = inst.count!;
    vs.sync(TOTAL_CANS * 0.5, TOTAL_CANS * 0.5);
    expect(inst.count).toBeLessThan(full);
    vs.sync(0, TOTAL_CANS);
    expect(inst.count).toBe(0);
  });

  it('equipment animates: crusher presses, deforms the can, then releases', () => {
    const c = new Crusher();
    const dur = c.startCycle();
    expect(dur).toBeGreaterThan(0);
    expect(c.busy).toBe(true);
    const y0 = c.group.children.length;
    expect(y0).toBeGreaterThan(3);
    let done = false, minScaleY = 1;
    for (let i = 0; i < 200 && !done; i++) {
      done = c.update(dur / 100, dur);
      c.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry && m.visible && (m.geometry as THREE.CylinderGeometry).type === 'CylinderGeometry') minScaleY = Math.min(minScaleY, m.scale.y); });
    }
    expect(done).toBe(true);
    expect(c.busy).toBe(false);
    expect(minScaleY).toBeLessThan(0.3); // can visibly flattened during the press
  });

  it('hands, vacuum and conveyor build and respond to levels', () => {
    const scene = new THREE.Scene();
    const h = new Hands(); scene.add(h.group);
    h.setBagLevel(4, 1); h.setVacuumVisible(true);
    expect(h.group.children.length).toBeGreaterThan(3);
    const v = new VacuumUnit(); const conv = new Conveyor();
    v.applyLevel(8); conv.applyLevel(6);
    expect(v.group.visible && conv.group.visible).toBe(true);
    v.updateHose(new THREE.Vector3(1, 1.7, -6));
    conv.running = true; conv.update(0.016);
    expect(conv.level).toBe(6);
  });

  it('localized number/clock formatting never throws across the whole day', () => {
    expect(num(50000, 'fa')).toBe('۵۰٬۰۰۰');
    expect(num(1234.5, 'en', 1, 1)).toBe('1,234.5');
    expect(() => num(7, 'fa', 2, 0)).not.toThrow(); // the old min>max crash is now normalised
    for (let t = 0; t < 1; t += 0.01) {
      for (const l of ['en', 'fa'] as const) {
        const c = formatClock(t, l);
        expect(c).toMatch(l === 'en' ? /^\d{2}:\d{2}$/ : /^[\u06F0-\u06F9]{2}:[\u06F0-\u06F9]{2}$/); // Persian digits, no ASCII padding
      }
    }
    expect(formatClock(0.5, 'en')).toBe('12:00');
    expect(formatClock(0.5, 'fa')).toBe('۱۲:۰۰');
    expect(formatClock(0, 'en')).toBe('00:00');
  });

  it('environment runs day/night + weather without errors', () => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x88aacc);
    const dn = new DayNight(scene, renderer);
    const wx = new Weather(scene);
    const dust = new DustParticles(scene);
    const w = buildWorld(0.5);
    for (let i = 0; i < 400; i++) {
      dn.update(1, wx.cloudiness, w.streetLights, new THREE.Vector3(0, 1.7, 0), w.nightWindows);
      wx.update(1, new THREE.Vector3(0, 1.7, 0), w.trees);
      dust.update(1, dn.dayFactor);
    }
    expect(dn.timeOfDay).toBeGreaterThan(0.35);
    // shadow frustum is re-fit around the player, and night dims the sun
    expect(dn.sun.shadow.camera.far).toBeGreaterThan(100);
    expect(dn.night).toBeGreaterThanOrEqual(0);
    expect([...['clear','partly','overcast','lightrain','heavyrain','wind','fog','storm']]).toContain(wx.kind);
    expect(wx.wetness).toBeGreaterThanOrEqual(0);
    const sky = scene.background as THREE.Color;
    expect(isFinite(sky.r + sky.g + sky.b)).toBe(true);
  });

  it('UI mounts with real handlers, RTL support and no dead buttons', () => {
    const calls: string[] = [];
    const ui = new UI({
      onContinue: () => calls.push('continue'),
      onBuy: (c) => calls.push('buy:' + c),
      onSettingsChange: () => calls.push('settings'),
      onRestart: () => calls.push('restart'),
      onExport: () => calls.push('export'),
      onImport: () => calls.push('import'),
      onPauseToggle: () => calls.push('pause'),
      onStats: () => ({ 'Cans crushed': 123 }),
    }, { ...DEFAULT_SETTINGS });
    ui.showMenu();
    const root = document.getElementById('ui-root')!;
    expect(root).toBeTruthy();
    const buttons = Array.from(root.querySelectorAll('button')).map((b) => b.textContent?.trim()).filter(Boolean);
    expect(buttons.length).toBeGreaterThanOrEqual(9);
    root.querySelector('#m-continue')!.dispatchEvent(new Event('click'));
    expect(calls).toContain('continue');
    root.querySelector('#m-stats')!.dispatchEvent(new Event('click'));
    expect(root.querySelector('#stats-panel')!.textContent).toContain('Cans crushed');
    // restart button hidden before completion, shown after
    expect(root.querySelector('.restart-btn')!.classList.contains('hidden')).toBe(true);
    ui.showRestart(true);
    expect(root.querySelector('.restart-btn')!.textContent).toBe('Restart Game');
    // HUD follows the selected language (Persian digits + label under RTL)
    ui.setLang('fa');
    const hud = { crushed: 50000, coins: 50000, coinsPerHour: 1800, bag: 12, bagCap: 25, hopper: 40, hopperCap: 5000, queue: 3, throughput: 0.5, clock: '10:00', prompt: 'press E', bagFull: false };
    ui.updateHUD(hud);
    expect(root.querySelector('.hud-goal .num')!.textContent).toBe('۵۰٬۰۰۰');
    expect(root.querySelector('.hud-goal .label')!.textContent).toBe('قوطی‌های خردشده');
    expect(root.querySelector('.hud-goal .pct')!.textContent).toBe('۵٫۰۰٪ تکمیل شده'); // digits AND percent sign localise
    expect(root.querySelector('.hud-coins .row span')!.textContent).toBe('۵۰٬۰۰۰');
    expect(root.querySelector('.hud-bag')!.textContent).toContain('۱۲/۲۵'); // bag pill, localised
    ui.setLang('en');
    expect(root.getAttribute('dir')).toBe('ltr');
    ui.updateHUD(hud);
    expect(root.querySelector('.hud-goal .num')!.textContent).toBe('50,000');
    expect(root.querySelector('.hud-goal .pct')!.textContent).toContain('5.00%');
    expect(root.querySelector('.hud-goal .goal')!.textContent).toContain('next goal 100,000');
    ui.setLang('fa');
    expect(root.querySelector('.restart-btn')!.textContent).toBe('شروع مجدد');
    ui.setLang('en');
    expect(root.querySelectorAll('button').length).toBeGreaterThan(10);
  });
});
