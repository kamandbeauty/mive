import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildBridge } from './bridge';
import { buildEnvironment } from './environment';
import { buildLife } from './life';
import { createRiverAudio } from './audio';

export interface SceneAPI {
  dispose: () => void;
  toggleDay: () => boolean;
  toggleMute: () => boolean;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface Opts {
  onLightsChange?: (on: boolean) => void;
  onFirstFrame?: () => void;
  onDayChange?: (day: boolean) => void;
}

export function createScene(container: HTMLElement, opts: Opts = {}): SceneAPI {
  const W = container.clientWidth || window.innerWidth;
  const H = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.cursor = 'grab';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x09162b, 0.00082);

  const camera = new THREE.PerspectiveCamera(52, W / H, 0.5, 6500);
  camera.position.set(92, 19, 130);
  camera.layers.enable(1);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 11, 14);
  controls.enableDamping = true;
  controls.dampingFactor = 0.045;
  controls.minDistance = 16;
  controls.maxDistance = 540;
  controls.maxPolarAngle = Math.PI / 2 - 0.03; // never below water level
  controls.minPolarAngle = 0.06;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.panSpeed = 0.6;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.24;
  controls.update();

  // ================= MOONLIGHT & SOFT NIGHT LIGHTING =================
  // Cool silver-blue moonlight — only light hitting the bridge initially!
  const moonLight = new THREE.DirectionalLight(0xe4f0ff, 2.25);
  const NIGHT = { moon: new THREE.Color(0xe4f0ff), moonI: 2.25, fill: new THREE.Color(0xc8ddff), fillI: 1.45, hemiS: new THREE.Color(0x7fa4de), hemiG: new THREE.Color(0x1a2434), hemiI: 0.85, ambI: 0.38, bloom: 0.3, exposure: 1.12 };
  const DAY = { moon: new THREE.Color(0xfff1d6), moonI: 2.7, fill: new THREE.Color(0xbfdcff), fillI: 0.9, hemiS: new THREE.Color(0xcfe8ff), hemiG: new THREE.Color(0x7d6d52), hemiI: 1.35, ambI: 0.55, bloom: 0.12, exposure: 1.0 };
  const fogNight = 0.00082, fogDay = 0.00045;
  moonLight.position.set(-180, 300, -260);
  moonLight.target.position.set(0, 0, 0);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -210; moonLight.shadow.camera.right = 210;
  moonLight.shadow.camera.top = 210; moonLight.shadow.camera.bottom = -210;
  moonLight.shadow.camera.near = 20; moonLight.shadow.camera.far = 900;
  moonLight.shadow.bias = -0.0005;
  moonLight.shadow.normalBias = 0.04;
  moonLight.shadow.radius = 3;
  scene.add(moonLight, moonLight.target);

  // Soft cool moon-sky bounce so moonlit arches read clearly from all angles (still cold blue, NOT bridge lights!)
  const moonFill = new THREE.DirectionalLight(0xc8ddff, 1.45);
  moonFill.position.set(230, 95, 75);
  scene.add(moonFill);
  const moonFill2 = new THREE.DirectionalLight(0x6e98e0, 0.5);
  moonFill2.position.set(80, 90, -220);
  scene.add(moonFill2);

  const hemi = new THREE.HemisphereLight(0x7fa4de, 0x1a2434, 0.85);
  const ambient = new THREE.AmbientLight(0x203558, 0.38);
  scene.add(hemi);
  scene.add(ambient);

  // ================= BUILD WORLD =================
  const env = buildEnvironment(scene);
  const bridge = buildBridge();
  scene.add(bridge.group);
  const life = buildLife(scene, bridge, env.benchesPositions);
  const river = createRiverAudio();

  // Render shadows once (moon & city static)
  renderer.shadowMap.needsUpdate = true;

  // ================= POST-PROCESSING (soft cinematic bloom) =================
  const pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(Math.floor(W * pr), Math.floor(H * pr), {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(pr);
  composer.setSize(W, H);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.3, 0.45, 1.08);
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  // ================= INTERACTION (click bridge -> toggle lights) =================
  let lightsOn = false;
  let level = 0; // 0..1 smooth bridge glow level
  let flickerT = 0;
  let userIdle = 99; // starts with gentle auto orbit
  let zoomTargetDist: number | null = null;
  const zoomDir = new THREE.Vector3();

  controls.addEventListener('start', () => {
    userIdle = 0;
    controls.autoRotate = false;
    zoomTargetDist = null;
  });
  controls.addEventListener('end', () => { userIdle = 0; });

  function stepZoom(factor: number) {
    userIdle = 0;
    controls.autoRotate = false;
    const baseDist = zoomTargetDist ?? camera.position.distanceTo(controls.target);
    zoomTargetDist = THREE.MathUtils.clamp(baseDist * factor, controls.minDistance, controls.maxDistance);
  }

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let downX = 0, downY = 0, downBtn = 0;

  function pointerNdc(e: PointerEvent) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  }
  function hitBridge(e: PointerEvent) {
    pointerNdc(e);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObject(bridge.group, true).length > 0;
  }
  const onPointerDown = (e: PointerEvent) => {
    downX = e.clientX; downY = e.clientY; downBtn = e.button;
    river.resume();
  };
  const onPointerUp = (e: PointerEvent) => {
    if (downBtn !== 0) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    if (hitBridge(e)) {
      lightsOn = !lightsOn;
      if (lightsOn) flickerT = 0.55;
      opts.onLightsChange?.(lightsOn);
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    const h = hitBridge(e);
    renderer.domElement.style.cursor = h ? 'pointer' : 'grab';
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== document.body) return;
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      lightsOn = !lightsOn;
      if (lightsOn) flickerT = 0.55;
      opts.onLightsChange?.(lightsOn);
    } else if (e.key === '+' || e.key === '=') {
      stepZoom(0.76);
    } else if (e.key === '-' || e.key === '_') {
      stepZoom(1.32);
    }
  };
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  window.addEventListener('keydown', onKeyDown);

  // Resize
  const ro = new ResizeObserver(() => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  });
  ro.observe(container);

  // Animation loop
  const clock = new THREE.Clock();
  let raf = 0, firstFrameDone = false;
  let dayTarget = false, dayLevel = 0;
  function animate() {
    raf = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // Bridge glow smooth transition + gentle flicker on initial turn-on
    const target = lightsOn ? 1 : 0;
    level += (target - level) * Math.min(1, dt * (lightsOn ? 2.4 : 2.0));
    if (Math.abs(target - level) < 0.001) level = target;
    let outLevel = level;
    if (flickerT > 0) {
      flickerT -= dt;
      outLevel = level * (Math.sin(flickerT * 52) > -0.3 ? 1 : 0.15);
    }
    bridge.setGlow(outLevel);
    const dTarget = dayTarget ? 1 : 0;
    dayLevel += (dTarget - dayLevel) * Math.min(1, dt * 1.6);
    if (Math.abs(dTarget - dayLevel) < 0.001) dayLevel = dTarget;
    const dl = dayLevel;
    const mix = (a: number, b: number) => a + (b - a) * dl;
    moonLight.color.copy(NIGHT.moon).lerp(DAY.moon, dl);
    moonLight.intensity = mix(NIGHT.moonI, DAY.moonI);
    moonFill.color.copy(NIGHT.fill).lerp(DAY.fill, dl);
    moonFill.intensity = mix(NIGHT.fillI, DAY.fillI);
    hemi.color.copy(NIGHT.hemiS).lerp(DAY.hemiS, dl);
    hemi.groundColor.copy(NIGHT.hemiG).lerp(DAY.hemiG, dl);
    hemi.intensity = mix(NIGHT.hemiI, DAY.hemiI);
    ambient.intensity = mix(NIGHT.ambI, DAY.ambI);
    renderer.toneMappingExposure = mix(NIGHT.exposure, DAY.exposure);
    (scene.fog as THREE.FogExp2).density = mix(fogNight, fogDay);
    env.setDay(dl);
    life.setDay(dl);
    bloomPass.strength = mix(NIGHT.bloom, DAY.bloom) + level * 0.12;

    // Gentle idle orbit resumes after ~10s without user input
    userIdle += dt;
    if (userIdle > 10) {
      controls.autoRotate = true;
      controls.autoRotateSpeed = Math.min(0.26, (userIdle - 10) * 0.05);
    }

    // Smooth zoom-in / zoom-out button interpolation
    if (zoomTargetDist !== null) {
      zoomDir.subVectors(camera.position, controls.target);
      const curDist = zoomDir.length();
      if (curDist > 0.001) {
        const nextDist = THREE.MathUtils.lerp(curDist, zoomTargetDist, Math.min(1, dt * 8));
        zoomDir.multiplyScalar(nextDist / curDist);
        camera.position.copy(controls.target).add(zoomDir);
        if (Math.abs(nextDist - zoomTargetDist) < 0.08) zoomTargetDist = null;
      } else {
        zoomTargetDist = null;
      }
    }

    env.update(t, dt);
    life.update(t, dt);
    controls.update();
    const cam = camera.position;
    const under = cam.y < 7.6 && Math.abs(cam.x) < 8 && Math.abs(cam.z) < 150;
    const closeness = Math.exp(-Math.max(0, Math.abs(cam.y) - 2) * 0.03);
    river.setLevel(Math.min(0.62, 0.16 + closeness * 0.22 + (under ? 0.28 : 0)));
    composer.render();

    if (!firstFrameDone) {
      firstFrameDone = true;
      opts.onFirstFrame?.();
    }
  }
  animate();

  return {
    toggleDay() { dayTarget = !dayTarget; opts.onDayChange?.(dayTarget); return dayTarget; },
    toggleMute() { return river.toggleMute(); },
    zoomIn() { stepZoom(0.76); },
    zoomOut() { stepZoom(1.32); },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown);
      river.dispose();
      env.dispose();
      controls.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = (m as any).material;
        if (Array.isArray(mat)) mat.forEach(x => x.dispose()); else if (mat) mat.dispose();
      });
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    },
  };
}
