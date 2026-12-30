import * as THREE from 'three';

/**
 * Minimal HDR post stack (no addons, fully offline):
 * scene → half-float RT → bright-pass + separable blur (bloom) → ACES + grading +
 * vignette + film grain + slight chromatic aberration → canvas.
 * All tone mapping lives here, so the renderer itself is set to NoToneMapping.
 */

const FS_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const BRIGHT_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tSrc;
  uniform float uThreshold;
  uniform float uKnee;
  void main() {
    vec3 c = texture2D(tSrc, vUv).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float soft = smoothstep(uThreshold, uThreshold + uKnee, l);
    gl_FragColor = vec4(c * soft, 1.0);
  }
`;

const BLUR_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tSrc;
  uniform vec2 uDir;      // texel-sized direction
  void main() {
    // 9-tap gaussian
    vec3 s = texture2D(tSrc, vUv).rgb * 0.2270270270;
    s += (texture2D(tSrc, vUv + uDir * 1.3846153846).rgb + texture2D(tSrc, vUv - uDir * 1.3846153846).rgb) * 0.3162162162;
    s += (texture2D(tSrc, vUv + uDir * 3.2307692308).rgb + texture2D(tSrc, vUv - uDir * 3.2307692308).rgb) * 0.0702702703;
    gl_FragColor = vec4(s, 1.0);
  }
`;

const COMPOSITE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform float uBloom;
  uniform float uExposure;
  uniform float uContrast;
  uniform float uSaturation;
  uniform float uVignette;
  uniform float uGrain;
  uniform float uTime;
  uniform float uCA;          // chromatic aberration amount
  uniform vec3 uTint;         // colour grade multiplier (warm/cool)
  uniform float uNight;       // 0..1 — grades the night blue and lifts shadows slightly
  uniform float uWet;         // 0..1 — dampens dust haze, deepens blacks

  vec3 aces(vec3 x) {
    const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }
  vec3 lin2srgb(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    vec2 uv = vUv;
    vec2 d = uv - 0.5;
    float r2 = dot(d, d);

    // chromatic aberration grows toward the frame edge
    vec3 col;
    if (uCA > 0.0) {
      vec2 off = d * uCA * r2 * 2.0;
      col.r = texture2D(tScene, uv + off).r;
      col.g = texture2D(tScene, uv).g;
      col.b = texture2D(tScene, uv - off).b;
    } else {
      col = texture2D(tScene, uv).rgb;
    }

    col += texture2D(tBloom, uv).rgb * uBloom;
    col *= uExposure;

    // grade: cool blue night, warm daylight
    vec3 grade = mix(uTint, uTint * vec3(0.82, 0.90, 1.15), uNight * 0.55);
    col *= grade;

    col = aces(col);

    // contrast + saturation in display space
    col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(l), col, uSaturation);

    // vignette (soft, slightly stronger when wet for a moodier read)
    float vig = 1.0 - uVignette * smoothstep(0.25, 0.95, r2 * 2.0);
    col *= vig;

    // film grain
    col += (hash(uv * vec2(1024.0, 768.0) + fract(uTime) * 91.7) - 0.5) * uGrain;

    gl_FragColor = vec4(lin2srgb(clamp(col, 0.0, 1.0)), 1.0);
  }
