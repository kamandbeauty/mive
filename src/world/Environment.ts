import * as THREE from 'three';
import { DAY_LENGTH_SEC } from '../core/Config';
import { RNG } from '../core/RNG';

export type WeatherKind = 'clear' | 'partly' | 'overcast' | 'lightrain' | 'heavyrain' | 'wind' | 'fog' | 'storm';

export class DayNight {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  moon: THREE.DirectionalLight;
  stars: THREE.Points;
  timeOfDay = 0.35; // 0..1 (0=midnight, 0.5=noon)
  private skyColor = new THREE.Color();

  constructor(private scene: THREE.Scene) {
    this.sun = new THREE.DirectionalLight(0xfff2d8, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -40; this.sun.shadow.camera.right = 40;
    this.sun.shadow.camera.top = 40; this.sun.shadow.camera.bottom = -40;
    this.sun.shadow.camera.far = 200;
    this.sun.shadow.bias = -0.0004;
    scene.add(this.sun); scene.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a5a3a, 0.7);
    scene.add(this.hemi);
    this.moon = new THREE.DirectionalLight(0x8aa8d8, 0);
    scene.add(this.moon);
    // stars
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(600 * 3);
    const rng = new RNG(77);
    for (let i = 0; i < 600; i++) {
      const a = rng.next() * Math.PI * 2, e = rng.next() * Math.PI * 0.45 + 0.1, r = 300;
      starPos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      starPos[i * 3 + 1] = Math.sin(e) * r;
      starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0 }));
    scene.add(this.stars);
    scene.background = new THREE.Color(0x87b5d8);
    scene.fog = new THREE.Fog(0x87b5d8, 60, 220);
  }

  update(dt: number, cloudiness: number, streetLights: THREE.PointLight[]): void {
    this.timeOfDay = (this.timeOfDay + dt / DAY_LENGTH_SEC) % 1;
    const t = this.timeOfDay;
    const sunAngle = (t - 0.25) * Math.PI * 2; // sunrise ~0.25, sunset ~0.75
    const elev = Math.sin(sunAngle);
    const azim = Math.cos(sunAngle);
    const dayFactor = THREE.MathUtils.clamp(elev * 2 + 0.25, 0, 1);
    const duskFactor = Math.max(0, 1 - Math.abs(elev) * 4);
    this.sun.position.set(azim * 80, Math.max(elev, -0.2) * 80, 30);
    this.sun.intensity = Math.max(0, elev) * 3.2 * (1 - cloudiness * 0.75);
    this.sun.color.setHSL(0.1 + duskFactor * 0.02, 0.5 * duskFactor + 0.15, 0.65 + duskFactor * 0.1);
    // sky
    const daySky = new THREE.Color(0x87b5d8);
    const duskSky = new THREE.Color(0xe8905a);
    const nightSky = new THREE.Color(0x0a1428);
    const cloudySky = new THREE.Color(0x8a9298);
    this.skyColor.copy(nightSky).lerp(daySky, dayFactor).lerp(duskSky, duskFactor * 0.6);
    this.skyColor.lerp(cloudySky, cloudiness * 0.7);
    (this.scene.background as THREE.Color).copy(this.skyColor);
    (this.scene.fog as THREE.Fog).color.copy(this.skyColor);
    this.hemi.intensity = 0.15 + dayFactor * 0.6 * (1 - cloudiness * 0.4);
    this.moon.intensity = (1 - dayFactor) * 0.35;
    this.moon.position.set(-azim * 60, 50, -20);
    (this.stars.material as THREE.PointsMaterial).opacity = (1 - dayFactor) * 0.9;
    for (const l of streetLights) l.intensity = (1 - dayFactor) * 14;
  }
  setShadowQuality(q: number): void {
    const size = q === 0 ? 512 : q === 1 ? 1024 : q === 2 ? 2048 : 4096;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
    this.sun.castShadow = q > 0;
  }
}

export class Weather {
  kind: WeatherKind = 'clear';
  wetness = 0; // 0 dry .. 1 soaked
  windStrength = 0;
  private rain: THREE.Points;
  private rainVel: Float32Array;
  private leaves: THREE.Points;
  private mist: THREE.Mesh;
  private rng = new RNG(1234);
  private transitionT = 0;
  private nextChange = 60;
  onThunder: (() => void) | null = null;

