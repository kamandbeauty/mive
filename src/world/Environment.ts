import * as THREE from 'three';
import { DAY_LENGTH_SEC } from '../core/Config';
import { RNG } from '../core/RNG';
import * as T from './Textures';
import { Sky } from './Sky';

export type WeatherKind = 'clear' | 'partly' | 'overcast' | 'lightrain' | 'heavyrain' | 'wind' | 'fog' | 'storm';

/**
 * Sun/moon/street lighting rig driven by the procedural sky dome, plus a prefiltered
 * environment map (IBL) so aluminium, glass and wet asphalt get real reflections.
 */
export class DayNight {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  moon: THREE.DirectionalLight;
  bounce: THREE.DirectionalLight;   // sky bounce from the ground side
  sky: Sky;
  envTexture: THREE.Texture | null = null;
  timeOfDay = 0.35;
  night = 0;
  dayFactor = 1;
  flash = 0;                        // lightning over-drive
  private envTimer = 0;
  shadowFollow = true;
  shadowSpan = 26;

  constructor(private scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.sky = new Sky(renderer);
    scene.add(this.sky.mesh);
    scene.fog = new THREE.Fog(0xbcd6ea, 110, 620);

    this.sun = new THREE.DirectionalLight(0xfff1d4, 2.7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.045;
    this.scene.add(this.sun); this.scene.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x44502e, 0.42);
    scene.add(this.hemi);

    this.moon = new THREE.DirectionalLight(0x9db6e8, 0);
    scene.add(this.moon);

    this.bounce = new THREE.DirectionalLight(0xcfe0ff, 0.16);
    scene.add(this.bounce);
  }

  /** Re-fit the shadow frustum around the player: far crisper contact shadows. */
  private fitShadows(player: THREE.Vector3): void {
    const s = this.shadowSpan;
    const cam = this.sun.shadow.camera as THREE.OrthographicCamera;
    if (cam.left !== -s) { cam.left = -s; cam.right = s; cam.top = s; cam.bottom = -s; cam.near = 1; cam.far = 220; cam.updateProjectionMatrix(); }
    this.sun.target.position.set(player.x, 0, player.z);
    this.sun.target.updateMatrixWorld();
    // light sits on a fixed direction but positioned relative to the player so the frustum stays centred
    const d = this.sun.position.clone().normalize().multiplyScalar(110);
    this.sun.position.copy(player).add(d);
  }

