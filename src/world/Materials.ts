import * as THREE from 'three';

/**
 * Procedural PBR helpers: derive tangent-space normal maps and roughness maps from the
 * albedo canvases, so every surface gets relief + specular variation without shipping
 * a single image file. Results are cached per source texture.
 */

type Src = { image?: HTMLCanvasElement | ImageData; width?: number; height?: number };

const normalCache = new Map<string, THREE.Texture>();
const roughCache = new Map<string, THREE.Texture>();

function pixels(map: THREE.Texture): { d: Uint8ClampedArray; w: number; h: number } | null {
  const img = map.image as (HTMLCanvasElement & { getContext?: unknown }) | null;
  if (!img) return null;
  const w = (img as HTMLCanvasElement).width || (img as Src & { width: number }).width || 0;
  const h = (img as HTMLCanvasElement).height || 0;
  if (!w || !h) return null;
  try {
    if (typeof (img as HTMLCanvasElement).getContext === 'function') {
      const ctx = (img as HTMLCanvasElement).getContext('2d');
      if (!ctx) return null;
      const d = ctx.getImageData(0, 0, w, h).data;
      if (!d || d.length < 4) return null;
      return { d, w, h };
    }
  } catch { /* jsdom canvas mock: fall through to flat maps */ }
  return null;
}