  constructor(scene: THREE.Scene) {
    const rainGeo = new THREE.BufferGeometry();
    const N = 4000;
    const pos = new Float32Array(N * 3);
    this.rainVel = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = this.rng.range(-40, 40); pos[i * 3 + 1] = this.rng.range(0, 25); pos[i * 3 + 2] = this.rng.range(-40, 40);
      this.rainVel[i] = this.rng.range(12, 20);
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xaac8e8, size: 0.06, transparent: true, opacity: 0.7 }));
    this.rain.visible = false;
    scene.add(this.rain);
    // wind-blown leaves
    const leafGeo = new THREE.BufferGeometry();
    const lp = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) { lp[i * 3] = this.rng.range(-30, 30); lp[i * 3 + 1] = this.rng.range(0.2, 4); lp[i * 3 + 2] = this.rng.range(-30, 30); }
    leafGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    this.leaves = new THREE.Points(leafGeo, new THREE.PointsMaterial({ color: 0xb56a2a, size: 0.12 }));
    this.leaves.visible = false;
    scene.add(this.leaves);
    // fog mist plane
    this.mist = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: 0xcfd8dc, transparent: true, opacity: 0, depthWrite: false }));
    this.mist.rotation.x = -Math.PI / 2; this.mist.position.y = 1.2;
    scene.add(this.mist);
  }

  get cloudiness(): number {
    switch (this.kind) {
      case 'clear': return 0.05; case 'partly': return 0.35; case 'overcast': return 0.75;
      case 'lightrain': return 0.85; case 'heavyrain': return 1; case 'wind': return 0.4;
      case 'fog': return 0.6; case 'storm': return 1;
    }
  }
  get raining(): boolean { return this.kind === 'lightrain' || this.kind === 'heavyrain' || this.kind === 'storm'; }

  update(dt: number, playerPos: THREE.Vector3, trees: THREE.Group[]): void {
    this.transitionT += dt; this.nextChange -= dt;
    if (this.nextChange <= 0) {
      this.nextChange = this.rng.range(90, 240);
      const pool: WeatherKind[] = ['clear', 'clear', 'partly', 'partly', 'overcast', 'lightrain', 'wind', 'fog', 'heavyrain', 'storm'];
      this.kind = pool[Math.floor(this.rng.next() * pool.length)];
      if (this.kind === 'storm') this.onThunder?.();
    }
    const targetWet = this.raining ? (this.kind === 'heavyrain' || this.kind === 'storm' ? 1 : 0.6) : 0;
    this.wetness += (targetWet - this.wetness) * Math.min(1, dt * 0.05);
    this.windStrength = this.kind === 'wind' || this.kind === 'storm' ? 1 : this.kind === 'heavyrain' ? 0.5 : 0.1;
    // rain follows player
    this.rain.visible = this.raining;
    if (this.rain.visible) {
      const pos = this.rain.geometry.attributes.position as THREE.BufferAttribute;
      const count = this.kind === 'lightrain' ? 1200 : 4000;
      this.rain.geometry.setDrawRange(0, count);
      for (let i = 0; i < count; i++) {
        let y = pos.getY(i) - this.rainVel[i] * dt;
        if (y < 0) { y = 25; pos.setX(i, playerPos.x + this.rng.range(-40, 40)); pos.setZ(i, playerPos.z + this.rng.range(-40, 40)); }
        pos.setY(i, y);
        pos.setX(i, pos.getX(i) + this.windStrength * dt * 3);
      }
      pos.needsUpdate = true;
    }
    this.leaves.visible = this.windStrength > 0.4;
    if (this.leaves.visible) {
      const pos = this.leaves.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < 300; i++) {
        pos.setX(i, pos.getX(i) + dt * (2 + this.windStrength * 5));
        pos.setY(i, pos.getY(i) + Math.sin(this.transitionT * 3 + i) * dt * 0.5);
        if (pos.getX(i) > playerPos.x + 35) pos.setX(i, playerPos.x - 35);
      }
      pos.needsUpdate = true;
    }
    (this.mist.material as THREE.MeshBasicMaterial).opacity = this.kind === 'fog' ? 0.35 : 0;
    // trees sway
    for (const t of trees) t.rotation.z = Math.sin(this.transitionT * 1.2 + t.position.x) * 0.02 * (1 + this.windStrength * 3);
  }
}

export class DustParticles {
  points: THREE.Points;
  constructor(scene: THREE.Scene) {
    const geo = new THREE.BufferGeometry();
    const N = 250;
    const pos = new Float32Array(N * 3);
    const rng = new RNG(55);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = rng.range(-1.8, 1.8); pos[i * 3 + 1] = rng.range(0.3, 2.6); pos[i * 3 + 2] = rng.range(-13.2, -8.8);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff2d0, size: 0.02, transparent: true, opacity: 0.5 }));
    scene.add(this.points);
  }
  update(dt: number): void {
    const pos = this.points.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, pos.getY(i) + Math.sin(performance.now() * 0.001 + i) * dt * 0.05);
    }
    pos.needsUpdate = true;
  }
}
