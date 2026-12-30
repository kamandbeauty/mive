import * as THREE from 'three';

/**
 * Procedural sky dome: physically-motivated gradient + sun disc with bloom-friendly
 * intensity, moon, twinkling stars and FBM cloud layer with weather control.
 * Also produces a prefiltered environment map (IBL) so aluminium cans reflect the sky.
 */

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunColor;
  uniform float uSunUp;       // -1..1 elevation
  uniform float uCloud;       // 0..1
  uniform float uNight;       // 0..1
  uniform float uTime;
  uniform float uStarStrength;
  uniform float uExposure;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float up = dir.y;

    // --- atmosphere gradient ---
    float h = clamp(up * 0.5 + 0.5, 0.0, 1.0);
    vec3 sky = mix(uHorizon, uZenith, pow(max(up, 0.0), 0.55));
    sky = mix(uGround, sky, smoothstep(-0.06, 0.04, up));

    // --- sun: disc + wide glow + horizon warm band ---
    float sunDot = dot(dir, uSunDir);
    float disc = smoothstep(0.9993, 0.9997, sunDot);
    float glow = pow(max(sunDot, 0.0), 96.0) * 0.30 + pow(max(sunDot, 0.0), 16.0) * 0.07 + pow(max(sunDot, 0.0), 3.0) * 0.02;
    float horizonGlow = pow(max(sunDot, 0.0), 2.5) * pow(1.0 - abs(up), 7.0) * 0.42 * (1.0 - uNight);
    vec3 col = sky + uSunColor * (glow + horizonGlow) + uSunColor * disc * 5.0;

    // --- moon ---
    float moonDot = dot(dir, uMoonDir);
    col += vec3(0.72, 0.78, 0.92) * (smoothstep(0.9994, 0.99975, moonDot) * 2.2 + pow(max(moonDot, 0.0), 90.0) * 0.06) * uNight;

    // --- stars (only at night, masked by clouds) ---
    if (uStarStrength > 0.001 && up > 0.0) {
      vec2 sc = dir.xz / (dir.y + 0.25) * 42.0;
      float star = pow(hash(floor(sc * 3.0)), 160.0);
      float tw = 0.6 + 0.4 * sin(uTime * 2.0 + hash(floor(sc)) * 40.0);
      col += vec3(star * 3.0) * tw * uStarStrength * (1.0 - uCloud * 0.85) * smoothstep(0.0, 0.25, up);
    }

    // --- clouds: flat-projected FBM, lit by the sun direction ---
    if (uCloud > 0.01 && up > 0.0) {
      vec2 cuv = dir.xz / max(up, 0.06) * 0.045 + vec2(uTime * 0.0025, uTime * 0.0011);
      float f = fbm(cuv);
      float f2 = fbm(cuv * 2.7 + 11.0);
      float cover = smoothstep(0.62 - uCloud * 0.45, 0.95, f * 0.72 + f2 * 0.34);
      cover *= smoothstep(0.0, 0.18, up);
      // simple cloud shading: brighter toward the sun, darker on the underside
      float lit = 0.45 + 0.55 * clamp(dot(dir, uSunDir) * 0.5 + 0.5, 0.0, 1.0);
      vec3 cloudCol = mix(vec3(0.32, 0.34, 0.38), vec3(1.05, 1.0, 0.95), lit) * mix(1.0, 0.28, uNight);
      col = mix(col, cloudCol, cover * (0.55 + 0.45 * uCloud));
    }

    gl_FragColor = vec4(max(col, 0.0) * uExposure, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Sky {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  sunDir = new THREE.Vector3(0, 1, 0);
  moonDir = new THREE.Vector3(0, -1, 0);
  private pmrem: THREE.PMREMGenerator | null = null;
  private envScene = new THREE.Scene();
  private envRT: THREE.WebGLRenderTarget | null = null;
  private lastEnvKey = '';
  private clock = 0;

  constructor(renderer: THREE.WebGLRenderer, radius = 380) {
    this.material = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSunDir: { value: this.sunDir },
        uMoonDir: { value: this.moonDir },
        uZenith: { value: new THREE.Color(0x2f6fb0) },
        uHorizon: { value: new THREE.Color(0xbcd6ea) },
        uGround: { value: new THREE.Color(0x2b2f26) },
        uSunColor: { value: new THREE.Color(0xfff0d0) },
        uSunUp: { value: 1 },
        uCloud: { value: 0.2 },
        uNight: { value: 0 },
        uTime: { value: 0 },
        uStarStrength: { value: 0 },
        uExposure: { value: 1 },
      },
      toneMapped: true,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 24), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
    this.radius = radius;
    // PMREM needs a live WebGL context; degrade gracefully where there is none (tests).
    try {
      this.pmrem = new THREE.PMREMGenerator(renderer);
      this.pmrem.compileCubemapShader();
    } catch { this.pmrem = null; }
    const envSky = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), this.material.clone());
    envSky.geometry.scale(1, 1, 1);
    this.envScene.add(envSky);
  }

  /** Keeps the dome centred on the eye: it can never be reached or clipped by the far plane. */
  follow(camera: THREE.Camera): void {
    this.mesh.position.copy(camera.position);
  }

  /** Sky palette for a given day fraction; also writes sun/moon vectors. */
  update(dt: number, dayFrac: number, cloud: number, exposure: number): void {
    this.clock += dt;
    const ang = (dayFrac - 0.25) * Math.PI * 2;
    const elev = Math.sin(ang);
    this.sunDir.set(Math.cos(ang), Math.sin(ang), 0.28).normalize();
    this.moonDir.copy(this.sunDir).negate();
    const u = this.material.uniforms;
    (u.uSunDir.value as THREE.Vector3).copy(this.sunDir);
    (u.uMoonDir.value as THREE.Vector3).copy(this.moonDir);
    u.uTime.value = this.clock;
    u.uSunUp.value = elev;
    u.uCloud.value = cloud;
    u.uExposure.value = exposure;

    const day = THREE.MathUtils.clamp(elev * 1.7 + 0.30, 0, 1); // matches DayNight's twilight curve
    const dusk = Math.max(0, 1 - Math.abs(elev) * 3.0);
    u.uNight.value = 1 - day;
    u.uStarStrength.value = Math.pow(1 - day, 1.5) * 1.0;

    // Palette: deep night → warm dawn/dusk → saturated blue day, desaturated when overcast
    // Clear-sky ramp: saturated blue overhead, pale warm band at the horizon.
    const zen = new THREE.Color().setHSL(0.615, 0.85, 0.075).lerp(new THREE.Color().setHSL(0.585, 0.78, 0.30), day);
    const hor = new THREE.Color().setHSL(0.60, 0.30, 0.10).lerp(new THREE.Color().setHSL(0.555, 0.34, 0.72), day);
    hor.lerp(new THREE.Color().setHSL(0.055, 0.85, 0.62), dusk * 0.85);
    zen.lerp(new THREE.Color().setHSL(0.075, 0.70, 0.42), dusk * 0.45);
    const over = new THREE.Color().setHSL(0.58, 0.06, 0.55 * (0.25 + day * 0.75));
    zen.lerp(over, cloud * 0.75); hor.lerp(over, cloud * 0.8);
    (u.uZenith.value as THREE.Color).copy(zen);
    (u.uHorizon.value as THREE.Color).copy(hor);
    (u.uGround.value as THREE.Color).setHSL(0.28, 0.18, 0.06 + day * 0.06);
    const sun = new THREE.Color().setHSL(0.09, 0.95, 0.72).lerp(new THREE.Color().setHSL(0.13, 0.35, 0.95), day);
    (u.uSunColor.value as THREE.Color).copy(sun);
    this.horizonColor = hor.clone();
    this.zenithColor = zen.clone();
  }

  radius = 380;
  horizonColor = new THREE.Color(0xbcd6ea);
  zenithColor = new THREE.Color(0x2f6fb0);

  /**
   * Prefiltered environment (IBL). Regenerated only when the sky meaningfully
   * changes — PMREM is expensive, especially under software rendering.
   */
  environment(renderer: THREE.WebGLRenderer): THREE.Texture | null {
    if (!this.pmrem) return null;
    const u = this.material.uniforms;
    const key = [u.uNight.value.toFixed(2), u.uCloud.value.toFixed(2), (u.uSunUp.value as number).toFixed(2)].join('|');
    if (this.envRT && key === this.lastEnvKey) return this.envRT.texture;
    this.lastEnvKey = key;
    const es = this.envScene.children[0] as THREE.Mesh;
    (es.material as THREE.ShaderMaterial).uniforms.uSunDir.value = u.uSunDir.value.clone();
    (es.material as THREE.ShaderMaterial).uniforms.uMoonDir.value = u.uMoonDir.value.clone();
    (es.material as THREE.ShaderMaterial).uniforms.uZenith.value = (u.uZenith.value as THREE.Color).clone();
    (es.material as THREE.ShaderMaterial).uniforms.uHorizon.value = (u.uHorizon.value as THREE.Color).clone();
    (es.material as THREE.ShaderMaterial).uniforms.uGround.value = (u.uGround.value as THREE.Color).clone();
    (es.material as THREE.ShaderMaterial).uniforms.uSunColor.value = (u.uSunColor.value as THREE.Color).clone();
    (es.material as THREE.ShaderMaterial).uniforms.uNight.value = u.uNight.value;
    (es.material as THREE.ShaderMaterial).uniforms.uCloud.value = u.uCloud.value;
    (es.material as THREE.ShaderMaterial).uniforms.uStarStrength.value = u.uStarStrength.value;
    (es.material as THREE.ShaderMaterial).uniforms.uTime.value = u.uTime.value;
    (es.material as THREE.ShaderMaterial).uniforms.uExposure.value = 1;
    (es.material as THREE.ShaderMaterial).toneMapped = false;
    try {
      const rt = this.pmrem.fromScene(this.envScene, 0, 1, 400);
      if (this.envRT) this.envRT.dispose();
      this.envRT = rt;
      return rt.texture;
    } catch { return null; }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.pmrem?.dispose();
    if (this.envRT) this.envRT.dispose();
  }
}
