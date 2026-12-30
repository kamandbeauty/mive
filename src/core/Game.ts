import * as THREE from 'three';
import { TOTAL_CANS, HOPPER_CAPACITY, SAVE_INTERVAL_MS } from './Config';
import { RNG } from './RNG';
import { CanInventory, CanState } from '../cans/CanInventory';
import { CanVisuals } from '../cans/CanVisuals';
import { Economy, freshEconomy } from '../economy/Economy';
import { SaveSystem, DEFAULT_SETTINGS, type SaveData, type Settings } from '../save/SaveSystem';
import { AudioEngine } from '../audio/AudioEngine';
import { buildWorld, type WorldRefs } from '../world/World';
import { DayNight, Weather, DustParticles, type WeatherKind } from '../world/Environment';
import { PostFX } from '../world/PostFX';
import { PlayerController } from '../player/PlayerController';
import { Input } from '../input/Input';
import { Hands, Crusher, VacuumUnit, Conveyor } from '../equipment/Equipment';
import { UI } from '../ui/UI';
import { t, num, formatClock } from '../ui/Localization';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private inv: CanInventory;
  private econ: Economy;
  private saveSys = new SaveSystem();
  private audio = new AudioEngine();
  private world: WorldRefs;
  private dayNight: DayNight;
  private weather: Weather;
  private dust: DustParticles;
  private postfx: PostFX;
  private player: PlayerController;
  private input: Input;
  private hands: Hands;
  private crusher: Crusher;
  private vacuum: VacuumUnit;
  private conveyor: Conveyor;
  private visuals: CanVisuals;
  private ui: UI;
  private rng = new RNG(999);
  settings: Settings = { ...DEFAULT_SETTINGS };

  // queues (can ids)
  private bag: number[] = [];
  private vacuumStorage: number[] = [];
  private hopper: number[] = [];
  private conveyorQ: number[] = [];
  private crusherQ: number[] = [];
  /** 0..1 — how far the player has dragged the manual press lever down this stroke. */
  private leverPull = 0;
  /** Seconds left of a QA-pinned pull (see qa.pullLever); 0 during normal play. */
  private leverHold = 0;

  private paused = true; // start in menu
  private started = false;
  private readonly spawn = new THREE.Vector3(4, 1.7, 4);
  private readonly spawnYaw = 0.47;
  private vacuumOn = false;
  private crushCycleLeft = 0;
  private crushBatch: number[] = [];
  private collectTimer = 0;
  private vacuumTimer = 0;
  private transferTimer = 0;
  private saveTimer = 0;
  private settingsDirty = 0;
  private playtime = 0;
  private completed = false;
  private completionDate: string | null = null;
  private previousCompletions: { date: string; playtimeSec: number }[] = [];
  private playthroughId: string = crypto.randomUUID();
  private cinematic = 0; // 0 off, >0 progress
  private touchMove = { x: 0, y: 0 };
  private touchButtons = new Set<string>();
  private baseRough = new Map<THREE.MeshStandardMaterial, number>();
  private isTouch = 'ontouchstart' in window;

  /** QA hooks, wired to window.__omc only in dev builds (see main.ts). */
  qa = {
    teleport: (x: number, z: number) => { this.player.position.set(x, Math.max(1.7, CanInventory.heightAt(x, z) + 1.7), z); },
    /**
     * Teleport + re-aim in one step, driving the camera rig immediately. Behind the menu/pause screens
     * the gameplay half of `frame()` is skipped, so `player.update()` never copies the player pose onto
     * the camera — plain `teleport` left menu screenshots framing wherever the player last walked.
     */
    pose: (x: number, z: number, yaw: number, pitch: number) => {
      this.player.position.set(x, Math.max(1.7, CanInventory.heightAt(x, z) + 1.7), z);
      this.player.yaw = yaw; this.player.pitch = pitch;
      this.player.update(0.016, {} as never, CanInventory.heightAt);
    },
    /**
     * Stage the manual press mid-stroke for captures and manual QA: hold the lever at `v` (0..1) for
     * `holdSec` seconds, exactly as if the player were keeping the mouse dragged down.
     */
    pullLever: (v: number, holdSec = 6) => {
      this.leverPull = Math.max(0, Math.min(1, v));
      this.leverHold = holdSec;
      this.crusher.setLeverPull(this.leverPull);
    },
    setTime: (t: number) => { this.dayNight.timeOfDay = t; },
    setWeather: (w: WeatherKind) => { this.weather.kind = w; },
    openShop: () => this.ui.showShop(this.econ),
    grantCoins: (n: number) => { this.econ.s.coins = Math.min(this.econ.s.coins + n, TOTAL_CANS); this.econ.s.coinsSpent = this.econ.s.coinsSpent; void this.persist(); },
    crushForQA: (n: number) => {
      // Push n cans through the authoritative pipeline (1 coin each, same rules as play).
      // Includes cans currently in the player's transit queues, which is why the
      // completion trigger can be reached from a live session.
      let id = 0, done = 0;
      while (done < n && id < TOTAL_CANS) {
        if (this.inv.getState(id) !== CanState.CRUSHED) {
          this.inv.transition(id, CanState.CRUSHER);
          if (this.inv.transition(id, CanState.CRUSHED)) { this.econ.awardCrush(1); done++; }
        }
        id++;
      }
      // drop the now-crushed ids out of the live queues so nothing is double-handled
      const live = [this.bag, this.vacuumStorage, this.hopper, this.conveyorQ, this.crusherQ, this.crushBatch];
      for (const q of live) { for (let i = q.length - 1; i >= 0; i--) if (this.inv.getState(q[i]) === CanState.CRUSHED) q.splice(i, 1); }
      this.visuals.sync(this.inv.remaining(), this.inv.crushed());
      this.checkCompletion();
      void this.persist();
    },
    maxEquipment: () => {
      for (const cat of ['bag', 'crusher', 'vacuum', 'conveyor'] as const) {
        for (let guard = 0; guard < 40; guard++) {
          const cost = this.econ.nextCost(cat);
          if (cost === null) break;
          this.econ.s.coins = Math.max(this.econ.s.coins, cost);
          if (!this.econ.purchase(cat)) break;
        }
      }
      this.syncEquipmentVisuals();
      void this.persist();
    },
    setPreset: (q: Settings['quality'], renderScale = 1, shadows = 2) => {
      this.applySettings({ ...this.settings, quality: q, renderScale, shadowQuality: shadows, particleDensity: 0.4 });
    },
    /** Rendered-frame counter: a screenshot is only trustworthy after the state change has been drawn. */
    frameCount: () => this.frames,
    hud: () => ({ coins: this.econ.s.coins, bagCap: this.econ.bagCapacity(), crusherRate: +this.econ.crusherRate().toFixed(1),
      crusherLv: this.econ.s.equipment.crusher, vacuumLv: this.econ.s.equipment.vacuum, conveyorLv: this.econ.s.equipment.conveyor,
      bag: this.bag.length, hopper: this.hopper.length, crushed: this.inv.crushed(), remaining: this.inv.remaining() }),
    /** Fill the bag through the same authoritative path as holding E (for scripted captures/tests). */
    collectNow: (n: number) => {
      const p = this.player.position;
      let got = 0;
      while (got < n && this.bag.length < this.econ.bagCapacity()) {
        const id = this.inv.nearest(p.x, p.y - 1, p.z, 4.5);
        if (id < 0) break;
        if (this.inv.transition(id, CanState.BAG)) {
          this.bag.push(id); this.econ.s.stats.collectedBag++;
          this.visuals.spawnNear(id, this.inv); got++;
        } else break;
      }
      this.hands.setBagLevel(this.econ.s.equipment.bag, this.bag.length / this.econ.bagCapacity());
      this.audio.clink(0.8);
      return { got, bag: this.bag.length };
    },
    /** Keep the in-hand can visuals alive long enough to photograph them. */
    holdNearVisuals: (sec: number, cap = 12) => this.visuals.holdNear(sec, cap),
    freeze: () => { this.renderer.setAnimationLoop(null); },
    /** Force-draw the current state immediately (used by the headless capture scripts). */
    renderOnce: () => { this.dayNight.update(0, this.weather.cloudiness, this.practicals(), this.player.position, this.world.nightWindows, this.camera, this.weather.haze); this.player.recover(); this.renderer.setRenderTarget(this.postfx.target()); this.renderer.clear(); this.renderer.render(this.scene, this.camera); this.postfx.render(this.renderer, this.scene, this.camera, { bloom: this.bloomStrength, exposure: 1.05, night: this.dayNight.night, wet: this.weather.wetness, time: performance.now() * 0.001 }); },
    unfreeze: () => { this.clock.getDelta(); this.renderer.setAnimationLoop(() => this.frame()); },
    /** Dev-only: which visible meshes project to a given screen pixel? (artefact triage) */
    pickScreen: (px: number, py: number, w: number, h: number, tol = 60) => {
      const out: unknown[] = [];
      const v = new THREE.Vector3();
      this.camera.updateMatrixWorld();
      this.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.visible || !m.parent?.visible) return;
        m.getWorldPosition(v);
        v.project(this.camera);
        const sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h;
        if (Math.abs(sx - px) > tol || Math.abs(sy - py) > tol || v.z > 1) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        const bs = m.geometry?.boundingSphere ?? (m.geometry?.computeBoundingSphere(), m.geometry?.boundingSphere);
        out.push({ geo: m.geometry?.type, radius: +(bs?.radius ?? 0).toFixed(2),
          world: [+(m.getWorldPosition(new THREE.Vector3()).x).toFixed(1), +(m.getWorldPosition(new THREE.Vector3()).y).toFixed(1), +(m.getWorldPosition(new THREE.Vector3()).z).toFixed(1)],
          dist: +this.camera.position.distanceTo(m.getWorldPosition(new THREE.Vector3())).toFixed(1),
          color: mat?.color ? '#' + mat.color.getHexString() : null, opacity: mat?.opacity, transparent: mat?.transparent,
          parentChain: (() => { const c: string[] = []; let q: THREE.Object3D | null = m; while (q && c.length < 5) { c.push(q.type + (q.name ? ':' + q.name : '')); q = q.parent; } return c.join('>'); })() });
      });
      return out;
    },
    /** Dev-only scene probe: lists meshes near a point with enough detail to identify artefacts. */
    probe: (x: number, z: number, r = 8) => {
      const out: unknown[] = [];
      const v = new THREE.Vector3();
      this.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.visible) return;
        m.getWorldPosition(v);
        if (Math.hypot(v.x - x, v.z - z) > r) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        const bs = m.geometry?.boundingSphere ?? (m.geometry?.computeBoundingSphere(), m.geometry?.boundingSphere);
        const c = (mat?.color as THREE.Color | undefined);
        out.push({
          geo: m.geometry?.type, r: +(bs?.radius ?? 0).toFixed(2),
          pos: [+v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1)],
          scale: [+m.scale.x.toFixed(2), +m.scale.y.toFixed(2), +m.scale.z.toFixed(2)],
          color: c ? '#' + c.getHexString() : null, rough: mat?.roughness, metal: mat?.metalness,
          transparent: mat?.transparent, opacity: mat?.opacity, parent: m.parent?.name || m.parent?.type,
        });
      });
      return out;
    },
    state: () => ({ remaining: this.inv.remaining(), crushed: this.inv.crushed(), coins: this.econ.s.coins, valid: this.inv.validate(), sum: Array.from(this.inv.counts).reduce((a, b) => a + b, 0) }),
  };

  constructor(private container: HTMLElement) {
    // preserveDrawingBuffer is enabled only in dev builds so scripted QA captures can grab the
    // exact frame that was just drawn; production keeps the default (faster) path.
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: import.meta.env.DEV });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // All tone mapping + colour grading happens in PostFX, so the renderer must stay linear.
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 600);
    this.inv = new CanInventory(1337);
    this.econ = new Economy(freshEconomy());
    this.world = buildWorld(1);
    this.scene.add(this.world.group);
    this.scene.background = new THREE.Color(0x9dc2e0);
    this.scene.environmentIntensity = 0.45; // the sky env is for reflections, not extra floodlight
    this.dayNight = new DayNight(this.scene, this.renderer);
    this.postfx = new PostFX({ width: window.innerWidth, height: window.innerHeight, bloom: true, scale: 1 });
    this.weather = new Weather(this.scene);
    this.weather.onThunder = () => this.audio.thunder();
    this.dust = new DustParticles(this.scene);
    this.visuals = new CanVisuals(this.inv, this.rng);
    // cans that are already in the bag ride along with the view instead of piling up around the
    // player's head, where they rendered as a translucent white dome (see CanVisuals.holdNear)
    this.visuals.setHoldOrigin(this.camera);
    this.scene.add(this.visuals.group);

    this.player = new PlayerController(this.camera);
    this.player.onStep = (s) => this.audio.footstep(s);
    this.input = new Input(this.renderer.domElement);
    this.input.onLook = (dx, dy) => this.player.look(dx, dy);
    this.input.onPause = () => this.togglePause();
    this.input.onInteract = () => this.tryInteract();
    this.input.onVacuumToggle = () => { this.vacuumOn = !this.vacuumOn; };

    this.hands = new Hands();
    this.camera.add(this.hands.group);
    this.scene.add(this.camera);

    this.crusher = new Crusher();
    this.crusher.group.position.copy(this.world.shedCrusherAnchor.position);
    this.world.group.add(this.crusher.group);
    this.vacuum = new VacuumUnit();
    this.vacuum.group.position.copy(this.world.vacuumAnchor.position);
    this.world.group.add(this.vacuum.group);
    this.conveyor = new Conveyor();
    this.conveyor.group.position.copy(this.world.conveyorAnchor.position);
    // Runs along the shed's 5 m depth (a 90° turn would push the belt through the side wall).
    this.world.group.add(this.conveyor.group);

    this.ui = new UI({
      onContinue: () => this.startGame(),
      onBuy: (cat) => this.buy(cat),
      onSettingsChange: (s) => this.applySettings(s),
      onRestart: () => this.restart(),
      onExport: () => this.exportSave(),
      onImport: (j) => this.importSave(j),
      onPauseToggle: () => this.togglePause(),
      onStats: () => this.statsRecord(),
    }, this.settings);
    for (const m of this.world.wetMaterials) this.baseRough.set(m, m.roughness);
    this.applySettings(this.settings);
    this.syncEquipmentVisuals();
    this.visuals.sync(this.inv.remaining(), this.inv.crushed());

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.updatePostResolution();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) void this.persist(); });
    window.addEventListener('beforeunload', () => { void this.persist(); });
    if (this.isTouch) this.setupTouch();
    void this.loadGame();
  }

  private setupTouch(): void {
    this.ui.buildTouchControls(
      (x, y) => { this.touchMove = { x, y }; },
      (dx, dy) => this.player.look(dx, dy),
      (id, down) => {
        if (down) this.touchButtons.add(id); else this.touchButtons.delete(id);
        if (id === 'interact' && down) this.tryInteract();
        if (id === 'pause' && down) this.togglePause();
        if (id === 'vacuum' && down) this.vacuumOn = !this.vacuumOn;
      },
      this.settings.touchSize, this.settings.touchOpacity,
    );
  }

  private async loadGame(): Promise<void> {
    const data = await this.saveSys.load();
    if (!data) {
      // No usable progress: still honour saved settings (they survive a wiped/corrupt save).
      const s = await this.saveSys.loadSettings();
      if (s) { this.settings = s; this.ui.setLang(s.language); }
    }
    if (data) {
      this.settings = { ...DEFAULT_SETTINGS, ...data.settings };
      this.playthroughId = data.playthroughId;
      this.inv = new CanInventory(data.seed);
      // Rebuild the visual mountain from the loaded inventory so instanced cans match the saved world.
      this.scene.remove(this.visuals.group);
      this.visuals.group.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
      this.visuals = new CanVisuals(this.inv, new RNG(data.seed >>> 0));
      this.scene.add(this.visuals.group);
      this.inv.importCrushedBitset(data.crushedBits);
      // restore transit states
      const restore = (ids: number[], s: CanState) => { for (const id of ids) if (id >= 0 && id < TOTAL_CANS && this.inv.getState(id) !== CanState.CRUSHED) this.inv.setState(id, s); };
      restore(data.bag, CanState.BAG); restore(data.vacuumStorage, CanState.VACUUM_STORAGE);
      restore(data.hopper, CanState.HOPPER); restore(data.conveyor, CanState.CONVEYOR); restore(data.crusherQueue, CanState.CRUSHER);
      this.bag = [...data.bag]; this.vacuumStorage = [...data.vacuumStorage];
      this.hopper = [...data.hopper]; this.conveyorQ = [...data.conveyor]; this.crusherQ = [...data.crusherQueue];
      this.econ = new Economy(data.economy);
      this.player.position.set(data.player.x, data.player.y, data.player.z);
      this.player.yaw = data.player.yaw; this.player.pitch = data.player.pitch;
      this.dayNight.timeOfDay = data.inGameTime;
      this.weather.kind = (data.weather as typeof this.weather.kind) ?? 'clear';
      this.completed = data.completed;
      this.completionDate = data.completionDate;
      this.previousCompletions = data.previousCompletions ?? [];
      this.playtime = data.economy.stats.playtimeSec;
      this.ui.setLang(this.settings.language);
      this.ui.showRestart(this.completed);
      if (this.saveSys.recoveredFromBackup) this.ui.showSave('failed');
    }
    for (const m of this.world.wetMaterials) this.baseRough.set(m, m.roughness);
    this.applySettings(this.settings);
    this.syncEquipmentVisuals();
    this.visuals.sync(this.inv.remaining(), this.inv.crushed());
    this.ui.showMenu();
  }

  private startGame(): void {
    this.audio.init(); this.audio.resume(); this.audio.applySettings(this.settings);
    this.audio.startMusic();
    this.paused = false; this.started = true;
    if (!this.isTouch) this.input.requestLock();
    this.renderer.domElement.addEventListener('click', () => { if (!this.isTouch) this.input.requestLock(); });
  }

  private togglePause(): void {
    if (!this.started) return;
    this.paused = !this.paused;
    if (this.paused) { this.ui.showPause(); void this.persist(); document.exitPointerLock?.(); }
    else { this.ui.hidePause(); if (!this.isTouch) this.input.requestLock(); }
  }

  private tryInteract(): void {
    if (this.paused) return;
    const p = this.player.position;
    const boardPos = this.world.shopBoard.position;
    if (p.distanceTo(boardPos) < 3.2) { this.ui.showShop(this.econ); return; }
    // near crusher with bag → unload
    const cPos = this.crusher.group.position;
    if (p.distanceTo(cPos) < 3.2 && this.bag.length > 0) this.unloadBag();
  }

  private buy(cat: 'bag' | 'vacuum' | 'conveyor' | 'crusher'): void {
    if (this.econ.purchase(cat)) {
      this.audio.coin();
      this.syncEquipmentVisuals();
      void this.persist();
    }
  }

  private syncEquipmentVisuals(): void {
    this.crusher.applyLevel(this.econ.s.equipment.crusher);
    this.vacuum.applyLevel(this.econ.s.equipment.vacuum);
    this.conveyor.applyLevel(this.econ.s.equipment.conveyor);
    this.hands.setVacuumVisible(this.econ.s.equipment.vacuum >= 1);
    this.hands.setBagLevel(this.econ.s.equipment.bag, this.bag.length / this.econ.bagCapacity());
  }

  private updatePostResolution(): void {
    const pr = Math.min(window.devicePixelRatio, this.settings.quality === 'low' ? 1 : 2);
    const qf = this.settings.quality === 'low' ? 0.72 : this.settings.quality === 'medium' ? 0.86 : 1;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.postfx.resize(Math.floor(window.innerWidth * pr), Math.floor(window.innerHeight * pr), this.settings.renderScale * qf);
  }

  private applySettings(s: Settings): void {
    this.settings = s;
    this.player.fov = s.fov; this.player.sensitivity = s.sensitivity;
    this.player.headBob = s.headBob; this.player.shake = s.cameraShake;
    this.dayNight.setShadowQuality(s.shadowQuality);
    const scale = s.renderScale * (s.quality === 'low' ? 0.7 : s.quality === 'medium' ? 0.85 : 1);
    this.visuals.setMaxInstances(s.quality === 'low' ? 7000 : s.quality === 'medium' ? 15000 : 24000);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * scale);
    this.audio.applySettings(s);
    if (s.language !== this.ui.lang) this.ui.setLang(s.language); // only re-render panels on an actual language change
    this.settingsDirty = 0.8;                                    // debounced save instead of one write per slider tick
  }

  private unloadBag(): void {
    for (const id of this.bag) { this.inv.transition(id, CanState.CRUSHER); this.crusherQ.push(id); }
    this.bag = [];
    this.visuals.clearNear(); // no stray held cans left floating once they are dumped in the machine
    this.audio.bagRustle();
    this.syncEquipmentVisuals();
    void this.persist();
  }

  async persistPublic(): Promise<void> { return this.persist(); }
  private async persist(): Promise<void> {
    if (!this.started && !this.completed) return;
    this.ui.showSave('saving');
    const data: SaveData = {
      version: 3, playthroughId: this.playthroughId, seed: this.inv.seed,
      crushedBits: this.inv.exportCrushedBitset(),
      bag: this.bag, vacuumStorage: this.vacuumStorage, hopper: this.hopper,
      conveyor: this.conveyorQ, crusherQueue: this.crusherQ,
      economy: this.econ.s,
      player: { x: this.player.position.x, y: this.player.position.y, z: this.player.position.z, yaw: this.player.yaw, pitch: this.player.pitch },
      inGameTime: this.dayNight.timeOfDay, weather: this.weather.kind, settings: this.settings,
      completed: this.completed, completionDate: this.completionDate,
      previousCompletions: this.previousCompletions, checksum: 0,
    };
    const ok = await this.saveSys.save(data);
    this.ui.showSave(ok ? 'saved' : 'failed');
    if (ok) setTimeout(() => this.ui.showSave(null), 1500);
  }

  private exportSave(): void {
    const data: SaveData = {
      version: 3, playthroughId: this.playthroughId, seed: this.inv.seed,
      crushedBits: this.inv.exportCrushedBitset(),
      bag: this.bag, vacuumStorage: this.vacuumStorage, hopper: this.hopper,
      conveyor: this.conveyorQ, crusherQueue: this.crusherQ,
      economy: this.econ.s,
      player: { x: this.player.position.x, y: this.player.position.y, z: this.player.position.z, yaw: this.player.yaw, pitch: this.player.pitch },
      inGameTime: this.dayNight.timeOfDay, weather: this.weather.kind, settings: this.settings,
      completed: this.completed, completionDate: this.completionDate,
      previousCompletions: this.previousCompletions, checksum: 0,
    };
    const blob = new Blob([this.saveSys.exportJson(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'one-million-cans-save.json'; a.click();
    URL.revokeObjectURL(a.href);
  }
  private importSave(json: string): void {
    const d = this.saveSys.importJson(json);
    if (!d) { alert('Invalid save file'); return; }
    void this.saveSys.save(d).then(() => window.location.reload());
  }

  private restart(): void {
    // Archive completion, atomic reset (new inventory + economy, then save).
    if (this.completed) this.previousCompletions.push({ date: this.completionDate ?? new Date().toISOString(), playtimeSec: this.playtime });
    this.playthroughId = crypto.randomUUID();
    this.inv = new CanInventory(1337 + Math.floor(Math.random() * 100000));
    this.econ = new Economy(freshEconomy());
    this.bag = []; this.vacuumStorage = []; this.hopper = []; this.conveyorQ = []; this.crusherQ = [];
    this.crushBatch = []; this.completed = false; this.completionDate = null; this.playtime = 0;
    this.player.position.set(0, 1.7, -4); this.player.yaw = Math.PI; this.player.pitch = 0;
    this.visuals.clearNear();
    this.visuals.sync(this.inv.remaining(), this.inv.crushed());
    this.syncEquipmentVisuals();
    this.ui.showRestart(false);
    void this.persist();
  }

  private checkCompletion(): void {
    if (this.completed) return;
    if (this.inv.crushed() === TOTAL_CANS) {
      this.completed = true;
      this.completionDate = new Date().toISOString();
      this.cinematic = 0.0001;
      this.audio.stopMusic();
      void this.persist().then(() => this.ui.showRestart(true));
    }
  }

  private statsRecord(): Record<string, string | number> {
    const s = this.econ.s.stats;
    return {
      'Playtime (min)': Math.round(s.playtimeSec / 60),
      'Cans crushed': this.inv.crushed().toLocaleString(),
      'Remaining': this.inv.remaining().toLocaleString(),
      'Collected (bag)': s.collectedBag.toLocaleString(),
      'Collected (vacuum)': s.collectedVacuum.toLocaleString(),
      'Conveyor transported': s.transportedConveyor.toLocaleString(),
      'Manual crush ops': s.manualCrushOps.toLocaleString(),
      'Auto crush ops': s.autoCrushOps.toLocaleString(),
      'Upgrades purchased': s.upgradesPurchased,
      'Coins earned': s ? this.econ.s.lifetimeEarned.toLocaleString() : 0,
      'Coins spent': this.econ.s.coinsSpent.toLocaleString(),
      'Coin balance': this.econ.s.coins.toLocaleString(),
      'Distance (m)': Math.round(s.distanceM).toLocaleString(),
      'Completion date': this.completionDate ?? '—',
      'Previous completions': this.previousCompletions.length,
    };
  }

  run(): void {
    this.renderer.setAnimationLoop(() => this.frame());
  }

  private frames = 0;
  private frame(): void {
    this.frames++;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.paused && this.started) {
      this.playtime += dt;
      this.econ.s.stats.playtimeSec = this.playtime;
      this.updateGameplay(dt);
    }
    // environment always animates (menu backdrop)
    this.dayNight.update(dt, this.weather.cloudiness, this.practicals(), this.player.position, this.world.nightWindows, this.camera, this.weather.haze);
    this.dayNight.updateEnvironment(this.renderer, this.settings.quality === 'low' ? dt * 2 : dt);
    this.weather.update(dt, this.player.position, this.world.trees);
    this.dust.update(dt, this.dayNight.dayFactor);
    this.applyWetness(dt);

    this.audio.setRain(this.weather.raining, this.weather.kind === 'heavyrain' || this.weather.kind === 'storm');
    this.audio.setWind(this.weather.windStrength > 0.5);
    this.crusher.updateOutput(dt);
    this.conveyor.update(dt);
    if (this.cinematic > 0) this.updateCinematic(dt);
    else if (!this.paused) this.player.update(dt, this.mergedInput(), (x, z) => CanInventory.heightAt(x, z));
    this.player.recover();
    this.hands.sway(dt, Math.hypot(this.player.velocity.x, this.player.velocity.z));
    // autosave
    this.saveTimer += dt;
    if (this.saveTimer > SAVE_INTERVAL_MS / 1000 && this.started) { this.saveTimer = 0; void this.persist(); }
    if (this.settingsDirty > 0) {
      this.settingsDirty -= dt;
      if (this.settingsDirty <= 0) void this.persist(); // settings persisted shortly after the last change
    }
    // HUD
    if (this.started && !this.paused) this.updateHUD();
    // scene → HDR target → bloom + grade → screen
    this.renderer.setRenderTarget(this.postfx.target());
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    this.postfx.render(this.renderer, this.scene, this.camera, {
      bloom: this.bloomStrength,
      exposure: 0.95 + this.dayNight.night * 0.06,
      night: this.dayNight.night,
      wet: this.weather.wetness,
      time: this.playtime + performance.now() * 0.001,
      contrast: 1.035 + this.weather.wetness * 0.02,
      saturation: this.settings.quality === 'cinematic' ? 1.14 : 1.07,
      vignette: 0.24,
      grain: this.settings.quality === 'low' ? 0 : 0.010 + this.dayNight.night * 0.006,
    });
  }

  private bloomStrength = 0.55;
  private practicals(): THREE.PointLight[] {
    return [...this.world.streetLights, ...this.world.porchLights];
  }
  /** Rain darkens + sharpens outdoor surfaces (wet asphalt reflects the sky). */
  private applyWetness(dt: number): void {
    const w = this.weather.wetness;
    for (const [m, base] of this.baseRough) {
      m.roughness += (base * (1 - 0.68 * w) - m.roughness) * Math.min(1, dt * 1.2);
      m.envMapIntensity = 0.7 + w * 1.1;
    }
    this.visuals.setWetness(w);
    const spot = (this.world.group.children.find((c) => c.userData && (c.userData as { signSpot?: unknown }).signSpot) as THREE.Object3D | undefined)?.userData as { signSpot?: THREE.SpotLight } | undefined;
    if (spot?.signSpot) spot.signSpot.intensity = this.dayNight.night * 2.6;
    this.world.workshopLight.intensity = 6 + this.dayNight.night * 16;
  }

  private mergedInput() {
    const s = this.input.state;
    return {
      forward: s.forward || this.touchMove.y < -0.25 || this.touchButtons.has('run') && this.touchMove.y < -0.25,
      back: s.back || this.touchMove.y > 0.25,
      left: s.left || this.touchMove.x < -0.25,
      right: s.right || this.touchMove.x > 0.25,
      run: s.run || this.touchButtons.has('run'),
      jump: s.jump || this.touchButtons.has('jump'),
      crouch: s.crouch,
      collect: s.collect || this.touchButtons.has('collect'),
      operate: s.operate || this.touchButtons.has('operate'),
      interact: s.interact, pause: s.pause, vacuumToggle: s.vacuumToggle,
    };
  }

  private updateHUD(): void {
    const L = this.ui.lang;
    const bagCap = this.econ.bagCapacity();
    let prompt = '';
    const p = this.player.position;
    if (p.distanceTo(this.world.shopBoard.position) < 3.2) prompt = `${t('pressE', L)} — ${t('shop', L)}`;
    else if (this.bag.length >= bagCap) prompt = t('bagFull', L);
    else if (p.distanceTo(this.crusher.group.position) < 3.2 && this.bag.length > 0) prompt = t('unload', L);
    else if (p.distanceTo(this.crusher.group.position) < 3.2 && this.crusherQ.length > 0 && this.econ.s.equipment.crusher <= 1) prompt = t('dragToCrush', L);
    else if (this.vacuumOn) prompt = t('vacuumOn', L);
    this.ui.updateHUD({
      crushed: TOTAL_CANS - this.inv.remaining(),
      coins: this.econ.s.coins,
      coinsPerHour: this.econ.crusherRate() * 3600,
      bag: this.bag.length, bagCap,
      hopper: this.hopper.length, hopperCap: HOPPER_CAPACITY,
      queue: this.crusherQ.length,
      throughput: this.econ.crusherRate(),
      clock: formatClock(this.dayNight.timeOfDay, L),
      prompt,
      bagFull: this.bag.length >= bagCap,
    });
  }

  private updateGameplay(dt: number): void {
    const input = this.mergedInput();
    const p = this.player.position;
    this.econ.s.stats.distanceM += Math.hypot(this.player.velocity.x, this.player.velocity.z) * dt;

    // --- Bag collection (hold E) ---
    this.collectTimer -= dt;
    if (input.collect && this.bag.length < this.econ.bagCapacity() && this.collectTimer <= 0) {
      this.collectTimer = 0.12;
      const id = this.inv.nearest(p.x, p.y - 1, p.z, 3.0);
      if (id >= 0 && this.inv.transition(id, CanState.BAG)) {
        this.bag.push(id);
        this.econ.s.stats.collectedBag++;
        this.visuals.spawnNear(id, this.inv);
        this.audio.clink(0.8); this.audio.bagRustle();
        this.hands.setBagLevel(this.econ.s.equipment.bag, this.bag.length / this.econ.bagCapacity());
      }
    }
    // fly near cans to hand
    if (this.visuals.nearActive) {
      const hand = new THREE.Vector3();
      this.hands.bagMesh.getWorldPosition(hand);
      this.camera.updateMatrixWorld(); // the held cluster is positioned in camera space
      this.visuals.updateNear(dt, hand, 8);
    }

    // --- Vacuum ---
    const vacRate = this.econ.vacuumRate();
    if (this.vacuumOn && vacRate > 0) {
      this.audio.setMotor(true, 140);
      this.vacuumTimer -= dt;
      const interval = 1 / vacRate;
      while (this.vacuumTimer <= 0) {
        this.vacuumTimer += interval;
        if (this.vacuumStorage.length + this.hopper.length >= HOPPER_CAPACITY) break; // backpressure
        const ids = this.inv.findNear(p.x, p.y - 0.5, p.z, this.econ.vacuumRadius(), 1, this.rng);
        if (ids.length === 0) break;
        const id = ids[0];
        if (this.inv.transition(id, CanState.VACUUM_STORAGE)) {
          this.vacuumStorage.push(id);
          this.econ.s.stats.collectedVacuum++;
          this.visuals.spawnNear(id, this.inv);
          this.audio.clink(0.5);
        }
      }
      this.vacuum.updateHose(p);
    } else this.audio.setMotor(false);

    // --- Transfers: vacuum → hopper → conveyor → crusher ---
    this.transferTimer -= dt;
    if (this.transferTimer <= 0) {
      this.transferTimer = 0.1;
      // vacuum storage → hopper
      while (this.vacuumStorage.length > 0 && this.hopper.length < HOPPER_CAPACITY) {
        const id = this.vacuumStorage.shift()!;
        if (this.inv.transition(id, CanState.HOPPER)) this.hopper.push(id);
      }
      // hopper → conveyor (if owned) else direct to crusher queue
      const convRate = this.econ.conveyorRate();
      if (convRate > 0) {
        this.conveyor.running = this.hopper.length > 0 && this.crusherQ.length < 5000;
        const n = Math.min(this.hopper.length, Math.ceil(convRate * 0.1));
        for (let i = 0; i < n; i++) {
          const id = this.hopper.shift()!;
          if (this.inv.transition(id, CanState.CONVEYOR)) { this.conveyorQ.push(id); this.econ.s.stats.transportedConveyor++; }
        }
        // conveyor → crusher
        while (this.conveyorQ.length > 0 && this.crusherQ.length < 5000) {
          const id = this.conveyorQ.shift()!;
          if (this.inv.transition(id, CanState.CRUSHER)) this.crusherQ.push(id);
        }
      } else {
        while (this.hopper.length > 0 && this.crusherQ.length < 5000) {
          const id = this.hopper.shift()!;
          if (this.inv.transition(id, CanState.CRUSHER)) this.crusherQ.push(id);
        }
      }
    }

    // --- Crusher ---
    // Levels 1–2 are hand-lever machines: they only cycle while the player is at the
    // shed pressing the operate button. From level 3 the motor drives cycles on its own.
    const manualCrusher = this.econ.s.equipment.crusher <= 1;
    const nearCrusher = p.distanceTo(this.crusher.group.position) < 3.2;
    // The hand press is *worked by the mouse*: dragging down while holding LMB pulls the lever, and the
    // stroke only advances as far as the pull lets it. Releasing leaves the ram wherever it stopped,
    // then the spring on the handle takes it back up. Powered tiers ignore all of this.
    const drag = this.input.consumeDrag();
    if (this.leverHold > 0) {
      this.leverHold -= dt;                       // QA/capture pin, no spring-back
    } else if (manualCrusher && nearCrusher && this.input.state.operate) {
      this.leverPull = Math.min(1, this.leverPull + drag / 190);
    } else {
      this.leverPull = Math.max(0, this.leverPull - dt * 0.9);
    }
    this.crusher.setLeverPull(manualCrusher ? this.leverPull : 0);
    const pulling = this.leverPull > 0.06;
    if (!this.crusher.busy && this.crusherQ.length > 0 && (!manualCrusher || ((input.operate || pulling) && nearCrusher))) {
      const batch = Math.min(this.econ.crusherBatch(), this.crusherQ.length);
      this.crushBatch = this.crusherQ.splice(0, batch);
      this.crushCycleLeft = this.crusher.startCycle();
      this.audio.lever();
    }
    if (this.crusher.busy) {
      // a full stroke needs a full pull: no drag, no advance (powered machines keep their own clock)
      const drive = manualCrusher ? 0.06 + 2.6 * this.leverPull : 1;
      if (this.crusher.update(dt * drive, this.crushCycleLeft)) {
        // batch complete: each can → CRUSHED, +1 coin each
        for (const id of this.crushBatch) {
          if (this.inv.transition(id, CanState.CRUSHED)) this.econ.awardCrush(1);
        }
        if (manualCrusher) this.econ.s.stats.manualCrushOps++;
        else this.econ.s.stats.autoCrushOps++;
        this.audio.crush(); this.audio.coin();
        this.leverPull = 0;
        this.crushBatch = [];
        this.visuals.sync(this.inv.remaining(), this.inv.crushed());
        this.checkCompletion();
        void this.persist();
      }
    }
    // operate near the crusher also empties a full bag into the queue
    if (input.operate && p.distanceTo(this.crusher.group.position) < 3.2 && this.bag.length > 0) this.unloadBag();
  }

  private updateCinematic(dt: number): void {
    this.cinematic = Math.min(1, this.cinematic + dt / 8);
    const t = this.cinematic;
    // camera pulls back and rises, revealing cleaned property + neighbourhood
    const start = new THREE.Vector3(0, 2, -4);
    const end = new THREE.Vector3(18, 22, 28);
    this.camera.position.lerpVectors(start, end, t * t * (3 - 2 * t));
    this.camera.lookAt(0, 1, -8);
    if (t >= 1) {
      this.cinematic = 0;
      this.ui.showCompletion(this.statsRecord());
      // return control (free roam)
      this.player.position.set(4, 1.7, 4);
    }
  }
}