`;

export interface PostFXOptions {
  width: number; height: number;
  bloom: boolean;
  scale: number; // render resolution multiplier
}

export class PostFX {
  private sceneRT: THREE.WebGLRenderTarget;
  private bloomA: THREE.WebGLRenderTarget;
  private bloomB: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private brightMat: THREE.ShaderMaterial;
  private blurMat: THREE.ShaderMaterial;
  private compMat: THREE.ShaderMaterial;
  bloom = true;
  scale = 1;

  constructor(opts: PostFXOptions) {
    const w = Math.max(2, Math.floor(opts.width * opts.scale));
    const h = Math.max(2, Math.floor(opts.height * opts.scale));
    const hdr = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: true, stencilBuffer: false };
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, hdr);
    this.sceneRT.texture.generateMipmaps = false;
    const bw = Math.max(2, Math.floor(w / 2)), bh = Math.max(2, Math.floor(h / 2));
    this.bloomA = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false, colorSpace: THREE.LinearSRGBColorSpace });
    this.bloomB = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false, colorSpace: THREE.LinearSRGBColorSpace });
    for (const t of [this.bloomA, this.bloomB]) { t.texture.minFilter = THREE.LinearFilter; t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false; }

    this.brightMat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: BRIGHT_FRAG, depthTest: false, depthWrite: false,
      uniforms: { tSrc: { value: null }, uThreshold: { value: 1.05 }, uKnee: { value: 0.6 } } });
    this.blurMat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: BLUR_FRAG, depthTest: false, depthWrite: false,
      uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2(1 / bw, 0) } } });
    this.compMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: COMPOSITE_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tBloom: { value: this.bloomA.texture },
        uBloom: { value: 0.34 }, uExposure: { value: 0.95 }, uContrast: { value: 1.035 },
        uSaturation: { value: 1.07 }, uVignette: { value: 0.22 }, uGrain: { value: 0.010 },
        uTime: { value: 0 }, uCA: { value: 0.012 }, uTint: { value: new THREE.Color(1, 1, 1) },
        uNight: { value: 0 }, uWet: { value: 0 },
      },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.bloom = opts.bloom;
    this.scale = opts.scale;
  }

  resize(w: number, h: number, scale: number): void {
    this.scale = scale;
    const rw = Math.max(2, Math.floor(w * scale)), rh = Math.max(2, Math.floor(h * scale));
    this.sceneRT.setSize(rw, rh);
    this.bloomA.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
    this.bloomB.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
  }

  target(): THREE.WebGLRenderTarget { return this.sceneRT; }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, p: {
    bloom: number; exposure: number; night: number; wet: number; time: number; contrast?: number; saturation?: number; vignette?: number; grain?: number;
  }): void {
    const u = this.compMat.uniforms;
    u.uNight.value = p.night;
    u.uWet.value = p.wet;
    u.uTime.value = p.time;
    u.uExposure.value = p.exposure;
    u.uTint.value.setRGB(1.01, 1.0, 0.995);
    u.uContrast.value = p.contrast ?? 1.07;
    u.uSaturation.value = p.saturation ?? 1.14;
    u.uVignette.value = p.vignette ?? 0.32;
    u.uGrain.value = p.grain ?? (p.night > 0.5 ? 0.026 : 0.016);

    if (this.bloom) {
      const bw = this.bloomA.width, bh = this.bloomA.height;
      // bright pass
      this.quad.material = this.brightMat;
      this.brightMat.uniforms.tSrc.value = this.sceneRT.texture;
      this.brightMat.uniforms.uThreshold.value = 1.35 - p.night * 0.5; // only real highlights glow
      renderer.setRenderTarget(this.bloomA);
      renderer.render(this.quadScene, this.quadCam);
      // two blur iterations (H/V), ping-pong
      this.quad.material = this.blurMat;
      for (let i = 0; i < 2; i++) {
        const rad = 1 + i * 1.6;
        this.blurMat.uniforms.tSrc.value = this.bloomA.texture;
        this.blurMat.uniforms.uDir.value.set(rad / bw, 0);
        renderer.setRenderTarget(this.bloomB);
        renderer.render(this.quadScene, this.quadCam);
        this.blurMat.uniforms.tSrc.value = this.bloomB.texture;
        this.blurMat.uniforms.uDir.value.set(0, rad / bh);
        renderer.setRenderTarget(this.bloomA);
        renderer.render(this.quadScene, this.quadCam);
      }
      u.uBloom.value = Math.min(p.bloom, 0.45);
    } else {
      u.uBloom.value = 0;
    }
    this.quad.material = this.compMat;
    renderer.setRenderTarget(null);
    renderer.render(this.quadScene, this.quadCam);
  }

  dispose(): void {
    this.sceneRT.dispose(); this.bloomA.dispose(); this.bloomB.dispose();
    this.brightMat.dispose(); this.blurMat.dispose(); this.compMat.dispose();
    this.quad.geometry.dispose();
  }
}