  update(dt: number, cloudiness: number, streetLights: THREE.PointLight[], player: THREE.Vector3, windowMats: THREE.Material[], camera?: THREE.Camera, haze?: number): void {
    this.timeOfDay = (this.timeOfDay + dt / DAY_LENGTH_SEC) % 1;
    const ang = (this.timeOfDay - 0.25) * Math.PI * 2;
    const elev = Math.sin(ang);
    // Twilight keeps a floor of skylight. With `day` collapsing linearly to zero the lot went black
    // for the twenty minutes either side of sunrise and sunset — the golden-hour plate rendered as a
    // night silhouette with stars out at 17:38.
    const day = THREE.MathUtils.clamp(elev * 1.7 + 0.30, 0, 1);
    const dusk = Math.max(0, 1 - Math.abs(elev) * 3.0);
    this.dayFactor = day;
    this.night = THREE.MathUtils.clamp(1 - day * 1.45, 0, 1);
    this.flash = Math.max(0, this.flash - dt * 3.4);

    this.sun.position.set(Math.cos(ang) * 110, Math.max(elev, -0.25) * 110, 32);
    if (this.shadowFollow) this.fitShadows(player);

    const cloudDim = 1 - cloudiness * 0.82;
    // Low sun still carries weight (0.55 floor), but the light dies once the disc is under the
    // horizon so dusk shadows never come from below the ground.
    const sunUp = Math.max(0, elev);
    const above = THREE.MathUtils.clamp(elev * 9 + 0.5, 0, 1);
    this.sun.intensity = Math.min(2.7, 0.55 + sunUp * 2.3) * above * cloudDim + this.flash * 5;
    // warm low sun → neutral high sun
    this.sun.color.setHSL(0.10 - dusk * 0.02, 0.62 * (dusk * 0.8 + 0.2), 0.60 + day * 0.30);
    if (this.flash > 0) this.sun.color.setRGB(0.85, 0.9, 1.0);

    this.hemi.intensity = (0.14 + day * 0.30 * (1 - cloudiness * 0.45)) + this.flash * 1.1;
    (this.hemi.color as THREE.Color).copy(this.sky.horizonColor).lerp(this.sky.zenithColor, 0.35);
    (this.hemi.groundColor as THREE.Color).setHSL(0.24, 0.30, 0.10 + day * 0.10);

    this.moon.intensity = this.night * 0.22 * (1 - cloudiness * 0.7);
    this.moon.position.set(-Math.cos(ang) * 90, 70, -30);

    this.bounce.intensity = 0.05 + day * 0.14 * (1 - cloudiness * 0.5);
    this.bounce.position.set(player.x - 40, 18, player.z + 40);
    (this.bounce.color as THREE.Color).copy(this.sky.horizonColor);

    // sky dome + fog match
    this.sky.update(dt, this.timeOfDay, cloudiness, 1.0);
    if (camera) this.sky.follow(camera);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(this.sky.horizonColor).lerp(this.sky.zenithColor, 0.12);
    if (this.flash > 0) fog.color.lerp(new THREE.Color(0xdfe8ff), Math.min(1, this.flash));
    (this.scene.background as THREE.Color | null)?.copy?.(fog.color);
    // Fog is an aerial-perspective cue, not a default filter: keep the mountain (25-40 m) crisp
    // and only let density collapse the view for rain/fog weather.
    const h = Math.min(1, Math.max(haze ?? cloudiness * 0.2, cloudiness * 0.14));
    fog.near = 110 - h * 98;    // 107 m clear  →  12 m in fog
    fog.far = 620 - h * 530;    // 620 m clear  →  90 m in fog

    for (const l of streetLights) l.intensity = this.night * 22 * (0.85 + 0.15 * Math.sin(this.timeOfDay * 90));
    // windows glow after dusk
    if (windowMats.length) {
      const glow = Math.pow(this.night, 1.4) * 1.35;
      for (const m of windowMats) (m as THREE.MeshStandardMaterial).emissiveIntensity = glow;
    }
  }

  /** Prefiltered IBL, refreshed a few times per minute at most. */
  updateEnvironment(renderer: THREE.WebGLRenderer, dt: number): void {
    this.envTimer -= dt;
    if (this.envTimer > 0) return;
    this.envTimer = 2.5;
    const t = this.sky.environment(renderer);
    if (t) { this.envTexture = t; this.scene.environment = t; }
  }

  setShadowQuality(q: number): void {
    const size = q === 0 ? 0 : q === 1 ? 1024 : q === 2 ? 2048 : 4096;
    this.sun.castShadow = size > 0;
    if (size > 0 && this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); (this.sun.shadow as unknown as { map: null }).map = null; }
    }
  }
}

export class Weather {
  kind: WeatherKind = 'clear';
  wetness = 0;
  windStrength = 0;
  private streaks: THREE.LineSegments;
  private streakData: Float32Array;
  private streakVel: Float32Array;
  private drops: THREE.Points;
  private dropVel: Float32Array;
  private leaves: THREE.Points;
  private mist: THREE.Mesh;
  private rng = new RNG(1234);
  private t = 0;
  private nextChange = 70;
  private nextBolt = 0;
  onThunder: (() => void) | null = null;
  onFlash: (() => void) | null = null;