function luminance(d: Uint8ClampedArray, i: number): number {
  return (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
}

/** Sobel height→normal. `strength` controls bump depth. */
export function normalFromAlbedo(map: THREE.Texture, strength = 1.4, res = 256, key = ''): THREE.Texture {
  const ck = (map.uuid || key) + '|n|' + strength + '|' + res;
  const hit = normalCache.get(ck);
  if (hit) return hit;
  const src = pixels(map);
  const out = new THREE.DataTexture(new Uint8Array(res * res * 4), res, res, THREE.RGBAFormat);
  if (src) {
    const { d, w, h } = src;
    const gray = new Float32Array(res * res);
    for (let y = 0; y < res; y++) {
      for (let x = 0; x < res; x++) {
        const sx = Math.floor((x / res) * w), sy = Math.floor((y / res) * h);
        gray[y * res + x] = luminance(d, (sy * w + sx) * 4);
      }
    }
    const o = out.image.data as unknown as Uint8Array;
    for (let y = 0; y < res; y++) {
      for (let x = 0; x < res; x++) {
        const xl = gray[y * res + ((x - 1 + res) % res)], xr = gray[y * res + ((x + 1) % res)];
        const yu = gray[((y - 1 + res) % res) * res + x], yd = gray[((y + 1) % res) * res + x];
        const nx = (xl - xr) * strength;
        const ny = (yu - yd) * strength;
        const nz = 1.0;
        const len = Math.hypot(nx, ny, nz) || 1;
        const i = (y * res + x) * 4;
        o[i] = ((nx / len) * 0.5 + 0.5) * 255;
        o[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
        o[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
        o[i + 3] = 255;
      }
    }
  } else {
    const o = out.image.data as unknown as Uint8Array;
    for (let i = 0; i < o.length; i += 4) { o[i] = 128; o[i + 1] = 128; o[i + 2] = 255; o[i + 3] = 255; }
  }
  // Trilinear + mipmaps: nearest-filtered 256px bump maps alias into fireflies under a bright sun.
  out.wrapS = out.wrapT = THREE.RepeatWrapping;
  out.colorSpace = THREE.NoColorSpace;
  out.minFilter = THREE.LinearMipmapLinearFilter;
  out.magFilter = THREE.LinearFilter;
  out.generateMipmaps = true;
  out.anisotropy = 8; // grazing-view aliasing was the speckle on lawns and pavement
  out.needsUpdate = true;
  normalCache.set(ck, out);
  return out;
}

/** Roughness from albedo contrast + a fine speckle, centred on `base`. */
export function roughnessFromAlbedo(map: THREE.Texture, base = 0.72, variance = 0.35, res = 128, key = ''): THREE.Texture {
  const ck = (map.uuid || key) + '|r|' + base + '|' + variance + '|' + res;
  const hit = roughCache.get(ck);
  if (hit) return hit;
  const out = new THREE.DataTexture(new Uint8Array(res * res * 4), res, res, THREE.RGBAFormat);
  const o = out.image.data as unknown as Uint8Array;
  const src = pixels(map);
  for (let y = 0; y < res; y++) {
    for (let x = 0; x < res; x++) {
      let l = 0.5;
      if (src) {
        const sx = Math.floor((x / res) * src.w), sy = Math.floor((y / res) * src.h);
        l = luminance(src.d, (sy * src.w + sx) * 4);
      }
      // local contrast → rougher where the surface is busy; speckle breaks up flatness
      let contrast = 0;
      if (src) {
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = (x + ox + res) % res, ny = (y + oy + res) % res;
          const sx = Math.floor((nx / res) * src.w), sy = Math.floor((ny / res) * src.h);
          contrast += Math.abs(l - luminance(src.d, (sy * src.w + sx) * 4));
        }
      }
      const r = base + (l - 0.5) * variance * 0.6 + contrast * variance - (((x * 7 + y * 13) % 17) / 17 - 0.5) * variance * 0.25;
      const v = Math.max(0, Math.min(1, r)) * 255;
      const i = (y * res + x) * 4;
      o[i] = v; o[i + 1] = v; o[i + 2] = v; o[i + 3] = 255;
    }
  }
  out.wrapS = out.wrapT = THREE.RepeatWrapping;
  out.colorSpace = THREE.NoColorSpace;
  out.minFilter = THREE.LinearMipmapLinearFilter;
  out.magFilter = THREE.LinearFilter;
  out.generateMipmaps = true;
  out.anisotropy = 8;
  out.needsUpdate = true;
  roughCache.set(ck, out);
  return out;
}

export interface PBR {
  roughness?: number; metalness?: number; normalStrength?: number; envMapIntensity?: number;
  roughBase?: number; roughVar?: number; flatShading?: boolean; emissive?: number; emissiveColor?: number;
  /** Multiplied against the albedo map — lifts a texture that baked out too dark. */
  tint?: number;
}

/** Standard material built from an albedo texture with derived normal + roughness maps. */
export function pbr(map: THREE.Texture | null, opts: PBR = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    map: map ?? undefined,
    color: new THREE.Color(opts.tint ?? 0xffffff),
    roughness: opts.roughness ?? 0.8,
    metalness: opts.metalness ?? 0,
    envMapIntensity: opts.envMapIntensity ?? 1,
    flatShading: opts.flatShading ?? false,
    emissive: new THREE.Color(opts.emissiveColor ?? 0x000000),
    emissiveIntensity: opts.emissive ?? 1,
  });
  if (map) {
    // grazing views of the pavement and the pile were aliasing into coloured speckle
    map.anisotropy = 8;
    m.normalMap = normalFromAlbedo(map, opts.normalStrength ?? 1.6);
    m.normalScale = new THREE.Vector2(1, 1);
    m.roughnessMap = roughnessFromAlbedo(map, opts.roughBase ?? 0.7, opts.roughVar ?? 0.4);
  }
  return m;
}

/** Soft ambient-occlusion decal (grounds objects so they don't look floating). */
export function aoDecal(size: number, opacity = 0.55, aspect = 1): THREE.Mesh {
  const res = 128;
  const data = new Uint8Array(res * res * 4);
  for (let y = 0; y < res; y++) {
    for (let x = 0; x < res; x++) {
      const dx = (x / res - 0.5) * 2 * aspect, dy = (y / res - 0.5) * 2;
      const r = Math.min(1, Math.hypot(dx, dy));
      const a = Math.pow(1 - r, 1.6) * 255;
      const i = (y * res + x) * 4;
      data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; data[i + 3] = a;
    }
  }
  const t = new THREE.DataTexture(data, res, res, THREE.RGBAFormat);
  t.needsUpdate = true;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size * aspect, size),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity, depthWrite: false, blending: THREE.MultiplyBlending }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 2;
  return mesh;
}
