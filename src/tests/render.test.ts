// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { pbr, normalFromAlbedo, roughnessFromAlbedo, aoDecal } from '../world/Materials';
import { Sky } from '../world/Sky';
import { PostFX } from '../world/PostFX';
import { canSkinTexture, mountainTexture, grassTexture, woodTexture } from '../world/Textures';
import * as T from '../world/Textures';

function mockCanvas() {
  const noop = () => undefined;
  (HTMLCanvasElement.prototype as unknown as { getContext: unknown }).getContext = function (type: string) {
    if (type !== '2d') return null;
    return new Proxy({
      canvas: { width: 512, height: 512 },
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      measureText: () => ({ width: 40 }),
      getImageData: (x: number, y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    } as unknown as Record<string, unknown>, { get: (t, k) => (k in t ? (t as Record<string, unknown>)[k as string] : noop) }) as unknown as CanvasRenderingContext2D;
  };
}
// A renderer stub is enough: Sky/PostFX only build GPU objects lazily.
const renderer = { capabilities: { getMaxAnisotropy: () => 8 }, compile: () => undefined, setRenderTarget: () => undefined, render: () => undefined } as unknown as THREE.WebGLRenderer;

beforeAll(mockCanvas);

describe('PBR material pipeline', () => {
  it('albedo textures get derived normal + roughness maps', () => {
    for (const tx of [grassTexture(), woodTexture('#7a5c3e', 6), mountainTexture(), canSkinTexture(), T.concreteTexture(), T.asphaltTexture(), T.roofTexture(), T.corrugatedTexture(), T.sidingTexture('#c9b8a3')]) {
      const m = pbr(tx, { roughness: 0.7 });
      expect(m.normalMap).toBeTruthy();
      expect(m.roughnessMap).toBeTruthy();
      expect(m.normalMap!.colorSpace).toBe(THREE.NoColorSpace);   // data maps must not be sRGB-decoded
      expect(m.roughnessMap!.colorSpace).toBe(THREE.NoColorSpace);
      expect(m.map).toBe(tx);
    }
  });

  it('derived maps are cached per source (no per-mesh regeneration)', () => {
    const tx = grassTexture();
    const a = normalFromAlbedo(tx, 1.5);
    const b = normalFromAlbedo(tx, 1.5);
    expect(a).toBe(b);
    const r1 = roughnessFromAlbedo(tx, 0.7, 0.4);
    expect(roughnessFromAlbedo(tx, 0.7, 0.4)).toBe(r1);
    expect(normalFromAlbedo(tx, 3.0)).not.toBe(a); // different strength → different bake
  });

  it('AO decals are multiply-blended, transparent and never write depth', () => {
    const d = aoDecal(6, 0.5, 1.2);
    const m = d.material as THREE.MeshBasicMaterial;
    expect(m.transparent).toBe(true);
    expect(m.blending).toBe(THREE.MultiplyBlending);
    expect(m.depthWrite).toBe(false);
    expect(d.rotation.x).toBeCloseTo(-Math.PI / 2, 5); // lies on the ground
  });
});

describe('Sky dome', () => {
  it('drives sun/moon, palette and stars from the day fraction', () => {
    const sky = new Sky(renderer);
    sky.update(0.016, 0.5, 0.05, 1); // noon
    expect(sky.sunDir.y).toBeGreaterThan(0.9);
    expect(sky.zenithColor.getHSL({ h: 0, s: 0, l: 0 }).l).toBeGreaterThan(0.2);
    const dayZen = sky.zenithColor.clone();
    const dayHor = sky.horizonColor.clone();

    sky.update(0.016, 0.95, 0.05, 1); // midnight
    expect(sky.sunDir.y).toBeLessThan(-0.5);
    expect(sky.material.uniforms.uStarStrength.value).toBeGreaterThan(0.5);
    expect(sky.material.uniforms.uNight.value).toBeGreaterThan(0.8);
    const nightZen = sky.zenithColor.clone();
    expect(nightZen.getHSL({ h: 0, s: 0, l: 0 }).l).toBeLessThan(dayZen.getHSL({ h: 0, s: 0, l: 0 }).l);
    expect(nightZen.getHex()).not.toBe(dayZen.getHex());
    expect(dayHor.getHex()).not.toBe(nightZen.getHex());
  });

  it('overcast desaturates and clouds dim the horizon glow', () => {
    const sky = new Sky(renderer);
    sky.update(0.016, 0.5, 0, 1);
    const clear = sky.horizonColor.clone();
    sky.update(0.016, 0.5, 1, 1);
    const over = sky.horizonColor.clone();
    const cs = clear.getHSL({ h: 0, s: 0, l: 0 }), os = over.getHSL({ h: 0, s: 0, l: 0 });
    expect(os.s).toBeLessThan(cs.s);
    expect(sky.material.uniforms.uCloud.value).toBe(1);
  });

  it('moon tracks opposite the sun and the PMREM path degrades safely', () => {
    const sky = new Sky({} as unknown as THREE.WebGLRenderer); // no GL context at all
    expect(sky.environment(renderer)).toBeNull();
    const d1 = sky.sunDir.clone(), d2 = sky.moonDir.clone();
    expect(d1.dot(d2)).toBeLessThan(-0.9);
  });
});

describe('Post FX stack', () => {
  it('builds HDR targets + bloom chain and resizes without leaking', () => {
    const fx = new PostFX({ width: 1280, height: 720, bloom: true, scale: 1 });
    const rt = fx.target();
    expect(rt.texture.type).toBe(THREE.HalfFloatType);            // HDR needed for a real bloom + ACES
    expect(rt.width).toBe(1280);
    fx.resize(640, 360, 1);
    expect(fx.target().width).toBe(640);
    expect(fx.target().height).toBe(360);
    let ok = true;
    try { fx.render(renderer, new THREE.Scene(), new THREE.PerspectiveCamera(), { bloom: 0.5, exposure: 1, night: 0.2, wet: 0.5, time: 1 }); } catch { ok = false; }
    expect(ok).toBe(true);
    fx.dispose();
  });

  it('the composite owns tone mapping, grading and the sRGB encode (renderer must stay linear)', () => {
    const fx = new PostFX({ width: 320, height: 240, bloom: true, scale: 1 });
    const mat = (fx as unknown as { compMat: THREE.ShaderMaterial }).compMat;
    expect(mat.fragmentShader).toContain('aces(');        // filmic curve applied in post
    expect(mat.fragmentShader).toContain('lin2srgb(');    // display encode applied in post
    expect(mat.uniforms.uSaturation.value).toBeGreaterThan(1);
    expect(mat.uniforms.uVignette.value).toBeGreaterThan(0);
    expect(mat.uniforms.uGrain.value).toBeGreaterThan(0);
    expect(mat.uniforms.uCA.value).toBeGreaterThan(0);
    // colour management stays on so albedo canvases decode sRGB once, into linear
    expect(THREE.ColorManagement.enabled).toBe(true);
    fx.dispose();
  });
});