  constructor(scene: THREE.Scene) {
    // rain = line streaks (reads as motion blur, unlike point sprites)
    const N = 2600;
    this.streakData = new Float32Array(N * 6);
    this.streakVel = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = this.rng.range(-40, 40), y = this.rng.range(0, 26), z = this.rng.range(-40, 40);
      const len = this.rng.range(0.35, 0.9);
      this.streakData.set([x, y, z, x, y - len, z], i * 6);
      this.streakVel[i] = this.rng.range(16, 26);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(this.streakData, 3));
    this.streaks = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0xc8dcee, transparent: true, opacity: 0.5, depthWrite: false }));
    this.streaks.frustumCulled = false;
    this.streaks.visible = false;
    scene.add(this.streaks);

    // near-camera droplets for parallax
    const D = 500;
    const dp = new Float32Array(D * 3);
    this.dropVel = new Float32Array(D);
    for (let i = 0; i < D; i++) {
      dp[i * 3] = this.rng.range(-6, 6); dp[i * 3 + 1] = this.rng.range(0.5, 7); dp[i * 3 + 2] = this.rng.range(-7, -1.2);
      this.dropVel[i] = this.rng.range(9, 15);
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    this.drops = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xdfefff, size: 0.028, transparent: true,
      opacity: 0.55, depthWrite: false, map: T.softDot(0.1, 0.5, 32), sizeAttenuation: true }));
    this.drops.visible = false;
    scene.add(this.drops);

    const leafGeo = new THREE.BufferGeometry();
    const lp = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) { lp[i * 3] = this.rng.range(-30, 30); lp[i * 3 + 1] = this.rng.range(0.2, 5); lp[i * 3 + 2] = this.rng.range(-30, 30); }
    leafGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    this.leaves = new THREE.Points(leafGeo, new THREE.PointsMaterial({ color: 0xb56a2a, size: 0.05, transparent: true,
      opacity: 0.8, depthWrite: false, map: T.softDot(0.2, 0.45, 32) }));
    this.leaves.visible = false;
    scene.add(this.leaves);

    this.mist = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ color: 0xcfd8dc, transparent: true, opacity: 0, depthWrite: false }));
    this.mist.rotation.x = -Math.PI / 2; this.mist.position.y = 1.4;
    scene.add(this.mist);
  }

  get cloudiness(): number {
    switch (this.kind) {
      case 'clear': return 0.04; case 'partly': return 0.32; case 'overcast': return 0.78;
      case 'lightrain': return 0.86; case 'heavyrain': return 1; case 'wind': return 0.36;
      case 'fog': return 0.62; case 'storm': return 1;
    }
  }
  get raining(): boolean { return this.kind === 'lightrain' || this.kind === 'heavyrain' || this.kind === 'storm'; }

  /**
   * Airborne density 0..1 — how much the atmosphere eats contrast at distance.
   * Deliberately separate from `cloudiness`: an overcast noon is grey but you can still see the
   * next street, and the earlier code used cloud cover for fog too, so the whole lot sat inside a
   * milky veil from 30 m out and the mountain read as pale plaster.
   */
  get haze(): number {
    switch (this.kind) {
      case 'clear': return 0.03; case 'partly': return 0.06; case 'wind': return 0.05;
      case 'overcast': return 0.16; case 'lightrain': return 0.3; case 'heavyrain': return 0.46;
      case 'storm': return 0.4; case 'fog': return 0.86;
    }
  }

  update(dt: number, playerPos: THREE.Vector3, trees: THREE.Group[]): void {
    this.t += dt; this.nextChange -= dt;
    if (this.nextChange <= 0) {
      this.nextChange = this.rng.range(90, 240);
      const pool: WeatherKind[] = ['clear', 'clear', 'partly', 'partly', 'overcast', 'lightrain', 'wind', 'fog', 'heavyrain', 'storm'];
      this.kind = pool[Math.floor(this.rng.next() * pool.length)];
    }
    const targetWet = this.raining ? (this.kind === 'heavyrain' || this.kind === 'storm' ? 1 : 0.62) : 0;
    this.wetness += (targetWet - this.wetness) * Math.min(1, dt * 0.06);
    this.windStrength = this.kind === 'wind' || this.kind === 'storm' ? 1 : this.kind === 'heavyrain' ? 0.55 : this.kind === 'lightrain' ? 0.25 : 0.1;

    // lightning
    if (this.kind === 'storm') {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) {
        this.nextBolt = this.rng.range(6, 22);
        this.onFlash?.();
        setTimeout(() => this.onThunder?.(), this.rng.int(400, 2400));
      }
    }

    const raining = this.raining;
    this.streaks.visible = raining;
    this.drops.visible = raining;
    const slant = this.windStrength * 0.55;
    if (raining) {
      const count = this.kind === 'lightrain' ? 900 : this.streakVel.length;
      this.streaks.geometry.setDrawRange(0, count);
      const arr = this.streaks.geometry.attributes.position as THREE.BufferAttribute;
      const a = arr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        const o = i * 6;
        let y1 = a[o + 1] - this.streakVel[i] * dt;
        let y2 = a[o + 4] - this.streakVel[i] * dt;
        if (y2 < 0) {
          const x = playerPos.x + this.rng.range(-42, 42), z = playerPos.z + this.rng.range(-42, 42);
          const len = this.rng.range(0.4, 1.0);
          y1 = 26; y2 = 26 - len;
          a[o] = x; a[o + 2] = z; a[o + 3] = x - slant * len; a[o + 5] = z;
        } else {
          a[o] += slant * dt * 6; a[o + 3] += slant * dt * 6;
        }
        a[o + 1] = y1; a[o + 4] = y2;
      }
      arr.needsUpdate = true;
      (this.streaks.material as THREE.LineBasicMaterial).opacity = this.kind === 'lightrain' ? 0.34 : 0.52;

      const darr = this.drops.geometry.attributes.position as THREE.BufferAttribute;
      const da = darr.array as Float32Array;
      for (let i = 0; i < this.dropVel.length; i++) {
        let y = da[i * 3 + 1] - this.dropVel[i] * dt;
        if (y < 0.1) y = 7;
        da[i * 3 + 1] = y;
        da[i * 3] += slant * dt * 5;
        if (da[i * 3] > 6) da[i * 3] = -6;
      }
      darr.needsUpdate = true;
      this.drops.position.set(playerPos.x, 0, playerPos.z);
    }

    this.leaves.visible = this.windStrength > 0.4;
    if (this.leaves.visible) {
      const pos = this.leaves.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 320; i++) {
        pos.setX(i, pos.getX(i) + dt * (2.5 + this.windStrength * 7));
        pos.setY(i, pos.getY(i) + Math.sin(this.t * 2.6 + i) * dt * 0.6);
        if (pos.getX(i) > playerPos.x + 35) pos.setX(i, playerPos.x - 35);
      }
      pos.needsUpdate = true;
    }
    (this.mist.material as THREE.MeshBasicMaterial).opacity = this.kind === 'fog' ? 0.42 : Math.min(0.05, this.wetness * 0.05);
    this.mist.position.set(playerPos.x, 1.4, playerPos.z);
    for (const tr of trees) {
      tr.rotation.z = Math.sin(this.t * 1.35 + tr.position.x * 0.7) * 0.016 * (1 + this.windStrength * 4);
      tr.rotation.x = Math.cos(this.t * 1.1 + tr.position.z * 0.6) * 0.010 * (1 + this.windStrength * 3);
    }
  }
}

/** Sun-lit dust motes inside the shed + a soft light shaft from the open front. */
export class DustParticles {
  points: THREE.Points;
  constructor(scene: THREE.Scene) {
    const geo = new THREE.BufferGeometry();
    const N = 320;
    const pos = new Float32Array(N * 3);
    const rng = new RNG(55);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = rng.range(-1.9, 1.9); pos[i * 3 + 1] = rng.range(0.25, 2.7); pos[i * 3 + 2] = rng.range(-13.4, -8.6);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff0cf, size: 0.018, transparent: true,
      opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, map: T.softDot(0.0, 0.4, 32) }));
    scene.add(this.points);
  }
  update(dt: number, daylight: number): void {
    const pos = this.points.geometry.attributes.position as THREE.BufferAttribute;
    const t = performance.now() * 0.001;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, pos.getY(i) + Math.sin(t * 0.6 + i * 1.7) * dt * 0.09);
      pos.setX(i, pos.getX(i) + Math.cos(t * 0.4 + i) * dt * 0.05);
      if (pos.getY(i) > 2.8) pos.setY(i, 0.25);
    }
    pos.needsUpdate = true;
    (this.points.material as THREE.PointsMaterial).opacity = 0.12 + daylight * 0.5;
  }
}
