# سورس کامل پروژهٔ «سی و سه پل در شب»
این فایل شامل همهٔ سورس‌ها به‌صورت یکجاست. برای استفاده، هر بخش را در فایل هم‌نامش کپی کنید یا از آرشیو `siose-pol-source.zip` در همین پوشه استفاده کنید.
## فهرست فایل‌ها

```
├─ index.html
├─ package.json
├─ package-lock.json
├─ vite.config.ts
├─ tsconfig.json
├─ README.md
    ├─ river-normal.jpg
    ├─ THREE-LICENSE.txt
  ├─ App.tsx
  ├─ index.css
  ├─ main.tsx
    ├─ audio.ts
    ├─ bridge.ts
    ├─ buildings.ts
    ├─ environment.ts
    ├─ life.ts
    ├─ mosque.ts
    ├─ ornaments.ts
    ├─ scene.ts
    ├─ swanBoat.ts
    ├─ textures.ts
    ├─ water.ts
    ├─ cn.ts
```

## index.html

```html
<!doctype html>
<html lang="fa" dir="ltr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="سی و سه پل اصفهان در شب — صحنه سه‌بعدی تعاملی با Three.js" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;700;800;900&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <title>سی و سه پل در شب | Si-o-se Pol</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>

```

## package.json

```json
{
  "name": "react-vite-tailwind",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@types/three": "^0.188.0",
    "clsx": "2.1.1",
    "lucide-react": "^1.96.0",
    "react": "19.2.6",
    "react-dom": "19.2.6",
    "tailwind-merge": "3.4.0",
    "three": "^0.188.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "4.1.17",
    "@types/node": "22.19.17",
    "@types/react": "19.2.7",
    "@types/react-dom": "19.2.3",
    "@vitejs/plugin-react": "5.1.1",
    "tailwindcss": "4.1.17",
    "typescript": "5.9.3",
    "vite": "7.3.7",
    "vite-plugin-singlefile": "2.3.0"
  }
}

```

## package-lock.json

> (فایل قفل وابستگی‌ها — در آرشیو zip موجود است)

## vite.config.ts

```ts
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});

```

## tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "types": ["node"],

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",

    /* Path mapping */
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    },

    /* Linting */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src", "vite.config.ts"]
}

```

## README.md

```md
# سی و سه پل در شب — صحنهٔ سه‌بعدی تعاملی (Three.js + React + Vite + Tailwind)

صحنهٔ سه‌بعدی شبانهٔ **سی و سه پل اصفهان** روی زاینده‌رود؛ در ابتدا چراغ‌های پل خاموش است و فقط مهتاب روی آن می‌تابد،
در حالی که شهر، درخت‌ها و خیابان‌ها روشن‌اند. با کلیک روی پل، چراغ‌های طاق‌ها روشن و در آب منعکس می‌شود.

## اجرا

```bash
npm install
npm run dev      # اجرای محلی
npm run build    # ساخت خروجی در dist/index.html (تک‌فایل)
npm run preview  # نمایش خروجی ساخته‌شده
```

## کنترل‌ها

- **کلیک روی پل** (یا کلید Space): روشن/خاموش کردن چراغ‌های پل
- **کشیدن ماوس / لمس**: چرخش دوربین — **اسکرول**: زوم — کلیدهای `+` و `-`: زوم
- دکمه‌های گوشهٔ بالا-راست: **حالت روز / شب** و **صدای آب**
- دکمه‌های گوشهٔ پایین-راست: **بزرگ‌نمایی / کوچک‌نمایی**

## ساختار فایل‌ها

```
index.html                  ورودی HTML و فونت‌ها
package.json
vite.config.ts
tsconfig.json
public/
  textures/river-normal.jpg نقشهٔ نرمال موج آب (از مخزن رسمی three.js)
  textures/THREE-LICENSE.txt
src/
  main.tsx                  نقطهٔ ورود React
  App.tsx                   رابط کاربری (فقط ۴ دکمه: روز/شب، صدا، زوم+، زوم−)
  index.css                 فونت‌ها و استایل‌های پایه
  utils/cn.ts
  three/
    scene.ts                صحنه، نورپردازی، OrbitControls، Bloom، کلیک روی پل، زوم
    bridge.ts               هندسهٔ دقیق سی و سه پل (۳۳ طاق، ۹۹ طاقچه، گذرها، برج‌ها)
    ornaments.ts            جزئیات تزئینی پل (شاخ‌بزی، سرستون، دندان‌موشی، له‌ها)
    environment.ts          آسمان، ماه، رودخانه (اتصال)، ساحل، خیابان، چراغ‌ها، درختان، شهر
    water.ts                شیدر آب با جریان، موج نرمال و بازتاب آینه‌ای
    buildings.ts            جزئیات ساختمان‌ها، خانه‌های بادگیری، باغ چهارباغ
    mosque.ts               مسجد صفوی با گنبد پیازی‌شکل و مناره‌ها
    life.ts                 افراد پیاده، خودروها و قایق‌های پدالی قو
    swanBoat.ts             مدل قایق پدالی قو (گردن S، منقار، بال‌ها، چرخ پره)
    textures.ts             بافت‌های رویه‌ای (آجر، سنگ، کاشی، گنبد، نما، ...)
    audio.ts                صدای رودخانه با Web Audio (تولید رویه‌ای)
```

## ویژگی‌ها

- پل با ابعاد واقعی: ۲۹۵ متر طول، ۳۳ طاق چهارمرکزی (۵٫۵۶ متر دهانه)، ۹۹ طاقچه در طبقهٔ دوم،
  ۸ گذر عرضی، برج‌های استوانه‌ای سنگ‌تراشه، سه‌سگ‌ها، سکوهای سنگی و پنجره‌های مشبک.
- چراغ‌های پل فقط با کلیک روشن می‌شوند و در شب انعکاس نارنجی آن‌ها در آب دیده می‌شود.
- حالت روز: چراغ‌های شهر، خیابان‌ها، پنجره‌ها، خودروها و قایق‌ها خاموش می‌شوند.
- تغییر نرم روز/شب، چرخش خودکار آرام دوربین و بازگشت به آن پس از بی‌کاری.
- قایق‌های پدالی قو، ۱۴ قایق با کابین/سایه‌بان و چرخ پرهٔ چرخان.
- مسجد صفوی با گنبد فیروزه‌ای اسلیمی، گریو کتیبه‌دار و مناره‌های مقرنس‌دار.
- صدای رودخانه با Web Audio (بدون فایل صوتی).

## اعتبارها

- کتابخانهٔ [three.js](https://threejs.org) (مجوز MIT).
- نقشهٔ نرمال آب: `examples/textures/waternormals.jpg` از مخزن رسمی three.js (مجوز MIT — فایل `public/textures/THREE-LICENSE.txt`).

```

## public/textures/river-normal.jpg

> (فایل تصویری — در آرشیو zip موجود است)

## public/textures/THREE-LICENSE.txt

```txt
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

```

## src/App.tsx

```tsx
import { useEffect, useRef, useState } from 'react';
import { createScene, type SceneAPI } from './three/scene';
import { Sun, Moon, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<SceneAPI | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [day, setDay] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (!mountRef.current) return;
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    const api = createScene(mountRef.current, {
      onLightsChange: (on) => { if (on) setShowHint(false); },
      onFirstFrame: () => { revealTimer = setTimeout(() => setRevealed(true), 120); },
      onDayChange: (d) => setDay(d),
    });
    apiRef.current = api;
    const hintTimer = setTimeout(() => setShowHint(false), 11000);
    return () => {
      clearTimeout(hintTimer);
      clearTimeout(revealTimer);
      api.dispose();
      apiRef.current = null;
    };
  }, []);

  const pill = `flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold shadow-lg backdrop-blur-md transition-all duration-500 hover:scale-105 active:scale-95 ${
    day ? 'bg-white/70 text-slate-800 ring-1 ring-white/80' : 'bg-slate-900/50 text-sky-100 ring-1 ring-white/20'
  }`;

  return (
    <div className="fixed inset-0 h-full w-full overflow-hidden bg-[#040812] select-none" dir="rtl">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      <div className={`pointer-events-none absolute inset-0 bg-[#040812] transition-opacity duration-[1800ms] ease-out ${revealed ? 'opacity-0' : 'opacity-100'}`} />

      <div className={`absolute right-4 top-4 z-10 flex items-center gap-2 sm:right-6 sm:top-6 ${revealed ? 'opacity-100' : 'opacity-0'}`} style={{ fontFamily: 'var(--font-fa), system-ui, sans-serif' }}>
        <button onClick={() => setMuted(apiRef.current?.toggleMute() ?? false)} aria-label={muted ? 'پخش صدای آب' : 'قطع صدای آب'} aria-pressed={!muted} className={pill}>
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button onClick={() => apiRef.current?.toggleDay()} aria-label={day ? 'تغییر به شب' : 'تغییر به روز'} className={pill}>
          {day ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-300" />}
          {day ? 'حالت شب' : 'حالت روز'}
        </button>
      </div>

      <div
        className={`absolute bottom-4 right-4 z-10 flex flex-col items-center gap-2 sm:bottom-6 sm:right-6 ${revealed ? 'opacity-100' : 'opacity-0'}`}
        style={{ fontFamily: 'var(--font-fa), system-ui, sans-serif' }}
      >
        <button
          onClick={() => apiRef.current?.zoomIn()}
          aria-label="بزرگ‌نمایی"
          title="بزرگ‌نمایی"
          className={`${pill} !h-11 !w-11 !justify-center !p-0`}
        >
          <ZoomIn className="h-5 w-5" />
        </button>
        <button
          onClick={() => apiRef.current?.zoomOut()}
          aria-label="کوچک‌نمایی"
          title="کوچک‌نمایی"
          className={`${pill} !h-11 !w-11 !justify-center !p-0`}
        >
          <ZoomOut className="h-5 w-5" />
        </button>
      </div>

      <div className={`pointer-events-none absolute inset-x-0 bottom-8 flex justify-center px-16 transition-all duration-[2000ms] ${showHint && revealed ? 'opacity-100' : 'opacity-0'}`}>
        <p className={`font-fa text-center text-[14px] font-medium ${day ? 'text-slate-800/80' : 'text-sky-100/75'}`} style={{ textShadow: day ? '0 1px 10px rgba(255,255,255,0.7)' : '0 2px 18px rgba(0,0,0,0.95)' }}>
          کلیک روی پل برای روشن شدن چراغ‌ها · کشیدن برای چرخش · اسکرول یا دکمه‌ها برای زوم
        </p>
      </div>
    </div>
  );
}

```

## src/index.css

```css
@import "tailwindcss";

:root {
  --font-fa: "Vazirmatn", system-ui, sans-serif;
  --font-en: "Inter", system-ui, sans-serif;
}

* { font-family: var(--font-fa), var(--font-en); }
html, body, #root { height: 100%; margin: 0; background: #040812; overflow: hidden; }
canvas { display: block; }

.font-fa { font-family: var(--font-fa); }
.font-en { font-family: var(--font-en); }

.glass {
  background: rgba(8, 14, 32, 0.55);
  backdrop-filter: blur(16px) saturate(140%);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  border: 1px solid rgba(255,255,255,0.10);
  box-shadow: 0 12px 40px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08);
}

.glass-light {
  background: rgba(255,255,255,0.06);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255,255,255,0.10);
}

@keyframes floaty {
  0%,100% { transform: translateY(0px); }
  50% { transform: translateY(-6px); }
}
@keyframes pulseRing {
  0% { box-shadow: 0 0 0 0 rgba(255, 184, 107, 0.55); }
  70% { box-shadow: 0 0 0 14px rgba(255, 184, 107, 0); }
  100% { box-shadow: 0 0 0 0 rgba(255, 184, 107, 0); }
}
@keyframes shimmer {
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
}
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-up { animation: fadeUp .7s cubic-bezier(.22,1,.36,1) both; }
.animate-floaty { animation: floaty 5s ease-in-out infinite; }
.pulse-ring { animation: pulseRing 2s ease-out infinite; }

.text-gradient-gold {
  background: linear-gradient(120deg, #ffe9b8 0%, #ffb86b 35%, #fff3d6 60%, #ff9a3d 100%);
  background-size: 200% auto;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: shimmer 6s linear infinite;
}
.text-gradient-moon {
  background: linear-gradient(120deg, #e8f2ff, #a8c8ff 45%, #ffffff);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-thumb { background: rgba(255,255,255,.2); border-radius: 99px; }

```

## src/main.tsx

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

```

## src/three/audio.ts

```ts
/** Procedural Zayanderud: a low rush plus a brighter ripple band. No external files. */
export function createRiverAudio() {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  let target = 0.22;

  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const rate = ctx.sampleRate;
    const len = rate * 4;
    const brown = ctx.createBuffer(1, len, rate);
    const bd = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      bd[i] = last * 3.2;
    }
    const rush = ctx.createBufferSource();
    rush.buffer = brown; rush.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass'; low.frequency.value = 380; low.Q.value = 0.4;
    const g1 = ctx.createGain(); g1.gain.value = 0;
    rush.connect(low); low.connect(g1); g1.connect(master); rush.start();

    const white = ctx.createBuffer(1, len, rate);
    const wd = white.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    const splash = ctx.createBufferSource();
    splash.buffer = white; splash.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 1600; band.Q.value = 0.55;
    const g2 = ctx.createGain(); g2.gain.value = 0.16;
    splash.connect(band); band.connect(g2); g2.connect(master); splash.start();

    // Slow swell so the river never sounds like flat static
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.18;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.08;
    const base = ctx.createConstantSource(); base.offset.value = 0.62;
    lfo.connect(lfoGain); lfoGain.connect(g1.gain); base.connect(g1.gain);
    lfo.start(); base.start();
  }

  return {
    resume() {
      ensure();
      ctx?.resume();
    },
    setLevel(v: number) {
      target = v;
      if (!ctx || !master || muted) return;
      master.gain.setTargetAtTime(Math.max(0, v), ctx.currentTime, 0.25);
    },
    toggleMute() {
      const fresh = !ctx;
      this.resume();
      if (fresh) return false;
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : target, ctx!.currentTime, 0.12);
      return muted;
    },
    get muted() { return muted; },
    dispose() {
      master?.disconnect();
      if (ctx && ctx.state !== 'closed') void ctx.close();
      ctx = null;
      master = null;
    },
  };
}

```

## src/three/bridge.ts

```ts
import * as THREE from 'three';
import { makeBrickTextures, makeStoneTextures, makePaverTextures, makeAlcoveGlowTexture } from './textures';
import { addBridgeOrnaments } from './ornaments';

export interface BridgeHandle {
  group: THREE.Group;
  setGlow: (level: number) => void;
  dims: { L: number; deckY: number; galleryInnerZ: number; galleryOuterZ: number; roadHalfW: number; smallCenters: number[]; smallSill: number; galleryStepY: number; slabY: number; pierCenters: number[] };
}

const TILE = 4; // brick/stone/paver texture tile size in meters

/** Exact two-centered Persian pointed arch curve: array of (x,y) from (-halfW,ySpring) over apex (0,ySpring+rise) to (halfW,ySpring) */
function archCurvePoints(halfW: number, ySpring: number, rise: number, seg = 12): THREE.Vector2[] {
  const c = Math.max(0, (rise * rise - halfW * halfW) / (2 * halfW));
  const R = halfW + c;
  const thMax = Math.acos(Math.min(1, Math.max(-1, c / R)));
  const pts: THREE.Vector2[] = [];
  // Left half (center at +c): angle t from PI down to PI - thMax
  for (let i = 0; i <= seg; i++) {
    const t = Math.PI - (i / seg) * thMax;
    pts.push(new THREE.Vector2(c + R * Math.cos(t), ySpring + R * Math.sin(t)));
  }
  // Right half (center at -c): angle t from thMax down to 0
  for (let i = 1; i <= seg; i++) {
    const t = thMax * (1 - i / seg);
    pts.push(new THREE.Vector2(-c + R * Math.cos(t), ySpring + R * Math.sin(t)));
  }
  return pts;
}

/** Closed hole Path (from bottom-left around arch back to bottom-right) */
function holePath(cx: number, halfW: number, yBottom: number, ySpring: number, rise: number): THREE.Path {
  const curve = archCurvePoints(halfW, ySpring, rise);
  const p = new THREE.Path();
  p.moveTo(cx - halfW, yBottom);
  p.lineTo(cx - halfW, ySpring);
  curve.forEach(v => p.lineTo(cx + v.x, v.y));
  p.lineTo(cx + halfW, yBottom);
  p.closePath();
  return p;
}

/**
 * Re-maps the inner faces of the arch openings (ExtrudeGeometry side group) so brick
 * courses follow the vault: u = depth, v = distance climbed along the arch.
 */
function vaultUVs(g: THREE.BufferGeometry, pitch: number) {
  const pos = g.attributes.position, uv = g.attributes.uv, nor = g.attributes.normal;
  g.groups.filter(gr => gr.materialIndex === 1).forEach(gr => {
    for (let i = gr.start; i < gr.start + gr.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (Math.abs(x) > 147.45) uv.setXY(i, z, y);                 // bridge end faces
      else if (Math.abs(nor.getY(i)) > 0.999) uv.setXY(i, x, z);   // flat top / bottom
      else uv.setXY(i, z, y + Math.abs(x - Math.round(x / pitch) * pitch));
    }
  });
  uv.needsUpdate = true;
  return g;
}

/** Voussoir brickwork: bricks radiate from the arch centres, like the real arches */
function archRingGeo(halfW: number, ySpring: number, rise: number, bandW: number, depth: number): THREE.BufferGeometry {
  const scale = (halfW + bandW) / halfW;
  const inner = archCurvePoints(halfW, ySpring, rise, 12); // (-halfW,ySpring)..apex..(halfW,ySpring)
  const yB = -0.04;
  const shapePts: THREE.Vector2[] = [];
  // outer: right bottom -> right spring -> over apex (reversed inner) -> left spring -> left bottom
  shapePts.push(new THREE.Vector2(halfW * scale, yB), new THREE.Vector2(halfW * scale, ySpring));
  for (let i = inner.length - 1; i >= 0; i--) {
    const p = inner[i];
    shapePts.push(new THREE.Vector2(p.x * scale, ySpring + (p.y - ySpring) * scale));
  }
  shapePts.push(new THREE.Vector2(-halfW * scale, yB));
  // inner back from left bottom up over apex to right bottom
  shapePts.push(new THREE.Vector2(-halfW, yB));
  inner.forEach(p => shapePts.push(new THREE.Vector2(p.x, p.y)));
  shapePts.push(new THREE.Vector2(halfW, yB));
  const s = new THREE.Shape(shapePts);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  const c = Math.max(0, (rise * rise - halfW * halfW) / (2 * halfW)), R = halfW + c;
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    if (y <= ySpring) uv.setXY(i, Math.abs(x) - halfW, y);
    else {
      const ax = Math.abs(x) + c, dy = y - ySpring;
      uv.setXY(i, Math.hypot(ax, dy) - R, ySpring + Math.atan2(dy, ax) * R);
    }
  }
  return g;
}

function uvMetersBox(geo: THREE.BoxGeometry, w: number, h: number, d: number) {
  const uv = geo.attributes.uv;
  const sizes: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [fw, fh] = sizes[f];
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * fw, uv.getY(i) * fh);
    }
  }
  return geo;
}

function mBox(w: number, h: number, d: number) {
  return uvMetersBox(new THREE.BoxGeometry(w, h, d), w, h, d);
}

function mCyl(rt: number, rb: number, h: number, segs = 32) {
  const g = new THREE.CylinderGeometry(rt, rb, h, segs, 1);
  const circ = Math.PI * (rt + rb);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ, uv.getY(i) * h);
  return g;
}

function extrudeMeters(shape: THREE.Shape, depth: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
  g.translate(0, 0, -depth / 2);
  return g; // default ExtrudeGeometry UVs are already in shape meters!
}

function setTile(pair: { map: THREE.Texture; bump: THREE.Texture }, tile = TILE) {
  pair.map.repeat.set(1 / tile, 1 / tile);
  pair.bump.repeat.set(1 / tile, 1 / tile);
}

export function buildBridge(): BridgeHandle {
  const group = new THREE.Group();
  group.name = 'SiOSEPOL';

  const bP = makeBrickTextures(12); setTile(bP, 3);
  const sP = makeStoneTextures(77); setTile(sP);
  const pP = makePaverTextures(); setTile(pP);

  const brickMat = new THREE.MeshStandardMaterial({
    map: bP.map, bumpMap: bP.bump, bumpScale: 0.5, roughness: 0.92, metalness: 0, color: 0xdccfc0,
  });
  const uBridgeGlow = { value: 0 };
  const vaultMat = new THREE.MeshStandardMaterial({
    map: bP.map, bumpMap: bP.bump, bumpScale: 0.16, roughness: 0.88, color: 0xe8c89c,
    emissive: new THREE.Color(0xffffff), emissiveIntensity: 1,
  });
  vaultMat.onBeforeCompile = (sh) => {
    sh.uniforms.uBridgeGlow = uBridgeGlow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocalP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocalP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBridgeGlow; varying vec3 vLocalP;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float hh = clamp((vLocalP.y - 1.2) / 6.5, 0.0, 1.0);
        float topBias = mix(0.22, 1.35, pow(hh, 1.15));
        float bvar = clamp(pow(diffuseColor.r * 2.7, 1.5), 0.25, 1.35);
        float depthFade = 1.0 - 0.28 * abs(vLocalP.z) / 7.375;
        totalEmissiveRadiance = vec3(1.0, 0.19, 0.015) * uBridgeGlow * topBias * bvar * depthFade;
      `);
  };
  const stoneMat = new THREE.MeshStandardMaterial({
    map: sP.map, bumpMap: sP.bump, bumpScale: 0.13, roughness: 0.88, metalness: 0.02, color: 0xe8dec9,
  });
  const paverMat = new THREE.MeshStandardMaterial({
    map: pP.map, bumpMap: pP.bump, bumpScale: 0.12, roughness: 0.9, color: 0xdad2c4,
  });
  // Large-scale weathering in bridge space: hides texture repetition and darkens the damp base
  brickMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAge;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 ageP = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          ageP = instanceMatrix * ageP;
        #endif
        vAge = ageP.xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAge;
        float aH(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float aN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(aH(i), aH(i+vec2(1,0)), f.x), mix(aH(i+vec2(0,1)), aH(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        float age = aN(vAge.xy * 0.33) * 0.6 + aN(vAge.xy * 1.4) * 0.4;
        float streak = aN(vec2(vAge.x * 2.2, vAge.y * 0.18));
        diffuseColor.rgb *= 0.8 + 0.34 * age;
        diffuseColor.rgb *= 1.0 - 0.14 * smoothstep(0.55, 0.9, streak);
        diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.2, 3.2, vAge.y));`);
  };
  const voussoirMat = brickMat.clone();
  voussoirMat.onBeforeCompile = brickMat.onBeforeCompile;
  voussoirMat.color.setHex(0xd2bea6);
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xb49e80, roughness: 0.9 });
  const darkWindowMat = new THREE.MeshStandardMaterial({ color: 0x0d1117, roughness: 0.5, metalness: 0.3 });
  const frameWoodMat = new THREE.MeshStandardMaterial({ color: 0x4c3a27, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x282b30, roughness: 0.5, metalness: 0.7 });

  const L = 295, halfL = L / 2, W = 14.75, halfW = W / 2;
  const N = 33, pitch = 8.85, archHalf = 2.78; // 5.56m spans, 3.29m piers — real proportions!
  const m4 = new THREE.Matrix4();

  // ------------------------------------------------------------------
  // 1. LOWER STORY: 33 pointed vaults
  // ------------------------------------------------------------------
  const lowShape = new THREE.Shape();
  lowShape.moveTo(-halfL, -1.4); lowShape.lineTo(halfL, -1.4); lowShape.lineTo(halfL, 8.6); lowShape.lineTo(-halfL, 8.6); lowShape.closePath();
  const lowerCenters: number[] = [];
  for (let i = 0; i < N; i++) {
    const cx = (i - 16) * pitch;
    lowerCenters.push(cx);
    lowShape.holes.push(holePath(cx, archHalf, -0.6, 3.45, 4.15)); // apex 7.60m above water
  }
  const lowGeo = vaultUVs(extrudeMeters(lowShape, W), pitch);
  const lowBody = new THREE.Mesh(lowGeo, [brickMat, vaultMat]);
  lowBody.castShadow = true; lowBody.receiveShadow = true;
  group.add(lowBody);

  const lowRingGeo = archRingGeo(archHalf, 3.45, 4.15, 0.48, 0.16);
  const lowRingInst = new THREE.InstancedMesh(lowRingGeo, voussoirMat, N * 2);
  let ri = 0;
  lowerCenters.forEach(cx => [1, -1].forEach(s => {
    m4.makeTranslation(cx, 0, s * (halfW + 0.03));
    lowRingInst.setMatrixAt(ri++, m4);
  }));
  lowRingInst.castShadow = true; lowRingInst.receiveShadow = true;
  group.add(lowRingInst);

  // Pier pilasters (rectangular brick frames enclosing lower arches)
  const pierCenters: number[] = [];
  for (let m = -16; m <= 15; m++) pierCenters.push((m + 0.5) * pitch);
  const allPierPos = [-halfL + 1.56, ...pierCenters, halfL - 1.56]; // 34 pier lines

  const pilGeo = mBox(0.55, 6.95, 0.18);
  const pilInst = new THREE.InstancedMesh(pilGeo, brickMat, allPierPos.length * 2);
  let pi = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    m4.makeTranslation(xp, 1.45 + 3.475, s * (halfW + 0.09));
    pilInst.setMatrixAt(pi++, m4);
  }));
  pilInst.castShadow = true; pilInst.receiveShadow = true;
  group.add(pilInst);

  [1, -1].forEach(s => {
    const band = new THREE.Mesh(mBox(L, 0.28, 0.22), brickMat);
    band.position.set(0, 8.44, s * (halfW + 0.11));
    group.add(band);
  });

  // ------------------------------------------------------------------
  // 2. Stone plinths, platforms, steps & upstream cutwaters (سه‌سگ)
  // ------------------------------------------------------------------
  const plinthGeo = mBox(3.7, 2.6, 3.4), slabGeo = mBox(4.5, 0.28, 4.4), stepGeo = mBox(4.2, 0.24, 0.85);
  const plinthInst = new THREE.InstancedMesh(plinthGeo, stoneMat, allPierPos.length * 2);
  const slabInst = new THREE.InstancedMesh(slabGeo, stoneMat, allPierPos.length * 2);
  const stepInst = new THREE.InstancedMesh(stepGeo, stoneMat, allPierPos.length * 2);
  let sl = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    m4.makeTranslation(xp, 0.05, s * (halfW + 0.9)); plinthInst.setMatrixAt(sl, m4);
    m4.makeTranslation(xp, 1.34, s * (halfW + 1.15)); slabInst.setMatrixAt(sl, m4);
    m4.makeTranslation(xp, 1.06, s * (halfW + 3.0)); stepInst.setMatrixAt(sl, m4);
    sl++;
  }));
  [plinthInst, slabInst, stepInst].forEach(m => { m.castShadow = true; m.receiveShadow = true; group.add(m); });

  // Triangular cutwater wedge on upstream side (local -z = world -X)
  const ws = new THREE.Shape();
  ws.moveTo(0, 0); ws.lineTo(3.3, 0); ws.lineTo(0, 2.2); ws.closePath();
  const wg = new THREE.ExtrudeGeometry(ws, { depth: 2.6, bevelEnabled: false });
  wg.translate(0, 0, -1.3);
  wg.rotateY(Math.PI / 2); // shape x (+3.3) now points along -z
  const cutInst = new THREE.InstancedMesh(wg, stoneMat, allPierPos.length);
  allPierPos.forEach((xp, i) => {
    m4.makeTranslation(xp, 1.2, -halfW);
    cutInst.setMatrixAt(i, m4);
  });
  cutInst.castShadow = true; cutInst.receiveShadow = true;
  group.add(cutInst);

  // 10 chamber piers with small mullioned windows (exact detail from real facade!)
  const chamberPiers = allPierPos.slice(1, allPierPos.length - 1).filter((_, i) => i % 3 === 1).slice(0, 10);
  chamberPiers.forEach(xp => [1, -1].forEach(s => {
    const wg2 = new THREE.Group();
    wg2.position.set(xp, 3.6, s * (halfW + 0.05));
    const fr = new THREE.Mesh(mBox(1.32, 1.95, 0.08), trimMat); wg2.add(fr);
    const rec = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.68, 0.12), darkWindowMat); rec.position.z = s * 0.02; wg2.add(rec);
    [-0.26, 0.26].forEach(dx => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.68, 0.06), frameWoodMat); b.position.set(dx, 0, s * 0.08); wg2.add(b); });
    [-0.42, 0, 0.42].forEach(dy => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.045, 0.06), frameWoodMat); b.position.set(0, dy, s * 0.08); wg2.add(b); });
    group.add(wg2);
  }));

  // ------------------------------------------------------------------
  // 3. Cornice & central 9m paved road
  // ------------------------------------------------------------------
  const midCornice = new THREE.Mesh(mBox(L + 0.6, 0.36, W + 0.9), brickMat);
  midCornice.position.set(0, 8.78, 0); midCornice.castShadow = true; midCornice.receiveShadow = true;
  group.add(midCornice);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(L + 0.7, 0.07, W + 1.02), trimMat);
  lip.position.set(0, 8.98, 0); group.add(lip);

  const deckY = 9.0;
  const roadHalfW = 4.5; // 9m central road
  const roadGeo = new THREE.PlaneGeometry(L, roadHalfW * 2);
  {
    const uv = roadGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * (roadHalfW * 2));
  }
  const roadMesh = new THREE.Mesh(roadGeo, paverMat);
  roadMesh.rotation.x = -Math.PI / 2; roadMesh.position.set(0, deckY + 0.02, 0);
  roadMesh.receiveShadow = true; group.add(roadMesh);

  // ------------------------------------------------------------------
  // 4. 99 small pointed arches + high parapet walls + vaulted side galleries
  // ------------------------------------------------------------------
  const s99 = L / 99;
  const smallCenters: number[] = [];
  for (let j = 0; j < 99; j++) smallCenters.push(-halfL + (j + 0.5) * s99); // symmetric about 0!
  const smallHalf = 1.02, smallSill = 9.5, smallSpring = 11.75, smallRise = 1.7; // wide 2.04m openings, apex 13.45
  const upTop = 14.55, innerTop = 14.35;

  const upShape = new THREE.Shape();
  upShape.moveTo(-halfL, deckY - 0.05); upShape.lineTo(halfL, deckY - 0.05); upShape.lineTo(halfL, upTop); upShape.lineTo(-halfL, upTop); upShape.closePath();
  smallCenters.forEach(cx => upShape.holes.push(holePath(cx, smallHalf, smallSill, smallSpring, smallRise)));
  const upGeo = vaultUVs(extrudeMeters(upShape, 1.0), s99);
  const alcoveJambMat = new THREE.MeshStandardMaterial({
    map: bP.map, bumpMap: bP.bump, bumpScale: 0.13, roughness: 0.88, color: 0xf0d3a8,
    emissive: new THREE.Color(0xffffff), emissiveIntensity: 1,
  });
  alcoveJambMat.onBeforeCompile = (sh) => {
    sh.uniforms.uBridgeGlow = uBridgeGlow;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBridgeGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance = vec3(1.0, 0.24, 0.025) * uBridgeGlow * (0.4 + diffuseColor.r * 2.2);
      `);
  };
  [1, -1].forEach(s => {
    const wall = new THREE.Mesh(upGeo, [brickMat, alcoveJambMat]);
    wall.position.z = s * (halfW - 0.5); // outer face at ±7.375, inner face at ±6.375
    wall.castShadow = true; wall.receiveShadow = true;
    group.add(wall);
  });

  // 99 small brick arch rings
  const smallRingGeo = archRingGeo(smallHalf, smallSpring - smallSill, smallRise, 0.11, 0.09);
  const smallRingInst = new THREE.InstancedMesh(smallRingGeo, voussoirMat, 99 * 2);
  let sri = 0;
  smallCenters.forEach(cx => [1, -1].forEach(s => {
    m4.makeTranslation(cx, smallSill, s * (halfW + 0.02));
    smallRingInst.setMatrixAt(sri++, m4);
  }));
  smallRingInst.receiveShadow = true;
  group.add(smallRingInst);

  // Thin brick ribs between arches (every arch boundary — grouped rhythmically by width of pilasters above piers)
  const ribGeo = mBox(0.16, innerTop - deckY, 0.09);
  const ribInst = new THREE.InstancedMesh(ribGeo, brickMat, 100 * 2);
  let rbi = 0;
  for (let j = 0; j <= 99; j++) {
    const rx = -halfL + j * s99;
    [1, -1].forEach(s => {
      m4.makeTranslation(rx, (deckY + innerTop) / 2, s * (halfW + 0.055));
      ribInst.setMatrixAt(rbi++, m4);
    });
  }
  group.add(ribInst);

  // Two high parapet walls (z from 4.5 to 5.15 and mirrored) — gallery space between 5.15 and 6.375 (~1.2m)
  const crossDoorXs: number[] = [];
  for (let k = 0; k < 8; k++) crossDoorXs.push(-halfL + 24 + k * ((L - 48) / 7)); // 8 cross entrances (real count!)
  const innerShape = new THREE.Shape();
  innerShape.moveTo(-halfL, deckY - 0.05); innerShape.lineTo(halfL, deckY - 0.05); innerShape.lineTo(halfL, innerTop); innerShape.lineTo(-halfL, innerTop); innerShape.closePath();
  crossDoorXs.forEach(cx => innerShape.holes.push(holePath(cx, 0.46, deckY + 0.03, deckY + 1.65, 0.7)));
  // Small rectangular cross windows at rhythm positions (visible as dark rectangles inside small arches)
  smallCenters.forEach((cx, j) => {
    if (j % 3 === 0 && !crossDoorXs.some(dx => Math.abs(dx - cx) < 2.2)) {
      const h = new THREE.Path();
      h.moveTo(cx - 0.36, deckY + 1.35); h.lineTo(cx - 0.36, deckY + 2.18); h.lineTo(cx + 0.36, deckY + 2.18); h.lineTo(cx + 0.36, deckY + 1.35); h.closePath();
      innerShape.holes.push(h);
    }
  });
  const innerWallGeo = extrudeMeters(innerShape, 0.65);
  const innerGlowMap = makeAlcoveGlowTexture(L, deckY, innerTop, smallCenters, smallHalf, smallSill, smallSpring, smallRise);
  const innerGlowMat = new THREE.MeshStandardMaterial({
    color: 0x6b5038, roughness: 0.95, emissive: new THREE.Color(0xffffff), emissiveMap: innerGlowMap, emissiveIntensity: 0,
  });

  const galleryCeilMats: THREE.MeshStandardMaterial[] = [];
  [1, -1].forEach(s => {
    const wall = new THREE.Mesh(innerWallGeo, brickMat);
    wall.position.z = s * (roadHalfW + 0.325);
    wall.castShadow = true; wall.receiveShadow = true;
    group.add(wall);

    // Glow surface facing outward into the gallery (at local z = ±5.165)
    const gGeo = new THREE.PlaneGeometry(L, innerTop - deckY);
    const pos = gGeo.attributes.position, uv = gGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + halfL) / L, (pos.getY(i) + (innerTop - deckY) / 2) / (innerTop - deckY));
    }
    gGeo.translate(0, (deckY + innerTop) / 2, 0);
    const glowPlane = new THREE.Mesh(gGeo, innerGlowMat);
    glowPlane.position.set(0, 0, s * (roadHalfW + 0.65 + 0.02));
    group.add(glowPlane);

    // Gallery floor from z=5.15 to 6.375 (slightly raised step so standing people show above 9.5m sill like real photos)
    const galFloor = new THREE.Mesh(mBox(L, 0.4, 1.35), paverMat);
    galFloor.position.set(0, deckY + 0.15, s * (5.15 + 0.65)); galFloor.receiveShadow = true;
    group.add(galFloor);

    // Gallery vaulted ceiling slab + warm inner soffit liner + flat roof terrace + outer parapet coping
    const roofW = halfW - roadHalfW; // 2.875m
    const roof = new THREE.Mesh(mBox(L, 0.35, roofW), brickMat);
    roof.position.set(0, innerTop + 0.175, s * (roadHalfW + roofW / 2));
    roof.castShadow = true; roof.receiveShadow = true;
    group.add(roof);

    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xc99a68, emissive: new THREE.Color(0xff6a12), emissiveIntensity: 0, roughness: 0.85 });
    galleryCeilMats.push(ceilMat);
    const ceilLiner = new THREE.Mesh(new THREE.BoxGeometry(L - 0.6, 0.05, 1.18), ceilMat);
    ceilLiner.position.set(0, innerTop - 0.02, s * 5.76); group.add(ceilLiner);

    // Flat upper walkway floor above roof
    const walk = new THREE.Mesh(mBox(L, 0.05, 2.2), paverMat);
    walk.position.set(0, innerTop + 0.37, s * 6.1); group.add(walk);

    const rim = new THREE.Mesh(mBox(L, 0.34, 0.36), brickMat);
    rim.position.set(0, innerTop + 0.35 + 0.17, s * (halfW - 0.18)); rim.castShadow = true;
    group.add(rim);
    const cap = new THREE.Mesh(mBox(L, 0.07, 0.44), trimMat);
    cap.position.set(0, innerTop + 0.35 + 0.36, s * (halfW - 0.18)); group.add(cap);

    const corn = new THREE.Mesh(mBox(L + 0.15, 0.2, 0.2), brickMat);
    corn.position.set(0, innerTop + 0.08, s * (halfW + 0.09)); group.add(corn);
  });

  // Thin handrails inside small arches (people stand behind them in real photos)
  const hrGeo = new THREE.BoxGeometry(s99 * 0.78, 0.04, 0.04);
  const hrInst = new THREE.InstancedMesh(hrGeo, ironMat, smallCenters.length * 2);
  let hri = 0;
  smallCenters.forEach(cx => [1, -1].forEach(s => {
    m4.makeTranslation(cx, smallSill + 0.78, s * (halfW - 0.55));
    hrInst.setMatrixAt(hri++, m4);
  }));
  group.add(hrInst);

  // Drainage spouts (ناودانی‌های آجری)
  const spoutGeo = mBox(0.22, 0.18, 1.0);
  for (let i = -7; i <= 7; i++) {
    if (i % 2 !== 0) continue;
    [1, -1].forEach(s => {
      const sp = new THREE.Mesh(spoutGeo, brickMat);
      sp.position.set(i * pitch + 1.2, 8.42, s * (halfW + 0.5));
      group.add(sp);
    });
  }

  // ------------------------------------------------------------------
  // 5. Half-cylindrical buttress turrets & 4 big round ashlar end towers
  // ------------------------------------------------------------------
  const bastionX = [-101.775, -39.825, 39.825, 101.775]; // exact interior pier centers (±4.5, ±11.5 pitch)
  bastionX.forEach(bx => [1, -1].forEach(sz => {
    const g = new THREE.Group(); g.position.set(bx, 0, sz * (halfW + 0.1));
    const drum = new THREE.Mesh(mCyl(1.52, 1.62, 9.0, 24), stoneMat); drum.position.y = 5.8; drum.castShadow = true; drum.receiveShadow = true; g.add(drum);
    const upDrum = new THREE.Mesh(mCyl(1.5, 1.52, 3.55, 24), brickMat); upDrum.position.y = 12.05; upDrum.castShadow = true; upDrum.receiveShadow = true; g.add(upDrum);
    const cap2 = new THREE.Mesh(mCyl(1.72, 1.6, 0.34, 24), stoneMat); cap2.position.y = 13.95; g.add(cap2);
    const base = new THREE.Mesh(mCyl(1.85, 2.0, 1.5, 24), stoneMat); base.position.y = 1.1; base.receiveShadow = true; g.add(base);
    const niche = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.3, 0.12), darkWindowMat);
    niche.position.set(0, 11.85, sz * 1.48); g.add(niche);
    group.add(g);

    // 4 subtle raised crown pediments on top roofline (visible bumps in panorama)
    const ped = new THREE.Shape();
    ped.moveTo(-2.0, 0); ped.lineTo(2.0, 0); ped.lineTo(2.0, 0.45); ped.lineTo(0, 1.05); ped.lineTo(-2.0, 0.45); ped.closePath();
    const pg = new THREE.ExtrudeGeometry(ped, { depth: 0.8, bevelEnabled: false }); pg.translate(0, 0, -0.4);
    const pm = new THREE.Mesh(pg, brickMat);
    pm.position.set(bx, innerTop + 0.35, sz * (halfW - 0.25)); pm.castShadow = true;
    group.add(pm);
  }));

  const cornerTowers: [number, number][] = [];
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => cornerTowers.push([sx * 147.4, sz * 5.0])));
  cornerTowers.forEach(([tx, tz]) => {
    const r = 2.88, g = new THREE.Group(); g.position.set(tx, 0, tz);
    const cyl = new THREE.Mesh(mCyl(r, r * 1.03, 16.2, 36), stoneMat);
    cyl.position.y = 7.1; cyl.castShadow = true; cyl.receiveShadow = true; g.add(cyl);
    const base = new THREE.Mesh(mCyl(r + 1.1, r + 1.35, 2.6, 36), stoneMat);
    base.position.y = 0.2; base.castShadow = true; base.receiveShadow = true; g.add(base);
    const belt = new THREE.Mesh(mCyl(r + 0.16, r + 0.16, 0.34, 36), trimMat); belt.position.y = 8.85; g.add(belt);
    const topRing = new THREE.Mesh(mCyl(r + 0.2, r + 0.1, 0.4, 36), brickMat); topRing.position.y = 15.1; g.add(topRing);
    const roof = new THREE.Mesh(new THREE.CircleGeometry(r, 32), stoneMat); roof.rotation.x = -Math.PI / 2; roof.position.y = 15.3; g.add(roof);
    // Little recessed windows with brick pointed hoods on towers (like crop_upper!)
    const outDir = tz > 0 ? 1 : -1;
    [11.8, 5.0].forEach((wy, idx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.45, 0.14), darkWindowMat);
      win.position.set(0, wy, outDir * (r - 0.02)); g.add(win);
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.45, 0.18), frameWoodMat); bar1.position.set(0, wy, outDir * r); g.add(bar1);
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 0.18), frameWoodMat); bar2.position.set(0, wy, outDir * r); g.add(bar2);
      if (idx === 1) void bar2;
    });
    group.add(g);
  });

  // ------------------------------------------------------------------
  // 6. Bank approaches & stone stairways at both ends (lands on riverbanks)
  // ------------------------------------------------------------------
  [-1, 1].forEach(endSign => {
    const ex = endSign * (halfL + 12);
    const causeway = new THREE.Mesh(mBox(24, deckY + 1.2, W + 1.2), stoneMat);
    causeway.position.set(ex, (deckY - 1.2) / 2, 0);
    causeway.castShadow = true; causeway.receiveShadow = true; group.add(causeway);
    [1, -1].forEach(sz => {
      const wall = new THREE.Mesh(mBox(24, 1.1, 0.5), brickMat);
      wall.position.set(ex, deckY + 0.55, sz * (halfW - 0.05)); wall.castShadow = true; group.add(wall);
      const cap2 = new THREE.Mesh(mBox(24.2, 0.12, 0.65), trimMat);
      cap2.position.set(ex, deckY + 1.14, sz * (halfW - 0.05)); group.add(cap2);

      // Stairway descending along bridge axis from causeway top down to promenade
      const stepsN = 20, runL = 15;
      const runD = runL / stepsN, riseH = (deckY - 1.2) / stepsN;
      for (let s = 0; s < stepsN; s++) {
        const h = deckY - (s + 1) * riseH;
        const st = new THREE.Mesh(mBox(runD + 0.05, h + 0.4, 3.4), stoneMat);
        st.position.set(endSign * (halfL + 24 + (s + 0.5) * runD), h / 2 - 0.2, sz * (halfW + 2.4));
        st.castShadow = true; st.receiveShadow = true;
        group.add(st);
      }
    });
  });

  // Rich Safavid architectural ornamentation (chevron spandrels, capitals, dentils, sill copings, turquoise accents)
  const ornaments = addBridgeOrnaments({
    group, L, halfW, halfL, pitch, lowSpring: 3.45, lowRise: 4.15, upTop,
    smallCenters, smallSill, smallSpring, smallRise, allPierPos, lowerCenters, s99,
    brickMat, voussoirMat, trimMat, darkWindowMat, ironMat, uBridgeGlow, mBox,
  });

  // Rotate bridge so local X (length) -> world -Z and local Z (width) -> world X
  group.rotation.y = Math.PI / 2;

  function setGlow(level: number) {
    uBridgeGlow.value = level;
    galleryCeilMats.forEach(m => (m.emissiveIntensity = level * 0.85));
    innerGlowMat.emissiveIntensity = level * 1.4;
    ornaments.setGlow(level);
  }

  return {
    group,
    setGlow,
    dims: { L, deckY, galleryInnerZ: 5.28, galleryOuterZ: 6.15, roadHalfW, smallCenters, smallSill, galleryStepY: deckY + 0.35, slabY: 1.48, pierCenters: allPierPos },
  };
}

```

## src/three/buildings.ts

```ts
import * as THREE from 'three';
import { makeTurquoiseTileTexture } from './textures';

export interface BuildingFootprint {
  x: number; z: number; w: number; d: number; h: number;
}

/**
 * Extra architectural detail on top of the city: balconies, cornices, parapets, stair bulkheads,
 * awnings, plus authentic Isfahan courtyard houses with windcatchers (بادگیر), brick domes and
 * arched verandas, and Safavid garden details along Chaharbagh.
 */
export function addCityDetails(
  envGroup: THREE.Group,
  placed: BuildingFootprint[],
  rnd: () => number,
  bankY: number,
  cityNight: { value: number },
  warmArchMat: THREE.MeshStandardMaterial,
) {
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);
  const set = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rotY = 0, sx = 1, sy = 1, sz = 1) => {
    q.setFromAxisAngle(up, rotY);
    m4.compose(pos.set(x, y, z), q, sc.set(sx, sy, sz));
    mesh.setMatrixAt(i, m4);
  };

  const parapetMat = new THREE.MeshStandardMaterial({ color: 0x8b8172, roughness: 0.92 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: 0xc2b49c, roughness: 0.88 });
  const balconyMat = new THREE.MeshStandardMaterial({ color: 0x9c9284, roughness: 0.9 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3a414a, roughness: 0.55, metalness: 0.6 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0x7d3230, roughness: 0.85 });
  const stairMat = new THREE.MeshStandardMaterial({ color: 0x69635a, roughness: 0.92 });
  const brickHouseMat = new THREE.MeshStandardMaterial({ color: 0xbba17c, roughness: 0.94 });
  const domeBrickMat = new THREE.MeshStandardMaterial({ color: 0xc2a982, roughness: 0.92 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d3d24, roughness: 0.85 });
  const darkVoidMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.7 });

  // ------------------------------------------------------------------
  // 1. Rooftop parapets & cornice bands on every city building
  // ------------------------------------------------------------------
  const nB = placed.length;
  const parapetX = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), parapetMat, nB * 2);
  const parapetZ = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), parapetMat, nB * 2);
  const cornice = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), corniceMat, nB);
  placed.forEach((b, i) => {
    const top = bankY + b.h;
    set(parapetX, i * 2, b.x, top + 0.55, b.z + b.d / 2 - 0.12, 0, b.w, 1.1, 0.24);
    set(parapetX, i * 2 + 1, b.x, top + 0.55, b.z - b.d / 2 + 0.12, 0, b.w, 1.1, 0.24);
    set(parapetZ, i * 2, b.x + b.w / 2 - 0.12, top + 0.55, b.z, 0, 0.24, 1.1, b.d);
    set(parapetZ, i * 2 + 1, b.x - b.w / 2 + 0.12, top + 0.55, b.z, 0, 0.24, 1.1, b.d);
    set(cornice, i, b.x, top - 0.12, b.z, 0, b.w + 0.5, 0.26, b.d + 0.5);
  });
  parapetX.castShadow = parapetZ.castShadow = true;
  envGroup.add(parapetX, parapetZ, cornice);

  // ------------------------------------------------------------------
  // 2. Projecting balconies with railings on mid/high-rise buildings
  // ------------------------------------------------------------------
  const balconyList: { x: number; y: number; z: number; rotY: number; w: number }[] = [];
  placed.forEach((b) => {
    if (b.h < 12 || rnd() > 0.56) return;
    const floors = Math.min(5, Math.floor(b.h / 6.2));
    const side = rnd() > 0.5 ? 1 : -1;
    const faceZ = b.z + side * (b.d / 2);
    const bw = Math.min(4.4, b.w * 0.42);
    for (let f = 0; f < floors; f++) {
      const y = bankY + 3.6 + f * 5.9;
      if (y > bankY + b.h - 1.6) continue;
      const bx = b.x + (rnd() - 0.5) * (b.w - bw - 1.2);
      balconyList.push({ x: bx, y, z: faceZ + side * 0.72, rotY: side > 0 ? 0 : Math.PI, w: bw });
    }
  });
  const nBal = balconyList.length;
  const balSlab = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), balconyMat, nBal);
  const balRail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), railMat, nBal);
  const balDoor = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), darkVoidMat, nBal);
  const balBracket = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), corniceMat, nBal * 2);
  balconyList.forEach((b, i) => {
    set(balSlab, i, b.x, b.y, b.z, b.rotY, b.w, 0.18, 1.55);
    set(balRail, i, b.x, b.y + 0.58, b.z + (b.rotY === 0 ? 0.72 : -0.72), b.rotY, b.w, 1.0, 0.08);
    set(balDoor, i, b.x, b.y + 1.05, b.z + (b.rotY === 0 ? -0.70 : 0.70), b.rotY, b.w * 0.72, 2.0, 0.08);
    [-1, 1].forEach((s, k) => set(balBracket, i * 2 + k, b.x + s * (b.w * 0.38), b.y - 0.35, b.z + (b.rotY === 0 ? -0.45 : 0.45), b.rotY, 0.16, 0.65, 0.7));
  });
  balSlab.castShadow = true;
  envGroup.add(balSlab, balRail, balDoor, balBracket);

  // ------------------------------------------------------------------
  // 3. Stairwell towers & rooftop pergolas on taller buildings
  // ------------------------------------------------------------------
  const stairList = placed.filter(b => b.h >= 26 && rnd() > 0.55);
  const stairMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stairMat, stairList.length);
  const stairCap = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), parapetMat, stairList.length);
  stairList.forEach((b, i) => {
    const sx = b.x + (rnd() - 0.5) * b.w * 0.4;
    const sz = b.z + (rnd() - 0.5) * b.d * 0.4;
    set(stairMesh, i, sx, bankY + b.h + 1.7, sz, 0, 4.4, 3.4, 4.2);
    set(stairCap, i, sx, bankY + b.h + 3.55, sz, 0, 4.8, 0.25, 4.6);
  });
  stairMesh.castShadow = true;
  envGroup.add(stairMesh, stairCap);

  // Ground-floor shop awnings along select buildings
  const awnList = placed.filter(b => b.h < 34 && rnd() > 0.58);
  const awnMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), awningMat, awnList.length);
  awnList.forEach((b, i) => {
    const side = b.z > 0 ? 1 : -1;
    set(awnMesh, i, b.x, bankY + 3.5, b.z + side * (b.d / 2 + 0.65), 0, b.w * 0.82, 0.16, 1.5);
  });
  envGroup.add(awnMesh);

  // ------------------------------------------------------------------
  // 4. Traditional Isfahan courtyard houses: Badgir windcatchers, brick domes & iwan verandas
  // ------------------------------------------------------------------
  const houses: { x: number; z: number; w: number; d: number; h: number; rot: number }[] = [];
  for (let attempt = 0; attempt < 900 && houses.length < 42; attempt++) {
    const side = rnd() > 0.5 ? 1 : -1;
    const hx = (rnd() - 0.5) * 1100;
    const hz = side * (196 + rnd() * 380);
    if (Math.abs(hx) < 68 && Math.abs(hz) < 920) continue; // Chaharbagh clear
    if (Math.abs(hx + 330) < 145 && Math.abs(hz + 890) < 130) continue; // mosque plaza clear
    const w = 18 + rnd() * 10, d = 14 + rnd() * 9, h = 6.5 + rnd() * 4;
    if (placed.some(b => Math.abs(b.x - hx) < (b.w + w) * 0.5 + 3 && Math.abs(b.z - hz) < (b.d + d) * 0.5 + 3)) continue;
    if (houses.some(b => Math.abs(b.x - hx) < (b.w + w) * 0.5 + 3 && Math.abs(b.z - hz) < (b.d + d) * 0.5 + 3)) continue;
    houses.push({ x: hx, z: hz, w, d, h, rot: side > 0 ? Math.PI : 0 });
  }

  // Pointed arch facade geometry for traditional iwan veranda
  const makeIwanShape = (W: number, H: number, archW: number, archH: number) => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-archW / 2, 0);
    hole.lineTo(-archW / 2, archH * 0.58);
    hole.quadraticCurveTo(-archW * 0.42, archH * 0.88, 0, archH);
    hole.quadraticCurveTo(archW * 0.42, archH * 0.88, archW / 2, archH * 0.58);
    hole.lineTo(archW / 2, 0);
    hole.closePath();
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: false });
  };
  const bigIwanGeo = makeIwanShape(10, 7.2, 5.2, 5.6);
  const bigIwanUV = bigIwanGeo.attributes.uv;
  for (let i = 0; i < bigIwanUV.count; i++) bigIwanUV.setXY(i, bigIwanUV.getX(i) / 4, bigIwanUV.getY(i) / 4);

  houses.forEach((h, idx) => {
    const g = new THREE.Group();
    g.position.set(h.x, bankY, h.z);
    g.rotation.y = h.rot;
    // Main low adobe-brick volume
    const body = new THREE.Mesh(new THREE.BoxGeometry(h.w, h.h, h.d), brickHouseMat);
    body.position.y = h.h / 2;
    body.castShadow = true; body.receiveShadow = true;
    g.add(body);
    // Parapet rim
    const par = new THREE.Mesh(new THREE.BoxGeometry(h.w + 0.6, 0.55, 0.35), corniceMat);
    par.position.set(0, h.h + 0.25, h.d / 2); g.add(par);
    // Arched iwan veranda on the courtyard/street-facing side with warm glow at night (off in day!)
    const iwan = new THREE.Mesh(bigIwanGeo, brickHouseMat);
    iwan.position.set(0, 0, h.d / 2 + 0.2);
    iwan.castShadow = true; g.add(iwan);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(6, h.h), warmArchMat);
    glow.position.set(0, h.h / 2, h.d / 2 - 0.55); g.add(glow);

    // Small clay-brick dome (گنبد خانه) on about half of houses
    if (idx % 2 === 0) {
      const dR = 3.2 + rnd() * 1.1;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(dR + 0.3, dR + 0.5, 1.5, 16), brickHouseMat);
      base.position.set(-h.w * 0.22, h.h + 0.75, -h.d * 0.1); g.add(base);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(dR, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), domeBrickMat);
      dome.scale.y = 0.85;
      dome.position.set(-h.w * 0.22, h.h + 1.5, -h.d * 0.1);
      dome.castShadow = true; g.add(dome);
    }

    // Iconic Isfahan Badgir windcatcher tower with 4 vertical louver vents
    if (idx % 3 !== 1) {
      const bh = 5.5 + rnd() * 4.5;
      const bx = h.w * 0.28, bz = -h.d * 0.18;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.8, bh, 2.2), brickHouseMat);
      tower.position.set(bx, h.h + bh / 2, bz); tower.castShadow = true; g.add(tower);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 2.6), corniceMat);
      cap.position.set(bx, h.h + bh + 0.2, bz); g.add(cap);
      for (let v = -1; v <= 1; v++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.42, bh * 0.62, 0.12), darkVoidMat);
        louver.position.set(bx + v * 0.82, h.h + bh * 0.58, bz + 1.14); g.add(louver);
        const louver2 = louver.clone(); louver2.position.z = bz - 1.14; g.add(louver2);
      }
      // Small wedge deflectors on the sides of the badgir
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.2, bh * 0.65, 0.55), brickHouseMat);
      fin.position.set(bx + 1.42, h.h + bh * 0.56, bz); g.add(fin);
    }

    // Wooden orsi balcony lattice on upper floor
    if (idx % 2 === 1) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.1), woodMat);
      bal.position.set(0, h.h * 0.58, h.d / 2 + 1.2); g.add(bal);
      const lattice = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 0.08), woodMat);
      lattice.position.set(0, h.h * 0.58 + 0.75, h.d / 2 + 1.68); g.add(lattice);
    }
    envGroup.add(g);
  });

  // ------------------------------------------------------------------
  // 5. Chaharbagh garden refinement: stone rill curbs, flowerbeds, footbridges & entrance pavilion
  // ------------------------------------------------------------------
  const tileMat = new THREE.MeshStandardMaterial({
    map: makeTurquoiseTileTexture(),
    color: 0x8fdde5,
    roughness: 0.35,
    emissive: new THREE.Color(0x0d5260),
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  const gardenStoneMat = new THREE.MeshStandardMaterial({ color: 0xb8ad9a, roughness: 0.9 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x285228, roughness: 0.95 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xb84a52, roughness: 0.9 });

  [-1, 1].forEach(side => {
    // Raised stone curbs framing the central water rill
    [-1, 1].forEach(sx => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 720), gardenStoneMat);
      curb.position.set(sx * 1.55, bankY + 0.20, side * (178 + 360));
      curb.receiveShadow = true; envGroup.add(curb);
    });

    // Low clipped hedges & red flower strips flanking the esplanade walk
    [-1, 1].forEach(sx => {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 700), hedgeMat);
      hedge.position.set(sx * 9.2, bankY + 0.30, side * (178 + 355));
      envGroup.add(hedge);
      const flowers = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 700), flowerMat);
      flowers.position.set(sx * 9.2, bankY + 0.65, side * (178 + 355));
      envGroup.add(flowers);
    });

    // Small arched stone footbridges crossing the rill every ~72m
    for (let z = 240; z <= 850; z += 72) {
      const bz = side * z;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.26, 3.4), gardenStoneMat);
      deck.position.set(0, bankY + 0.42, bz);
      deck.castShadow = true; envGroup.add(deck);
      [-1, 1].forEach(sx => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 3.4), gardenStoneMat);
        rail.position.set(sx * 2.0, bankY + 0.85, bz); envGroup.add(rail);
      });
    }

    // Safavid tiled entrance pavilion at the Chaharbagh end near the bridge (z = ±205)
    const pav = new THREE.Group();
    pav.position.set(0, bankY, side * 206);
    const W = 28, H = 11, D = 6.5;
    const pShape = new THREE.Shape();
    pShape.moveTo(-W / 2, 0); pShape.lineTo(W / 2, 0); pShape.lineTo(W / 2, H); pShape.lineTo(-W / 2, H); pShape.closePath();
    const arch = new THREE.Path();
    arch.moveTo(-5.2, 0); arch.lineTo(-5.2, 4.6);
    arch.quadraticCurveTo(-4.2, 7.6, 0, 8.8);
    arch.quadraticCurveTo(4.2, 7.6, 5.2, 4.6);
    arch.lineTo(5.2, 0); arch.closePath();
    pShape.holes.push(arch);
    const pv = new THREE.ExtrudeGeometry(pShape, { depth: D, bevelEnabled: false });
    pv.translate(0, 0, -D / 2);
    const puv = pv.attributes.uv;
    for (let i = 0; i < puv.count; i++) puv.setXY(i, puv.getX(i) / 6, puv.getY(i) / 6);
    const pWall = new THREE.Mesh(pv, tileMat);
    pWall.castShadow = true; pav.add(pWall);
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.7, D + 1.2), gardenStoneMat);
    pCap.position.y = H + 0.35; pav.add(pCap);
    envGroup.add(pav);
  });

  void cityNight;
}

```

## src/three/environment.ts

```ts
import * as THREE from 'three';
import { createRiverSurface } from './water';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  mulberry32, makeStoneTextures, makePaverTextures, makeRoadTexture,
  makeGlowTexture, makeSoftTexture, makeMoonTexture, makeSafavidDomeTexture, makeFacadeMaterials,
} from './textures';
import { buildBulbousDome, buildSafavidMosque } from './mosque';
import { addCityDetails } from './buildings';

export interface EnvironmentHandle {
  dispose: () => void;
  setDay: (d: number) => void;
  waterUniforms: { uTime: { value: number } };
  skyUniforms: { uTime: { value: number } };
  update: (t: number, dt: number) => void;
  benchesPositions: [number, number, number][];
}

/** Set a solid color + aGlow on non-indexed geometry for merging */
function prep(geo: THREE.BufferGeometry, hex: number, glowFn?: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  // strip extra attributes so merge always succeeds
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
  }
  if (!g.attributes.uv) {
    const n = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const ag = new Float32Array(pos.count);
  const c = new THREE.Color(hex);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const v = 0.9 + ((Math.sin(x * 12.7 + y * 7.3 + z * 5.1) + 1) * 0.5) * 0.22;
    col[i * 3] = c.r * v; col[i * 3 + 1] = c.g * v; col[i * 3 + 2] = c.b * v;
    ag[i] = glowFn ? glowFn(x, y, z) : 0;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aGlow', new THREE.BufferAttribute(ag, 1));
  return g;
}

export function buildEnvironment(scene: THREE.Scene): EnvironmentHandle {
  const rnd = mulberry32(12345);
  const envGroup = new THREE.Group(); scene.add(envGroup);
  const cityNight = { value: 1 }; // 1 = city lights on, 0 = day (all city/street lights off)

  // ================= SKY, MOON, STARS =================
  const skyUniforms = {
    uTime: { value: 0 },
    uTop: { value: new THREE.Color(0x020713) },
    uMid: { value: new THREE.Color(0x0a1c3c) },
    uHor: { value: new THREE.Color(0x1b355c) },
    uCity: { value: new THREE.Color(0x5a3822) },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: skyUniforms,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uTop,uMid,uHor,uCity; varying vec3 vDir;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      float noise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uTop, smoothstep(0.22, 0.75, h));
        // city warm glow strongest toward north (-z) horizon
        float cityAmt = (0.55 + 0.45 * (-d.z * 0.7 + d.x * 0.3));
        col += uCity * exp(-max(h,0.0)*16.0) * cityAmt * 0.85;
        // faint Milky Way band
        vec3 md = normalize(vec3(0.55, 0.72, -0.42));
        float band = exp(-pow(dot(d, md)*6.5, 2.0));
        float neb = noise(d*14.0)*0.6 + noise(d*34.0)*0.4;
        col += vec3(0.05,0.075,0.13) * band * neb * smoothstep(0.05,0.35,h) * 0.8;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3600, 48, 32), skyMat);
  sky.renderOrder = -100; envGroup.add(sky);

  // Twinkling stars (3800 points with individual sizes & phases)
  const starCount = 3800;
  const sPos = new Float32Array(starCount * 3), sPhase = new Float32Array(starCount), sSize = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = rnd() * Math.PI * 2;
    const phi = Math.acos(0.02 + rnd() * 0.97);
    const r = 3200;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi);
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    sPhase[i] = rnd() * Math.PI * 2; sSize[i] = 1.0 + rnd() * rnd() * 3.2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: skyUniforms.uTime, uVis: { value: 1 } },
    vertexShader: `
      attribute float aPhase; attribute float aSize; uniform float uTime; uniform float uVis; varying float vA;
      void main(){
        vA = (0.45 + 0.55*sin(uTime*(1.2 + aSize*0.4) + aPhase*7.0)) * (0.5 + aSize*0.18) * uVis;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * 1.7;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vA;
      void main(){
        vec2 c = gl_PointCoord - 0.5; float d = length(c)*2.0;
        float a = exp(-d*d*4.5) * vA;
        gl_FragColor = vec4(vec3(0.82, 0.90, 1.0) * a, a);
      }`,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.layers.set(1);
  stars.renderOrder = -90; envGroup.add(stars);

  // Moon placed on northwest-ish sky so it is visible in main view above the bridge & reflects in water
  const glowTex = makeGlowTexture(), softTex = makeSoftTexture();
  const moonPos = new THREE.Vector3(-560, 235, -640);
  const moonGroup = new THREE.Group(); moonGroup.position.copy(moonPos);
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 32), new THREE.MeshBasicMaterial({ map: makeMoonTexture(), color: new THREE.Color(1.6, 1.65, 1.8), fog: false }));
  moonGroup.add(moonMesh);
  const mHalo1 = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xbcd8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  mHalo1.scale.setScalar(250); moonGroup.add(mHalo1);
  const mHalo2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0x6f9be8, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  mHalo2.scale.set(680, 420, 1); moonGroup.add(mHalo2);
  envGroup.add(moonGroup);

  // Drifting moonlit clouds
  const clouds: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) {
    const sm = new THREE.SpriteMaterial({ map: softTex, color: 0x7c99c9, transparent: true, opacity: 0.08 + rnd() * 0.07, depthWrite: false, fog: false });
    const sp = new THREE.Sprite(sm);
    sp.position.set((rnd() - 0.5) * 2600, 330 + rnd() * 260, (rnd() - 0.5) * 2600);
    sp.scale.set(520 + rnd() * 420, 110 + rnd() * 90, 1);
    clouds.push(sp); envGroup.add(sp);
  }

  // Shooting star (occasional meteor)
  const meteor = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xdcebff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  meteor.layers.set(1);
  meteor.scale.set(28, 4, 1); envGroup.add(meteor);

  // Distant mountain silhouettes: one continuous rugged Zagros ridge ring (not cones!)
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x182238, roughness: 1, flatShading: true });
  {
    const NSEG = 220, R_IN = 1750, R_TOP = 2050;
    const pos: number[] = [], idx: number[] = [];
    const hAt = (a: number) => {
      const southBoost = Math.max(0, Math.sin(a)) * 140; // Soffeh higher to south (+Z)
      return 85 + southBoost * 0.8 + 55 * Math.sin(a * 9 + 0.8) + 36 * Math.sin(a * 23 + 2.1) + 26 * Math.abs(Math.sin(a * 61)) + 20 * (rnd() - 0.5);
    };
    for (let i = 0; i <= NSEG; i++) {
      const a = (i / NSEG) * Math.PI * 2;
      const h = Math.max(45, hAt(a));
      // base point (outer, y=-30), peak point (inner ridge, y=h), outer foothill
      pos.push(Math.cos(a) * (R_TOP + 280), -40, Math.sin(a) * (R_TOP + 280));
      pos.push(Math.cos(a) * R_TOP, h, Math.sin(a) * R_TOP);
      pos.push(Math.cos(a) * (R_IN + 120), h * 0.28, Math.sin(a) * (R_IN + 120));
      pos.push(Math.cos(a) * R_IN, -40, Math.sin(a) * R_IN);
    }
    for (let i = 0; i < NSEG; i++) {
      const b0 = i * 4, b1 = (i + 1) * 4;
      for (let k = 0; k < 3; k++) {
        idx.push(b0 + k, b1 + k, b1 + k + 1, b0 + k, b1 + k + 1, b0 + k + 1);
      }
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    mg.setIndex(idx); mg.computeVertexNormals();
    const mtn = new THREE.Mesh(mg, mountainMat);
    envGroup.add(mtn);
  }

  const riverSurface = createRiverSurface();
  envGroup.add(riverSurface.mesh);
  const waterUniforms = { uTime: riverSurface.uniforms.uTime };

  // ================= EMBANKMENTS, PLATFORMS, PROMENADES, STEPS =================
  const sP = makeStoneTextures(77); sP.map.repeat.set(1 / 4, 1 / 4); sP.bump.repeat.set(1 / 4, 1 / 4);
  const pP = makePaverTextures(); pP.map.repeat.set(1 / 4, 1 / 4); pP.bump.repeat.set(1 / 4, 1 / 4);
  const stoneMat = new THREE.MeshStandardMaterial({ map: sP.map, bumpMap: sP.bump, bumpScale: 0.12, roughness: 0.88, color: 0xd6cbb8 });
  const paverMat = new THREE.MeshStandardMaterial({ map: pP.map, bumpMap: pP.bump, bumpScale: 0.12, roughness: 0.92, color: 0xb8b0a2 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x1a2e1c, roughness: 1 });
  const roadTex = makeRoadTexture();
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88, color: 0xc8d2e0 });

  const metersBox = (w: number, h: number, d: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k; uv.setXY(i, uv.getX(i) * sizes[f][0], uv.getY(i) * sizes[f][1]);
    }
    return g;
  };

  const bankY = 2.0; // promenade level
  const benchesPositions: [number, number, number][] = [];

  [-1, 1].forEach((side) => {
    // Main land mass (top at y = 2.0) from riverbank z=136 outward to z=1300
    const land = new THREE.Mesh(metersBox(3400, 6, 1200), grassMat);
    land.position.set(0, bankY - 3, side * (136 + 600)); land.receiveShadow = true;
    envGroup.add(land);

    // Stone embankment wall
    const wall = new THREE.Mesh(metersBox(3400, 5, 3.2), stoneMat);
    wall.position.set(0, 0.4, side * 136.5); wall.receiveShadow = true; wall.castShadow = true;
    envGroup.add(wall);

    // Flagstone promenade strip (width 30m along river)
    const promGeo = new THREE.PlaneGeometry(3400, 30);
    const uv = promGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3400, uv.getY(i) * 30);
    const prom = new THREE.Mesh(promGeo, paverMat);
    prom.rotation.x = -Math.PI / 2; prom.position.set(0, bankY + 0.03, side * 151);
    prom.receiveShadow = true; envGroup.add(prom);

    // Low river parapet (broken at stairways) + wide stone steps into the water
    const stairX: number[] = [];
    for (let x = -520; x <= 520; x += 95) if (Math.abs(x) > 26) stairX.push(x);
    stairX.forEach((sx) => {
      for (let s = 0; s < 6; s++) {
        const st = new THREE.Mesh(metersBox(38, 0.34, 1.5), stoneMat);
        st.position.set(sx, bankY - 0.17 - s * 0.32, side * (135.2 - s * 1.25));
        st.receiveShadow = true; st.castShadow = true; envGroup.add(st);
      }
      // people sitting positions on steps handled by life module
    });
    // Continuous low stone coping segments between stairs
    for (let x = -480; x <= 480; x += 12) {
      if (stairX.some(sx => Math.abs(x - sx) < 20)) continue;
      const cp = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.48, 0.6), stoneMat);
      cp.position.set(x, bankY + 0.25, side * 137.2); envGroup.add(cp);
    }

    // Riverfront road along X at |z| = 171 (width 14m)
    const road = new THREE.Mesh(new THREE.PlaneGeometry(2600, 14), roadMat);
    road.rotation.x = -Math.PI / 2; road.position.set(0, bankY + 0.06, side * 171);
    road.receiveShadow = true; envGroup.add(road);
    // Sidewalk curbs
    [163, 179].forEach(zz => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(2600, 0.2, 1.6), stoneMat);
      curb.position.set(0, bankY + 0.08, side * zz); curb.receiveShadow = true; envGroup.add(curb);
    });

    // Benches along promenade facing river
    for (let x = -420; x <= 420; x += 26) {
      if (Math.abs(x) < 24) continue;
      benchesPositions.push([x, bankY, side * 145]);
    }
  });

  // ================= CHAHARBAGH BOULEVARD (along Z on both banks, axis of bridge) =================
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x202830, roughness: 0.45, metalness: 0.75 });
  const lampGlobeMat = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffcf7d, emissiveIntensity: 3.4, roughness: 0.3 });
  const lampHaloMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffc978, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });

  // Ornate Isfahan double-globe street lamps via InstancedMesh
  interface LampSpot { x: number; y: number; z: number; scale: number; }
  const lampSpots: LampSpot[] = [];
  [-1, 1].forEach(side => {
    for (let x = -640; x <= 640; x += 26) {
      lampSpots.push({ x, y: bankY, z: side * 164.5, scale: 1.0 });
      if (Math.abs(x) > 28) lampSpots.push({ x: x + 13, y: bankY, z: side * 141.5, scale: 0.72 });
    }
    // Chaharbagh boulevard ornate lamps along promenade
    for (let z = 196; z <= 880; z += 26) {
      lampSpots.push({ x: -9.5, y: bankY, z: side * z, scale: 1.0 });
      lampSpots.push({ x: 9.5, y: bankY, z: side * z, scale: 1.0 });
      lampSpots.push({ x: -29, y: bankY, z: side * (z + 13), scale: 1.05 });
      lampSpots.push({ x: 29, y: bankY, z: side * (z + 13), scale: 1.05 });
    }
  });
  const lampPoleGeo = new THREE.CylinderGeometry(0.07, 0.14, 6.2, 8); lampPoleGeo.translate(0, 3.1, 0);
  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, lampPoleMat, lampSpots.length * 2);
  const lampGlobeGeo = new THREE.SphereGeometry(0.34, 12, 10);
  const lampGlobes = new THREE.InstancedMesh(lampGlobeGeo, lampGlobeMat, lampSpots.length * 2);
  const lm = new THREE.Matrix4(), ls = new THREE.Vector3(), lq = new THREE.Quaternion(), lp = new THREE.Vector3();
  lampSpots.forEach((sp, i) => {
    [-1, 1].forEach((dx, k) => {
      ls.setScalar(sp.scale);
      lm.compose(lp.set(sp.x + dx * 0.65 * sp.scale, sp.y, sp.z), lq, ls);
      // pole single at center, globes two -> compose custom:
      if (k === 0) lm.compose(lp.set(sp.x, sp.y, sp.z), lq, ls);
      else { lm.makeScale(0, 0, 0); }
      lampPoles.setMatrixAt(i * 2 + k, lm);
      ls.setScalar(sp.scale);
      lm.compose(lp.set(sp.x + dx * 0.62 * sp.scale, sp.y + 6.25 * sp.scale, sp.z), lq, ls);
      lampGlobes.setMatrixAt(i * 2 + k, lm);
      // glow sprite (single merged via sprite group — sprites not instanced here, use Points for halos!)
    });
  });
  envGroup.add(lampPoles, lampGlobes);

  // All streetlamp halos rendered with ONE Points draw call using custom soft point shader!
  const haloPos = new Float32Array(lampSpots.length * 2 * 3);
  let hi = 0;
  lampSpots.forEach(sp => {
    [-1, 1].forEach(dx => {
      haloPos[hi++] = sp.x + dx * 0.62 * sp.scale;
      haloPos[hi++] = sp.y + 6.25 * sp.scale;
      haloPos[hi++] = sp.z;
    });
  });
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
  const haloPtsMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { tMap: { value: glowTex }, uNight: cityNight },
    vertexShader: `void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = clamp(2100.0 / max(-mv.z, 1.0), 3.0, 96.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D tMap; uniform float uNight; void main(){ vec4 c = texture2D(tMap, gl_PointCoord); gl_FragColor = vec4(vec3(1.0,0.76,0.38)*c.a*0.65*uNight, c.a*0.5*uNight); }`,
  });
  envGroup.add(new THREE.Points(haloGeo, haloPtsMat));
  void lampHaloMat;

  const fountainJetMats: THREE.MeshBasicMaterial[] = [];
  const rillMats: THREE.MeshStandardMaterial[] = [];
  // Chaharbagh avenues + central pedestrian esplanade with water rill!
  [-1, 1].forEach(side => {
    // Esplanade floor
    const esp = new THREE.Mesh(new THREE.PlaneGeometry(20, 740), paverMat);
    esp.rotation.x = -Math.PI / 2; esp.position.set(0, bankY + 0.04, side * (166 + 370)); esp.receiveShadow = true;
    envGroup.add(esp);
    // Water channel down the center of Chaharbagh (historical feature!)
    const chGeo = new THREE.PlaneGeometry(2.6, 720);
    const chMat = new THREE.MeshStandardMaterial({ color: 0x123a52, roughness: 0.15, metalness: 0.8, emissive: 0x1a4a66, emissiveIntensity: 0.35 });
    rillMats.push(chMat);
    const ch = new THREE.Mesh(chGeo, chMat);
    ch.rotation.x = -Math.PI / 2; ch.position.set(0, bankY + 0.09, side * (178 + 360)); envGroup.add(ch);
    // Fountain jets along the rill
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.42 });
    fountainJetMats.push(jetMat);
    for (let z = 190; z < 880; z += 18) {
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.5, 8), jetMat);
      jet.position.set(0, bankY + 0.7, side * z); envGroup.add(jet);
    }
    // Two carriage roads on each side of Chaharbagh (x from ±11 to ±28)
    [-1, 1].forEach(sx => {
      const rGeo = new THREE.PlaneGeometry(17, 740);
      const uv = rGeo.attributes.uv; // orient dashes along length (y -> z)
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 36, uv.getY(i));
      const r = new THREE.Mesh(rGeo, roadMat);
      r.rotation.x = -Math.PI / 2; r.position.set(sx * 19.5, bankY + 0.05, side * (166 + 370)); r.receiveShadow = true;
      envGroup.add(r);
      // Sidewalks between road & buildings
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(32, 740), paverMat);
      sw.rotation.x = -Math.PI / 2; sw.position.set(sx * 44, bankY + 0.035, side * (166 + 370)); sw.receiveShadow = true;
      envGroup.add(sw);
    });
  });

  // Localized warm lights for city/banks/trees ONLY (kept far from bridge so bridge gets MOONLIGHT ONLY!)
  const warmBankLights: THREE.PointLight[] = [];
  [-1, 1].forEach(side => {
    [-235, -85, 85, 235].forEach(x => {
      const l = new THREE.PointLight(0xffc477, 900, 90, 1.8);
      l.position.set(x, bankY + 7, side * 147); l.userData.baseIntensity = l.intensity; envGroup.add(l); warmBankLights.push(l);
    });
    // Chaharbagh boulevard warm pools (distance 48 so never reach bridge!)
    [232].forEach(z => {
      const l = new THREE.PointLight(0xffd18a, 1100, 48, 1.8);
      l.position.set(0, bankY + 8, side * z); l.userData.baseIntensity = l.intensity; envGroup.add(l); warmBankLights.push(l);
    });
  });

  // ================= TREES (plane trees چنار, willows بید مجنون, cypress سرو) =================
  const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, color: 0xd4e8c8 });
  leafMat.color.setHex(0xffffff);
  leafMat.onBeforeCompile = (shader) => {
    shader.uniforms.uCityNight = cityNight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uCityNight; varying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.055, 0.085, 0.025) * vGlow * uCityNight;');
  };

  // Plane tree (Chenar) prototype: trunk + branches (bark) & broad multi-blob crown (foliage with uplight aGlow)
  function makePlaneTreeProto(seed: number) {
    const r = mulberry32(seed);
    const bParts: THREE.BufferGeometry[] = [], fParts: THREE.BufferGeometry[] = [];
    const trunk = new THREE.CylinderGeometry(0.26, 0.48, 4.8, 7); trunk.translate(0, 2.4, 0);
    bParts.push(prep(trunk, 0x6b5f4c, (_x, y) => (y < 2 ? 0.08 : 0.04)));
    for (let b = 0; b < 4; b++) {
      const br = new THREE.CylinderGeometry(0.08, 0.2, 3.6, 5);
      br.rotateZ((b % 2 === 0 ? 1 : -1) * (0.45 + r() * 0.3));
      br.rotateY(b * 1.7);
      br.translate(Math.cos(b * 1.7) * 1.1, 5.3, Math.sin(b * 1.7) * 1.1);
      bParts.push(prep(br, 0x625645));
    }
    const blobs: [number, number, number, number][] = [
      [0, 7.5, 0, 2.5], [2.8, 6.7, 1.4, 2.3], [-2.7, 6.8, -1.3, 2.4],
      [0.9, 6.2, -2.8, 2.2], [-1.6, 6.2, 2.7, 2.3], [2.1, 8.8, -1.5, 2.2],
      [-1.9, 8.6, 1.5, 2.15], [0.3, 9.5, 0.2, 2.2], [3.2, 5.8, -1.8, 1.7], [-3.3, 5.9, 1.6, 1.8],
    ];
    blobs.forEach(([x, y, z, rad], idx) => {
      const ig = new THREE.IcosahedronGeometry(rad, 2);
      const p = ig.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const nz = Math.sin(vx * 2.7 + idx) * Math.cos(vz * 2.3 - vy * 1.9) * 0.28 + Math.sin(vx * 6.1 + vz * 5.3) * 0.1;
        p.setXYZ(i, vx * (1 + nz), vy * 0.78 * (1 + nz * 0.8), vz * (1 + nz));
      }
      ig.computeVertexNormals();
      ig.translate(x, y, z);
      const shade = idx % 3 === 0 ? 0x366b31 : idx % 3 === 1 ? 0x285628 : 0x447a38;
      fParts.push(prep(ig, shade, (_vx, vy) => {
        const low = Math.max(0, 1 - (vy - 4.0) / 6.5);
        return 0.25 + low * 0.75;
      }));
    });
    return { bark: mergeGeometries(bParts)!, foliage: mergeGeometries(fParts)! };
  }

  // Weeping willow prototype (drooping foliage strands hanging down over water)
  function makeWillowProto() {
    const bParts: THREE.BufferGeometry[] = [], fParts: THREE.BufferGeometry[] = [];
    const r = mulberry32(77);
    const tr = new THREE.CylinderGeometry(0.22, 0.42, 3.8, 7); tr.rotateZ(0.22); tr.translate(0.35, 1.9, 0);
    bParts.push(prep(tr, 0x4a3d30));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + r() * 0.3;
      const rad = 1.4 + (i % 4) * 0.85 + r() * 0.5;
      const h = 4.6 + r() * 2.2;
      const g = new THREE.CylinderGeometry(0.85, 0.22, h, 6, 2);
      g.translate(0, -h / 2, 0); // top of strand at y=0, hangs down to -h
      g.rotateZ((r() - 0.5) * 0.22);
      g.translate(Math.cos(a) * rad, 6.9 + r() * 0.8, Math.sin(a) * rad);
      fParts.push(prep(g, i % 2 ? 0x3f7238 : 0x4b8240, (_x, y) => 0.15 + Math.max(0, 1 - y / 6) * 0.35));
    }
    const crown = new THREE.SphereGeometry(3.2, 12, 8); crown.scale(1, 0.52, 1); crown.translate(0, 6.9, 0);
    fParts.push(prep(crown, 0x4a803d, () => 0.28));
    return { bark: mergeGeometries(bParts)!, foliage: mergeGeometries(fParts)! };
  }

  // Cypress prototype (tall slim dark cypress for Persian gardens)
  function makeCypressProto() {
    const bParts: THREE.BufferGeometry[] = [], fParts: THREE.BufferGeometry[] = [];
    const tr = new THREE.CylinderGeometry(0.1, 0.18, 1.2, 6); tr.translate(0, 0.6, 0);
    bParts.push(prep(tr, 0x3d2f22));
    const c1 = new THREE.ConeGeometry(1.35, 11.5, 10); c1.translate(0, 6.5, 0);
    fParts.push(prep(c1, 0x1d3b25, (_x, y) => Math.max(0, 1 - y / 8) * 0.25));
    return { bark: mergeGeometries(bParts)!, foliage: mergeGeometries(fParts)! };
  }

  const planePositions: { x: number; z: number; s: number; rot: number }[] = [];
  const willowPositions: { x: number; z: number; s: number; rot: number }[] = [];
  const cypressPositions: { x: number; z: number; s: number }[] = [];

  [-1, 1].forEach(side => {
    // Promenade rows & street rows of plane trees
    for (let x = -640; x <= 640; x += 15.5) {
      if (Math.abs(x) < 24) continue; // keep bridge causeway & Chaharbagh axis clear!
      const xx = x + (rnd() - 0.5) * 3;
      planePositions.push({ x: xx, z: side * 150 + (rnd() - 0.5) * 2, s: 0.85 + rnd() * 0.4, rot: rnd() * 6.28 });
      if (rnd() > 0.25) planePositions.push({ x: xx + 6, z: side * 160.5 + (rnd() - 0.5) * 1.5, s: 0.9 + rnd() * 0.35, rot: rnd() * 6.28 });
    }
    // Weeping willows along river edge (drooping over water, near stairs gaps!)
    for (let x = -660; x <= 660; x += 21) {
      if (Math.abs(x) < 26) continue;
      willowPositions.push({ x: x + (rnd() - 0.5) * 5, z: side * 137.8, s: 0.9 + rnd() * 0.45, rot: rnd() * 6.28 });
    }
    // Chaharbagh plane tree avenues (double rows along boulevard — famous view!)
    for (let z = 190; z <= 920; z += 17) {
      [-15.5, 15.5, -31.5, 31.5].forEach(lx => {
        planePositions.push({ x: lx + (rnd() - 0.5) * 1.2, z: side * z + (rnd() - 0.5) * 2, s: 1.05 + rnd() * 0.3, rot: rnd() * 6.28 });
      });
    }
    // Garden trees behind streets & cypresses around historic pavilions
    for (let i = 0; i < 160; i++) {
      const gx = (rnd() - 0.5) * 1200;
      if (Math.abs(gx) < 52) continue;
      const gz = side * (192 + rnd() * 420);
      planePositions.push({ x: gx, z: gz, s: 0.9 + rnd() * 0.55, rot: rnd() * 6.28 });
      if (i % 3 === 0) cypressPositions.push({ x: gx + 9, z: gz + 4, s: 0.9 + rnd() * 0.4 });
    }
    for (let z = 210; z <= 800; z += 34) {
      cypressPositions.push({ x: -44, z: side * z, s: 1.1 }); cypressPositions.push({ x: 44, z: side * (z + 15), s: 1.1 });
    }
  });

  function instantiateTrees(proto: { bark: THREE.BufferGeometry; foliage: THREE.BufferGeometry }, list: { x: number; z: number; s: number; rot?: number }[]) {
    const n = list.length;
    const bm = new THREE.InstancedMesh(proto.bark, barkMat, n);
    const fm = new THREE.InstancedMesh(proto.foliage, leafMat, n);
    bm.castShadow = true; fm.castShadow = true; fm.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sv = new THREE.Vector3();
    list.forEach((p, i) => {
      e.set(0, p.rot || 0, 0); q.setFromEuler(e);
      v.set(p.x, bankY, p.z); sv.setScalar(p.s);
      m.compose(v, q, sv);
      bm.setMatrixAt(i, m); fm.setMatrixAt(i, m);
    });
    envGroup.add(bm, fm);
  }
  instantiateTrees(makePlaneTreeProto(11), planePositions);
  instantiateTrees(makePlaneTreeProto(22), planePositions.filter((_, i) => i % 3 === 0).map(p => ({ ...p, x: p.x + 5.5, z: p.z + 5 })));
  instantiateTrees(makeWillowProto(), willowPositions);
  instantiateTrees(makeCypressProto(), cypressPositions.map(c => ({ ...c, rot: rnd() * 3 })));

  // Benches along river promenades (wood slats + dark legs via instancing)
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x6a4527, roughness: 0.8 });
  const benchLegMat = lampPoleMat;
  const seatGeo = new THREE.BoxGeometry(2.3, 0.1, 0.65), backGeo = new THREE.BoxGeometry(2.3, 0.55, 0.08), legGeo = new THREE.BoxGeometry(0.12, 0.48, 0.55);
  const bSeats = new THREE.InstancedMesh(seatGeo, benchWoodMat, benchesPositions.length);
  const bBacks = new THREE.InstancedMesh(backGeo, benchWoodMat, benchesPositions.length);
  const bLegs = new THREE.InstancedMesh(legGeo, benchLegMat, benchesPositions.length * 2);
  benchesPositions.forEach(([x, y, z], i) => {
    const side = z > 0 ? 1 : -1;
    m4Set(bSeats, i, x, y + 0.48, z, 0);
    m4Set(bBacks, i, x, y + 0.82, z + side * 0.3, 0);
    m4Set(bLegs, i * 2, x - 0.95, y + 0.24, z, 0);
    m4Set(bLegs, i * 2 + 1, x + 0.95, y + 0.24, z, 0);
  });
  envGroup.add(bSeats, bBacks, bLegs);

  // ================= CITY BUILDINGS (lit windows, lit shopfronts, rooftop detail) =================
  const facMats = makeFacadeMaterials(cityNight);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.95 });
  const buckets = [
    { h: 13, count: 95, mats: [facMats[0], facMats[4]] },
    { h: 20, count: 85, mats: [facMats[1], facMats[5]] },
    { h: 30, count: 70, mats: [facMats[2]] },
    { h: 46, count: 45, mats: [facMats[3]] },
    { h: 62, count: 26, mats: [facMats[2]] },
  ];
  interface BldInfo { x: number; z: number; w: number; d: number; h: number; rot: number }
  const placed: BldInfo[] = [];

  // Place buildings on a loose city grid on both banks avoiding Chaharbagh axis & riverfront promenade
  buckets.forEach(bk => {
    const bw = 20; // nominal width -> UV scaled for 6 windows across ~20m, 12 floors over h
    const boxG = new THREE.BoxGeometry(1, 1, 1);
    const uv = boxG.attributes.uv;
    const vRep = bk.h / (12 * 3.1); // 12 floors in texture; floor height ~3.1m
    for (let i = 0; i < uv.count; i++) {
      // sides vs top/bottom groups handled by material index; scale all u/v so side faces repeat properly
      uv.setXY(i, uv.getX(i) * (bw / 20), uv.getY(i) * vRep);
    }
    // Top faces UV (0..1) doesn't matter since roofMat has no map!
    const spots: BldInfo[] = [];
    for (let attempt = 0; attempt < bk.count * 8 && spots.length < bk.count; attempt++) {
      const side = rnd() > 0.5 ? 1 : -1;
      const bx = (rnd() - 0.5) * 1750;
      const bz = side * (210 + rnd() * rnd() * 890);
      // Keep Chaharbagh corridor & building setbacks open, avoid overlapping placed buildings
      if (Math.abs(bx) < 66 && Math.abs(bz) < 920) continue;
      // Keep clear plaza around the Safavid Shah Mosque at (-330, -890)
      if (Math.abs(bx + 330) < 145 && Math.abs(bz + 890) < 130) continue;
      // Sparse grid rows so avenues stay open
      const rowBlock = Math.abs(((Math.abs(bz) - 188) % 78) - 39) < 27;
      if (rowBlock && Math.abs(bx) % 95 > 32) continue;
      const w = 14 + rnd() * 16, d = 14 + rnd() * 14;
      if (placed.some(p => Math.abs(p.x - bx) < (p.w + w) * 0.55 + 4 && Math.abs(p.z - bz) < (p.d + d) * 0.55 + 4)) continue;
      const info: BldInfo = { x: bx, z: bz, w, d, h: bk.h * (0.92 + rnd() * 0.16), rot: 0 };
      placed.push(info); spots.push(info);
    }
    bk.mats.forEach((mat, mi) => {
      const sub = spots.filter((_, idx) => idx % bk.mats.length === mi);
      if (!sub.length) return;
      const im = new THREE.InstancedMesh(boxG, [mat, mat, roofMat, roofMat, mat, mat], sub.length);
      im.castShadow = true; im.receiveShadow = true;
      sub.forEach((s, i) => {
        m4Set(im, i, s.x, bankY + s.h / 2, s.z, 1, s.w, s.h, s.d);
      });
      envGroup.add(im);
    });
  });

  // Rooftop boxes / water tanks / stair bulkheads (InstancedMesh)
  const roofBoxMat = new THREE.MeshStandardMaterial({ color: 0x3c3f48, roughness: 0.95 });
  const rbCount = Math.min(420, placed.length * 2);
  const rBoxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), roofBoxMat, rbCount);
  for (let i = 0; i < rbCount; i++) {
    const b = placed[i % placed.length];
    m4Set(rBoxes, i, b.x + (rnd() - 0.5) * b.w * 0.4, bankY + b.h + 1.2, b.z + (rnd() - 0.5) * b.d * 0.4, 1, 3 + rnd() * 3, 2.4, 3 + rnd() * 3);
  }
  envGroup.add(rBoxes);

  // Lit shopfront strips along riverfront streets & Chaharbagh ground floors (warm storefront glow!)
  const shopTex = makeShopStripTexture();
  const shopMat = new THREE.MeshStandardMaterial({
    map: shopTex, emissiveMap: shopTex, emissive: 0xffffff, emissiveIntensity: 1.35, roughness: 0.8, color: 0xd8c8b8,
  });
  shopMat.onBeforeCompile = (sh) => {
    sh.uniforms.uCityNight = cityNight;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uCityNight;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float sLit = smoothstep(0.12, 0.5, max(emissiveColor.r, max(emissiveColor.g, emissiveColor.b)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.072, 0.10), sLit * (1.0 - uCityNight));
        totalEmissiveRadiance *= uCityNight;
      `);
  };
  const shopSideMat = new THREE.MeshStandardMaterial({ color: 0x3c3329, roughness: 0.9 });
  const shopBuildings: { x: number; z: number; w: number; d: number; rotY: number }[] = [];
  [-1, 1].forEach(side => {
    for (let x = -760; x <= 760; x += 38) {
      if (Math.abs(x) < 58) continue;
      shopBuildings.push({ x, z: side * 187, w: 34, d: 12, rotY: side > 0 ? Math.PI : 0 });
    }
    // Chaharbagh storefront blocks along boulevard (long side along Z at x = ±54 facing roads)
    for (let z = 222; z <= 860; z += 46) {
      [-55, 55].forEach(xx => shopBuildings.push({ x: xx, z: side * z, w: 36, d: 15, rotY: (xx > 0 ? -1 : 1) * Math.PI / 2 }));
    }
  });
  const sbGeo = new THREE.BoxGeometry(1, 1, 1);
  const sbuv = sbGeo.attributes.uv;
  for (let i = 16; i < 32; i++) sbuv.setX(i, sbuv.getX(i) * 2.25); // 2.25x8=18 shops along 36m facade
  const sbInst = new THREE.InstancedMesh(sbGeo, [shopMat, shopMat, shopSideMat, shopSideMat, shopMat, shopMat], shopBuildings.length);
  shopBuildings.forEach((s, i) => {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(s.x, bankY + 2.7, s.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rotY),
      new THREE.Vector3(s.w, 5.4, s.d),
    );
    sbInst.setMatrixAt(i, m);
  });
  envGroup.add(sbInst);

  // ================= HISTORIC SAFAVID BUILDINGS WITH ARCH VERANDAS + MOSQUE DOME & MINARETS =================
  const histBrick = new THREE.MeshStandardMaterial({ color: 0xb88e5c, roughness: 0.9 });
  const warmArchMat = new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0xffa040, emissiveIntensity: 1.8, roughness: 0.7 });

  // Balconies, cornices, badgir windcatcher houses, brick domes & Chaharbagh garden details
  addCityDetails(envGroup, placed, rnd, bankY, cityNight, warmArchMat);

  const pavDomePair = makeSafavidDomeTexture();
  const pavGoldMat = new THREE.MeshStandardMaterial({ color: 0xf0c969, metalness: 0.85, roughness: 0.25, emissive: 0x8a5f14, emissiveIntensity: 0.2 });

  function makeSafavidPavilion(x: number, z: number, rotY: number) {
    const g = new THREE.Group(); g.position.set(x, bankY, z); g.rotation.y = rotY;
    const W = 56, H = 15, D = 26;
    const body = new THREE.Mesh(metersBox(W, H, D), histBrick);
    body.position.y = H / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
    // Pointed arch veranda facade in front with warm glowing arcade
    const fs = new THREE.Shape();
    fs.moveTo(-W / 2 - 1, 0); fs.lineTo(W / 2 + 1, 0); fs.lineTo(W / 2 + 1, H + 2); fs.lineTo(-W / 2 - 1, H + 2); fs.closePath();
    for (let a = 0; a < 7; a++) {
      const cx = -W / 2 + 4.5 + a * 8.3;
      const hp = new THREE.Path();
      hp.moveTo(cx - 2.6, 0.3); hp.lineTo(cx - 2.6, 5.5); hp.quadraticCurveTo(cx - 2.2, 8.8, cx, 10.2); hp.quadraticCurveTo(cx + 2.2, 8.8, cx + 2.6, 5.5); hp.lineTo(cx + 2.6, 0.3); hp.closePath();
      fs.holes.push(hp);
    }
    const fGeo = new THREE.ExtrudeGeometry(fs, { depth: 2.5, bevelEnabled: false });
    const facade = new THREE.Mesh(fGeo, histBrick); facade.position.set(0, 0, D / 2); facade.castShadow = true; g.add(facade);
    // Warm lit interior behind arches (glowing veranda hall)
    const glowWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H - 2), warmArchMat);
    glowWall.position.set(0, (H - 2) / 2, D / 2 - 0.4); g.add(glowWall);
    // Cornice & refined bulbous turquoise dome with golden finial
    const roofC = new THREE.Mesh(metersBox(W + 2, 1.0, D + 4), histBrick); roofC.position.set(0, H + 2.4, 1); g.add(roofC);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.4, 6.2, 24), histBrick); drum.position.y = H + 5.2; g.add(drum);
    const pavDome = buildBulbousDome(9.2, 14.5, pavDomePair, pavGoldMat, 0.3);
    pavDome.position.y = H + 8.1; g.add(pavDome);
    envGroup.add(g);
  }
  makeSafavidPavilion(-135, -310, Math.PI * 0.42);
  makeSafavidPavilion(145, -355, -Math.PI * 0.42);
  makeSafavidPavilion(-140, 335, Math.PI * 0.58);
  makeSafavidPavilion(150, 390, -Math.PI * 0.58);

  // Authentic Safavid Mosque inspired by Shah Mosque (Masjid-e Shah) in Isfahan
  const mosque = buildSafavidMosque(histBrick);
  mosque.group.position.set(-330, bankY, -890);
  envGroup.add(mosque.group);

  // ================= DISTANT KHAJU BRIDGE (پل خواجو) — lit warm far downriver along river =================
  const khajuGlowSprites: THREE.SpriteMaterial[] = [];
  const khajuMats: THREE.MeshStandardMaterial[] = [];
  const khaju = new THREE.Group(); khaju.position.set(-1120, 0, 0);
  {
    const shape = new THREE.Shape();
    const KL = 272, KH = 14;
    shape.moveTo(-KL / 2, -1); shape.lineTo(KL / 2, -1); shape.lineTo(KL / 2, KH); shape.lineTo(-KL / 2, KH); shape.closePath();
    const nK = 23, sp = KL / nK;
    for (let i = 0; i < nK; i++) {
      const cx = -KL / 2 + (i + 0.5) * sp, r = 3.4;
      const hp = new THREE.Path();
      hp.moveTo(cx - r, -0.5); hp.lineTo(cx - r, 3.4); hp.absarc(cx, 3.4, r, Math.PI, 0, true); hp.lineTo(cx + r, -0.5); hp.closePath();
      shape.holes.push(hp);
    }
    const kg = new THREE.ExtrudeGeometry(shape, { depth: 12, bevelEnabled: false, curveSegments: 8 });
    kg.translate(0, 0, -6); kg.rotateY(Math.PI / 2);
    const kArchMat = new THREE.MeshStandardMaterial({ color: 0xff9a40, emissive: 0xff7a20, emissiveIntensity: 0.75 });
    kArchMat.userData.baseEmissive = 0.75; khajuMats.push(kArchMat);
    const km = new THREE.Mesh(kg, [new THREE.MeshStandardMaterial({ color: 0x5c4c38, roughness: 0.9 }), kArchMat]);
    khaju.add(km);
    // Upper row of smaller openings glow & central pavilion (شاه‌نشین)
    const kUpperMat = new THREE.MeshStandardMaterial({ color: 0x9a7d58, emissive: 0xff9040, emissiveIntensity: 0.12, roughness: 0.9 });
    kUpperMat.userData.baseEmissive = 0.12; khajuMats.push(kUpperMat);
    const upperRow = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, KL), kUpperMat);
    upperRow.position.set(0, 15.8, 0); khaju.add(upperRow);
    const kPavMat = new THREE.MeshStandardMaterial({ color: 0x6e5840, emissive: 0xff9040, emissiveIntensity: 0.18 });
    kPavMat.userData.baseEmissive = 0.18; khajuMats.push(kPavMat);
    const pav = new THREE.Mesh(new THREE.BoxGeometry(18, 9, 26), kPavMat);
    pav.position.set(0, 22, 0); khaju.add(pav);
    const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(17, 5, 8), new THREE.MeshStandardMaterial({ color: 0x6a523a, roughness: 0.9 }));
    pavRoof.position.set(0, 29, 0); pavRoof.rotation.y = Math.PI / 8; pavRoof.scale.set(0.75, 1, 1.5); khaju.add(pavRoof);
    // Warm glow sprites along Khaju arches
    for (let z = -125; z <= 125; z += 23) {
      const sm = new THREE.SpriteMaterial({ map: glowTex, color: 0xffaa44, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
      khajuGlowSprites.push(sm);
      const s = new THREE.Sprite(sm);
      s.position.set(7, 5, z); s.scale.setScalar(11); khaju.add(s);
    }
  }
  envGroup.add(khaju);

  // ================= RIVERSIDE TEA HOUSE (چایخانهٔ سنتی ساحلی) — sits on north bank beside bridge =================
  const teaGroup = new THREE.Group(); teaGroup.position.set(62, bankY, -150); envGroup.add(teaGroup);
  const teaLanternSprites: THREE.SpriteMaterial[] = [];
  let tlLightRef!: THREE.PointLight;
  const tlLight = { get intensity() { return tlLightRef.intensity; }, set intensity(v: number) { tlLightRef.intensity = v; } };
  {
    // Stone terrace deck slightly over riverbank
    const terr = new THREE.Mesh(metersBox(38, 1.2, 16), stoneMat); terr.position.set(0, -0.3, 0); terr.receiveShadow = true; teaGroup.add(terr);
    // Brick tea house building with warm arched facade
    const ts = new THREE.Shape();
    ts.moveTo(-14, 0); ts.lineTo(14, 0); ts.lineTo(14, 8.5); ts.lineTo(-14, 8.5); ts.closePath();
    for (let i = 0; i < 4; i++) {
      const cx = -9.5 + i * 6.3, r = 2.1;
      const hp = new THREE.Path();
      hp.moveTo(cx - r, 0.3); hp.lineTo(cx - r, 3.4); hp.quadraticCurveTo(cx - r * 0.7, 5.6, cx, 6.1); hp.quadraticCurveTo(cx + r * 0.7, 5.6, cx + r, 3.4); hp.lineTo(cx + r, 0.3); hp.closePath();
      ts.holes.push(hp);
    }
    const tg = new THREE.ExtrudeGeometry(ts, { depth: 16, bevelEnabled: false }); tg.translate(0, 0, -8);
    const tm = new THREE.Mesh(tg, histBrick); tm.position.set(0, 0.3, -2); tm.castShadow = true; tm.receiveShadow = true; teaGroup.add(tm);
    const teaGlowMat = new THREE.MeshStandardMaterial({ color: 0xffcb80, emissive: 0xffa040, emissiveIntensity: 2.2 });
    teaGlowMat.userData.baseEmissive = 2.2;
    khajuMats.push(teaGlowMat);
    const interiorGlow = new THREE.Mesh(new THREE.PlaneGeometry(26, 7.5), teaGlowMat);
    interiorGlow.position.set(0, 4, -7.5); teaGroup.add(interiorGlow);
    // Striped awning (crimson & cream Persian stripes)
    const awC = document.createElement('canvas'); awC.width = 256; awC.height = 64;
    const acx = awC.getContext('2d')!;
    for (let x = 0; x < 256; x += 32) { acx.fillStyle = (x / 32) % 2 ? '#8f1f24' : '#e8d8b8'; acx.fillRect(x, 0, 32, 64); }
    const awTex = new THREE.CanvasTexture(awC); awTex.colorSpace = THREE.SRGBColorSpace;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(30, 0.18, 7), new THREE.MeshStandardMaterial({ map: awTex, roughness: 0.85 }));
    awning.position.set(0, 6.4, 7); awning.rotation.x = 0.22; awning.castShadow = true; teaGroup.add(awning);
    // Warm outdoor lantern glow + soft string lights on terrace
    const tl = new THREE.PointLight(0xffaa4d, 700, 42, 1.8); tl.position.set(0, 5, 5); teaGroup.add(tl);
    tlLightRef = tl;
    for (let i = 0; i < 16; i++) {
      const sm = new THREE.SpriteMaterial({ map: glowTex, color: 0xffc068, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      teaLanternSprites.push(sm);
      const s = new THREE.Sprite(sm);
      s.position.set(-14 + i * 1.87, 6.1 - Math.sin((i / 15) * Math.PI) * 0.7, 10.2); s.scale.setScalar(1.8); teaGroup.add(s);
    }
    // Low wooden tables & benches on terrace (tea house tables!)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.8 });
    for (let i = 0; i < 8; i++) {
      const tx = -12 + (i % 4) * 8, tz = 2.5 + Math.floor(i / 4) * 4.2;
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 1.3), woodMat); tbl.position.set(tx, 0.58, tz); tbl.castShadow = true; teaGroup.add(tbl);
      [-1.15, 1.15].forEach(dz => { const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.55), woodMat); bench.position.set(tx, 0.46, tz + dz); teaGroup.add(bench); });
    }
  }

  // Gentle evening river mist drifting just above water (very subtle)
  const mists: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const msp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: 0x8fb8e8, transparent: true, opacity: 0.035 + rnd() * 0.02, depthWrite: false }));
    msp.position.set((rnd() - 0.5) * 900, 2.2 + rnd() * 2, (rnd() - 0.5) * 200);
    msp.scale.set(120 + rnd() * 120, 14 + rnd() * 10, 1);
    mists.push(msp); envGroup.add(msp);
  }

  // ================= DAY / NIGHT =================
  const starUniforms = starMat.uniforms as unknown as { uVis: { value: number } };
  const nTop = new THREE.Color(0x020713), nMid = new THREE.Color(0x0a1c3c), nHor = new THREE.Color(0x1b355c), nCity = new THREE.Color(0x5a3822);
  const dTop = new THREE.Color(0x2c6cc4), dMid = new THREE.Color(0x7fb6ea), dHor = new THREE.Color(0xd9eefa), dCity = new THREE.Color(0x000000);
  const nFog = new THREE.Color(0x081527), dFog = new THREE.Color(0xbcdcec);
  const lampOffColor = new THREE.Color(0xdbe4ec), lampOnColor = new THREE.Color(0xfff0c8);
  function setDay(d: number) {
    const night = 1 - d;
    cityNight.value = night;
    skyUniforms.uTop.value.lerpColors(nTop, dTop, d);
    skyUniforms.uMid.value.lerpColors(nMid, dMid, d);
    skyUniforms.uHor.value.lerpColors(nHor, dHor, d);
    skyUniforms.uCity.value.lerpColors(nCity, dCity, d);
    starUniforms.uVis.value = night;
    moonGroup.visible = d < 0.55;
    riverSurface.setDay(d);
    mosque.setDay(d);
    if (scene.fog) (scene.fog as THREE.FogExp2).color.lerpColors(nFog, dFog, d);

    // All city / street / boulevard lights switch off by day
    lampGlobeMat.emissiveIntensity = 3.4 * night;
    lampGlobeMat.color.lerpColors(lampOffColor, lampOnColor, night);
    warmBankLights.forEach(l => (l.intensity = l.userData.baseIntensity * night));
    rillMats.forEach(m => (m.emissiveIntensity = 0.35 * night));
    fountainJetMats.forEach(m => (m.opacity = 0.22 + 0.20 * night));
    warmArchMat.emissiveIntensity = 1.8 * night;
    tlLight.intensity = 700 * night;
    teaLanternSprites.forEach(m => (m.opacity = 0.9 * night));
    khajuGlowSprites.forEach(m => (m.opacity = 0.32 * night));
    khajuMats.forEach(m => (m.emissiveIntensity = m.userData.baseEmissive * night));
  }

  // ================= ANIMATION =================
  let meteorTimer = 12, meteorLife = -1;
  const meteorStart = new THREE.Vector3(), meteorVel = new THREE.Vector3();

  function update(t: number, dt: number) {
    skyUniforms.uTime.value = t;
    waterUniforms.uTime.value = t;
    clouds.forEach((c, i) => { c.position.x += dt * (4 + (i % 4)); if (c.position.x > 1600) c.position.x = -1600; });
    moonMesh.rotation.y = t * 0.01;
    mists.forEach((m, i) => { m.position.x += dt * (1.5 + (i % 3)); if (m.position.x > 500) m.position.x = -500; });

    // meteor occasionally streaks
    meteorTimer -= dt;
    if (meteorTimer <= 0 && meteorLife < 0) {
      meteorTimer = 18 + rnd() * 22; meteorLife = 0;
      meteorStart.set((rnd() - 0.5) * 1800, 700 + rnd() * 300, -900 - rnd() * 800);
      meteorVel.set(260 + rnd() * 200, -150 - rnd() * 90, 60);
    }
    if (meteorLife >= 0) {
      meteorLife += dt;
      const dur = 1.15, k = meteorLife / dur;
      if (k >= 1) { meteorLife = -1; meteor.material.opacity = 0; }
      else {
        meteor.position.copy(meteorStart).addScaledVector(meteorVel, meteorLife);
        meteor.material.opacity = Math.sin(k * Math.PI) * 0.95;
        meteor.material.rotation = -0.38;
      }
    }
  }

  return { waterUniforms, skyUniforms, update, benchesPositions, setDay, dispose: riverSurface.dispose };
}

function m4Set(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s = 1, sx?: number, sy?: number, sz?: number) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx ?? s, sy ?? s, sz ?? s));
  mesh.setMatrixAt(i, m);
}

function makeShopStripTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b1d24'; ctx.fillRect(0, 0, 512, 128);
  const rnd = mulberry32(777);
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    const lit = rnd() < 0.85;
    if (lit) {
      const warm = rnd() < 0.7;
      ctx.fillStyle = warm ? '#ffca7a' : '#b8dcff';
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
      ctx.fillRect(x + 8, 42, 48, 74);
      ctx.shadowBlur = 0;
      // silhouettes of shelves / clothes inside shop
      ctx.fillStyle = 'rgba(60,35,15,0.45)';
      for (let k = 0; k < 3; k++) ctx.fillRect(x + 12 + k * 15, 64, 9, 46);
      // awning color
      const awn = ['#8b2332', '#1f5c4a', '#244b86', '#b06b1d'][Math.floor(rnd() * 4)];
      ctx.fillStyle = awn; ctx.fillRect(x + 4, 26, 56, 16);
      // glowing sign band above shop
      ctx.fillStyle = rnd() < 0.4 ? '#69e0ff' : '#ff8f4a';
      ctx.fillRect(x + 10, 8, 44, 12);
    } else {
      ctx.fillStyle = '#2d3542'; ctx.fillRect(x + 8, 42, 48, 74);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let s = 42; s < 112; s += 6) ctx.fillRect(x + 8, s, 48, 2);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}

```

## src/three/life.ts

```ts
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from './textures';
import { createSwanBoat, createSwanBoatAssets } from './swanBoat';
import type { BridgeHandle } from './bridge';

interface Walker {
  mesh: THREE.InstancedMesh;
  index: number;
  axis: 'x' | 'z';
  min: number; max: number;
  x: number; y: number; z: number;
  dir: number; speed: number; phase: number;
  baseRot: number;
}

export interface LifeHandle {
  update: (t: number, dt: number) => void;
  setDay: (d: number) => void;
}

function colorGeo(geo: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count;
  const c = new THREE.Color(hex), arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Person faces local +Z direction (sitting shins extend toward +Z) */
function personGeometry(cloth: number, sitting: boolean, skin: number, hair: number, seed: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const pants = new THREE.Color(cloth).multiplyScalar(0.45).getHex();
  const r = mulberry32(seed);
  if (!sitting) {
    [-0.1, 0.1].forEach(dx => {
      const l = new THREE.BoxGeometry(0.14, 0.76, 0.16); l.translate(dx, 0.38, 0); parts.push(colorGeo(l, pants));
    });
    const t = new THREE.BoxGeometry(0.42, 0.56, 0.25); t.translate(0, 1.04, 0); parts.push(colorGeo(t, cloth));
    [-1, 1].forEach(s => {
      const a = new THREE.BoxGeometry(0.1, 0.48, 0.12); a.rotateX((r() - 0.5) * 0.6);
      a.translate(s * 0.27, 1.02, 0.03); parts.push(colorGeo(a, cloth));
    });
    const h = new THREE.SphereGeometry(0.12, 10, 8); h.translate(0, 1.46, 0); parts.push(colorGeo(h, skin));
    const hh = new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); hh.translate(0, 1.475, -0.01); parts.push(colorGeo(hh, hair));
  } else {
    const t = new THREE.BoxGeometry(0.42, 0.54, 0.25); t.translate(0, 0.28, -0.02); parts.push(colorGeo(t, cloth));
    [-1, 1].forEach(s => {
      const arm = new THREE.BoxGeometry(0.1, 0.42, 0.11); arm.translate(s * 0.26, 0.26, 0.02); parts.push(colorGeo(arm, cloth));
      const thigh = new THREE.BoxGeometry(0.14, 0.14, 0.4); thigh.translate(s * 0.11, 0.05, 0.18); parts.push(colorGeo(thigh, pants));
      const shin = new THREE.BoxGeometry(0.13, 0.44, 0.14); shin.translate(s * 0.11, -0.19, 0.35); parts.push(colorGeo(shin, pants));
    });
    const h = new THREE.SphereGeometry(0.12, 10, 8); h.translate(0, 0.7, 0); parts.push(colorGeo(h, skin));
    const hh = new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55); hh.translate(0, 0.715, -0.01); parts.push(colorGeo(hh, hair));
  }
  return mergeGeometries(parts)!;
}

export function buildLife(scene: THREE.Scene, bridge: BridgeHandle, benchSpots: [number, number, number][] = []): LifeHandle {
  const rnd = mulberry32(2024);
  const lifeGroup = new THREE.Group(); scene.add(lifeGroup);
  const peopleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });

  const clothPalette = [0x242936, 0x7a2832, 0x283e64, 0x3d5432, 0xc2ad8a, 0x2b636e, 0x9e5d68, 0xa68235, 0x42444d, 0x584030];
  const hairPalette = [0x1b1614, 0x261d18, 0x151515];
  const standingGeos = clothPalette.map((c, i) => personGeometry(c, false, 0xcfa384, hairPalette[i % 3], 30 + i));
  const sittingGeos = clothPalette.slice(0, 6).map((c, i) => personGeometry(c, true, 0xcea182, hairPalette[i % 3], 60 + i));

  const standLists = standingGeos.map(() => [] as { x: number; y: number; z: number; rotY: number; w?: Omit<Walker, 'mesh' | 'index' | 'x' | 'y' | 'z'> }[]);
  const sitLists = sittingGeos.map(() => [] as { x: number; y: number; z: number; rotY: number }[]);
  const addS = (x: number, y: number, z: number, rotY: number, w?: any) => standLists[Math.floor(rnd() * standLists.length)].push({ x, y, z, rotY, w });
  const addSit = (x: number, y: number, z: number, rotY: number) => sitLists[Math.floor(rnd() * sitLists.length)].push({ x, y, z, rotY });

  const { dims } = bridge;
  const halfL = dims.L / 2;

  // 1. Strolling on 9m central bridge road (world x in [-4.2,4.2], world z along bridge length)
  for (let i = 0; i < 85; i++) {
    const lane = (rnd() - 0.5) * (dims.roadHalfW * 1.85);
    const dir = rnd() > 0.5 ? 1 : -1;
    const z0 = (rnd() - 0.5) * (dims.L - 34);
    addS(lane, dims.deckY, z0, dir > 0 ? 0 : Math.PI, {
      axis: 'z', min: -(halfL - 16), max: halfL - 16, dir, speed: 0.62 + rnd() * 0.55, phase: rnd() * 6.28,
    });
  }
  // Little groups chatting on central road
  for (let g = 0; g < 18; g++) {
    const gz = (rnd() - 0.5) * (dims.L - 56), gx = (rnd() - 0.5) * 6.2;
    for (let k = 0; k < 3; k++) addS(gx + (k - 1) * 0.85, dims.deckY, gz + (k % 2) * 0.5, k === 0 ? 0.1 : Math.PI + (k - 1));
  }

  // 2. Standing inside the 99 gallery alcoves (visible framed by glowing 99 small arches!)
  dims.smallCenters.forEach((sc) => {
    [1, -1].forEach((side) => {
      // World Z of small arch at local x = sc is -sc (bridge rotation.y = PI/2)
      const wz = -sc;
      if (rnd() < 0.62) {
        const cnt = rnd() < 0.45 ? 2 : 1;
        for (let k = 0; k < cnt; k++) {
          const wx = side * (5.62 + rnd() * 0.3);
          const zz = wz + (cnt === 2 ? (k === 0 ? -0.28 : 0.28) : 0);
          const face = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          addS(wx, dims.galleryStepY, zz, face + (rnd() - 0.5) * 0.6);
        }
      }
    });
  });

  // 5. Promenades walkers & people sitting on riverbank steps & Chaharbagh
  const bankY = 2.0;
  [-1, 1].forEach(side => {
    for (let i = 0; i < 52; i++) {
      let x0 = (rnd() - 0.5) * 840;
      if (Math.abs(x0) < 28) x0 += (x0 >= 0 ? 30 : -30);
      const dir = rnd() > 0.5 ? 1 : -1;
      addS(x0, bankY, side * (142 + rnd() * 12), dir > 0 ? Math.PI / 2 : -Math.PI / 2, {
        axis: 'x', min: -440, max: 440, dir, speed: 0.7 + rnd() * 0.6, phase: rnd() * 6.28,
      });
    }
    for (let x = -520; x <= 520; x += 95) {
      if (Math.abs(x) < 28) continue;
      for (let k = 0; k < 7; k++) {
        const step = Math.floor(rnd() * 5);
        const syTop = bankY - 0.32 * step; // matches environment step top formula (bankY - s*0.32)
        const sx = x - 15 + rnd() * 30;
        addSit(sx, syTop, side * (135.2 - step * 1.25 + 0.15), side > 0 ? Math.PI : 0);
      }
    }
    for (let i = 0; i < 28; i++) {
      const dir = rnd() > 0.5 ? 1 : -1;
      const lane = (2.6 + rnd() * 5.0) * (rnd() > 0.5 ? 1 : -1);
      const z0 = side * (200 + rnd() * 330);
      addS(lane, bankY, z0, dir > 0 ? 0 : Math.PI, {
        axis: 'z', min: side > 0 ? 195 : -555, max: side > 0 ? 555 : -195, dir, speed: 0.7 + rnd() * 0.5, phase: rnd() * 6.28,
      });
    }
  });

  // People sitting on promenade wooden benches facing Zayanderud!
  benchSpots.forEach(([bx, by, bz], i) => {
    if (i % 2 === 0) return;
    const side = bz > 0 ? 1 : -1;
    const rot = side > 0 ? Math.PI : 0;
    if (rnd() < 0.65) addSit(bx - 0.5, by + 0.5, bz - side * 0.06, rot);
    if (rnd() < 0.5) addSit(bx + 0.55, by + 0.5, bz - side * 0.06, rot);
  });

  // Tea house guests (teaGroup at (62, bankY, -150))
  for (let i = 0; i < 10; i++) {
    const tx = 62 - 12 + (i % 4) * 8, tz = -150 + 2.5 + Math.floor(i / 4) * 4.2;
    addSit(tx - 0.5, bankY + 0.32, tz - 1.05, 0);
    addSit(tx + 0.5, bankY + 0.32, tz + 1.05, Math.PI);
  }

  const walkers: Walker[] = [];
  standLists.forEach((list, gi) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(standingGeos[gi], peopleMat, list.length);
    im.frustumCulled = false; im.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    list.forEach((it, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rotY);
      m.compose(p.set(it.x, it.y, it.z), q, s);
      im.setMatrixAt(i, m);
      if (it.w) walkers.push({ ...it.w, mesh: im, index: i, x: it.x, y: it.y, z: it.z });
    });
    lifeGroup.add(im);
  });
  sitLists.forEach((list, gi) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(sittingGeos[gi], peopleMat, list.length);
    im.frustumCulled = false; im.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
    list.forEach((it, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rotY);
      m.compose(new THREE.Vector3(it.x, it.y, it.z), q, s);
      im.setMatrixAt(i, m);
    });
    lifeGroup.add(im);
  });

  // ================= SWAN PEDAL BOATS ON ZAYANDERUD =================
  const swanAssets = createSwanBoatAssets();
  const boats: { g: THREE.Group; paddleWheel: THREE.Group; cx: number; cz: number; rx: number; rz: number; a: number; w: number; phase: number }[] = [];

  for (let i = 0; i < 14; i++) {
    const withCanopy = i % 2 === 0;
    const swan = createSwanBoat(swanAssets, i, withCanopy);
    let cx: number, cz: number, rx: number, rz: number, a: number;
    if (i < 3) {
      // Gently gliding in the foreground east river stretch so the swan silhouette reads right on load
      cx = 72 + i * 16;
      cz = 48 + (i - 1) * 18;
      rx = 26 + i * 6;
      rz = 20 + i * 4;
      a = i * 2.1 + 0.4;
    } else {
      const zone = i % 2 === 0 ? 1 : -1;
      cx = zone * (178 + rnd() * 50);
      cz = (rnd() - 0.5) * 20;
      rx = 82 + rnd() * 32; // cx - rx >= 64 -> safely clear of bridge & platforms (|world x| < 12)!
      rz = 48 + rnd() * 42;
      a = rnd() * Math.PI * 2;
    }
    lifeGroup.add(swan.group);
    boats.push({
      g: swan.group,
      paddleWheel: swan.paddleWheel,
      cx,
      cz,
      rx,
      rz,
      a,
      w: (0.011 + rnd() * 0.008) * (rnd() > 0.5 ? 1 : -1),
      phase: rnd() * 6,
    });
  }

  // ================= CARS ON RIVER ROADS & CHAHARBAGH (no cars on bridge — pedestrian!) =================
  interface Car { x: number; z: number; axis: 'x' | 'z'; dir: number; speed: number; min: number; max: number; color: THREE.Color; }
  const cars: Car[] = [];
  const carPalette = [0xd9dde2, 0x2b3442, 0x8f2428, 0x3c587a, 0xcfc6ae, 0x5c6670, 0x1f2a3a, 0xd8d8d8];
  [-1, 1].forEach(side => {
    for (let i = 0; i < 14; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      cars.push({ x: -850 + rnd() * 1700, z: side * (dir > 0 ? 167.5 : 174.5), axis: 'x', dir, speed: 12 + rnd() * 8, min: -900, max: 900, color: new THREE.Color(carPalette[i % carPalette.length]) });
    }
    for (let i = 0; i < 12; i++) {
      // Chaharbagh roads (roads span |x| in [11, 28]) — lane centers x = ±15.5 and ±23.5
      const dir = i % 2 === 0 ? 1 : -1;
      const xLane = side > 0 ? (i % 4 < 2 ? -23.5 : -15.5) : (i % 4 < 2 ? 23.5 : 15.5);
      const lo = side > 0 ? 188 : -860, hi = side > 0 ? 860 : -188;
      cars.push({ x: xLane, z: lo + rnd() * (hi - lo), axis: 'z', dir: side > 0 ? dir : -dir, speed: 10 + rnd() * 7, min: lo, max: hi, color: new THREE.Color(carPalette[(i + 3) % carPalette.length]) });
    }
  });

  const carBodyGeo = new THREE.BoxGeometry(4.2, 0.85, 1.85);
  const carCabinGeo = new THREE.BoxGeometry(2.2, 0.75, 1.65);
  const carBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.55 });
  const carCabinMat = new THREE.MeshStandardMaterial({ color: 0x121c2c, roughness: 0.18, metalness: 0.5 });
  const carBodies = new THREE.InstancedMesh(carBodyGeo, carBodyMat, cars.length);
  const carCabins = new THREE.InstancedMesh(carCabinGeo, carCabinMat, cars.length);
  carBodies.frustumCulled = false; carCabins.frustumCulled = false;
  cars.forEach((c, i) => carBodies.setColorAt(i, c.color));
  lifeGroup.add(carBodies, carCabins);

  // Head & tail lights as bright HDR glow points (bloom makes them sparkle!)
  const lightCount = cars.length * 2;
  const hlPos = new Float32Array(lightCount * 3), tlPos = new Float32Array(lightCount * 3);
  const carLightNight = { value: 1 };
  const makeLightPoints = (arr: Float32Array, col: [number, number, number], size: number) => {
    const g = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(arr, 3); attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', attr);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uSize: { value: size }, uNight: carLightNight },
      vertexShader: `uniform float uSize; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = clamp(uSize * 180.0 / max(-mv.z, 1.0), 1.5, 28.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uNight; void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p)*2.0; float a = exp(-r*r*3.5) * uNight; gl_FragColor = vec4(${col[0].toFixed(2)}, ${col[1].toFixed(2)}, ${col[2].toFixed(2)}, a); }`,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; lifeGroup.add(pts);
    return g.attributes.position as THREE.BufferAttribute;
  };
  const hlAttr = makeLightPoints(hlPos, [2.4, 2.1, 1.45], 2.2);
  const tlAttr = makeLightPoints(tlPos, [1.8, 0.12, 0.08], 1.5);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  function update(t: number, dt: number) {
    // People walking (update matrices & flag touched meshes once)
    const dirty = new Set<THREE.InstancedMesh>();
    for (const w of walkers) {
      const delta = w.speed * w.dir * dt;
      if (w.axis === 'z') {
        w.z += delta;
        if (w.z > w.max) { w.z = w.max; w.dir = -1; }
        if (w.z < w.min) { w.z = w.min; w.dir = 1; }
      } else {
        w.x += delta;
        if (w.x > w.max) { w.x = w.max; w.dir = -1; }
        if (w.x < w.min) { w.x = w.min; w.dir = 1; }
      }
      const bob = Math.abs(Math.sin(t * 6.5 + w.phase)) * 0.03;
      const face = w.axis === 'z' ? (w.dir > 0 ? 0 : Math.PI) : (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      q.setFromAxisAngle(upAxis, face);
      m.compose(p.set(w.x, w.y + bob, w.z), q, s1);
      w.mesh.setMatrixAt(w.index, m);
      dirty.add(w.mesh);
    }
    dirty.forEach(im => (im.instanceMatrix.needsUpdate = true));

    // Swan pedal boats gently gliding on river with spinning rear paddlewheels
    for (const b of boats) {
      b.a += b.w * dt;
      const x = b.cx + Math.cos(b.a) * b.rx, z = b.cz + Math.sin(b.a) * b.rz;
      const dx = -Math.sin(b.a) * b.rx * b.w, dz = Math.cos(b.a) * b.rz * b.w;
      const heading = Math.atan2(-dz, dx);
      b.g.position.set(x, 0.02 + Math.sin(t * 1.4 + b.phase) * 0.045, z);
      b.g.rotation.set(Math.sin(t * 1.1 + b.phase) * 0.025, heading, Math.cos(t * 1.3 + b.phase) * 0.03);
      b.paddleWheel.rotation.z -= dt * 3.8;
    }

    // Cars on streets
    cars.forEach((c, i) => {
      if (c.axis === 'x') {
        c.x += c.speed * c.dir * dt;
        if (c.x > c.max) c.x = c.min; if (c.x < c.min) c.x = c.max;
      } else {
        c.z += c.speed * c.dir * dt;
        if (c.z > c.max) c.z = c.min; if (c.z < c.min) c.z = c.max;
      }
      const rotY = c.axis === 'x' ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      q.setFromAxisAngle(upAxis, rotY);
      m.compose(p.set(c.x, c.z * 0 + 2.12 + 0.45, c.z), q, s1);
      m.setPosition(c.x, c.axis === 'x' ? 2.62 : 2.62, c.z);
      carBodies.setMatrixAt(i, m);
      // cabin offset slightly toward rear (-0.2 along local x)
      const cxOff = Math.cos(rotY) * -0.2, czOff = -Math.sin(rotY) * -0.2;
      m.setPosition(c.x + cxOff, 3.35, c.z + czOff);
      carCabins.setMatrixAt(i, m);

      // headlights at front (+2.12 local x), taillights at rear (-2.12)
      const fx = Math.cos(rotY) * 2.15, fz = -Math.sin(rotY) * 2.15;
      const sideX = Math.sin(rotY) * 0.65, sideZ = Math.cos(rotY) * 0.65;
      [-1, 1].forEach((sgn, k) => {
        const idx = (i * 2 + k) * 3;
        hlPos[idx] = c.x + fx + sgn * sideX; hlPos[idx + 1] = 2.85; hlPos[idx + 2] = c.z + fz + sgn * sideZ;
        tlPos[idx] = c.x - fx + sgn * sideX; tlPos[idx + 1] = 2.85; tlPos[idx + 2] = c.z - fz + sgn * sideZ;
      });
    });
    carBodies.instanceMatrix.needsUpdate = true;
    carCabins.instanceMatrix.needsUpdate = true;
    hlAttr.needsUpdate = true; tlAttr.needsUpdate = true;
  }

  update(0, 0);
  return {
    update,
    setDay(d: number) {
      const night = 1 - d;
      carLightNight.value = night;
      swanAssets.lanternMaterials.forEach(sm => (sm.opacity = 0.45 * night));
    },
  };
}

```

## src/three/mosque.ts

```ts
import * as THREE from 'three';
import {
  makeDomeDrumTexture,
  makeMinaretTileTexture,
  makeSafavidDomeTexture,
  type PBRPair,
} from './textures';

/**
 * Generates a canonical Timurid/Safavid bulbous pointed dome profile (like Shah Mosque, Isfahan):
 * tucks slightly in at the drum collar, swells gently outward near 22% height, and rises in
 * a continuous ogival curve to a sharp graceful pointed apex.
 */
function createSafavidDomeProfile(radius: number, height: number, steps = 28): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    let y: number;
    if (t <= 0.24) {
      // Gentle outward bulbous swell from drum collar (0.96*R) up to widest belly (1.07*R)
      const k = t / 0.24;
      r = radius * (0.96 + 0.11 * Math.sin(k * Math.PI * 0.5));
      y = height * t;
    } else {
      // Graceful pointed Persian ogive curve tapering to sharp apex
      const k = (t - 0.24) / 0.76;
      const arch = Math.pow(1 - Math.pow(k, 1.55), 0.72);
      r = radius * 1.07 * arch;
      y = height * (0.24 + 0.76 * (1 - Math.pow(1 - k, 1.15)));
    }
    pts.push(new THREE.Vector2(Math.max(0.01, r), y));
  }
  return pts;
}

/** Turned golden Alem finial (علم سرگنبد) with three graduated orbs and needle spire */
function createAlemFinialGeometry(scale: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.4 * scale, 0.2 * scale),
    new THREE.Vector2(0.55 * scale, 1.2 * scale),
    new THREE.Vector2(1.25 * scale, 2.4 * scale),
    new THREE.Vector2(0.5 * scale, 3.6 * scale),
    new THREE.Vector2(1.0 * scale, 4.7 * scale),
    new THREE.Vector2(0.4 * scale, 5.7 * scale),
    new THREE.Vector2(0.75 * scale, 6.5 * scale),
    new THREE.Vector2(0.28 * scale, 7.3 * scale),
    new THREE.Vector2(0.18 * scale, 10.2 * scale),
    new THREE.Vector2(0.02, 11.4 * scale),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

/** Reusable bulbous turquoise Safavid dome mesh for secondary pavilions too */
export function buildBulbousDome(
  radius: number,
  height: number,
  domePair: PBRPair,
  goldMat: THREE.Material,
  emissiveIntensity = 0.28,
): THREE.Group {
  const g = new THREE.Group();
  const domeMat = new THREE.MeshStandardMaterial({
    map: domePair.map,
    bumpMap: domePair.bump,
    bumpScale: 0.08,
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.08,
    emissive: new THREE.Color(0x168092),
    emissiveMap: domePair.map,
    emissiveIntensity,
  });

  const domeGeo = new THREE.LatheGeometry(createSafavidDomeProfile(radius, height, 28), 44);
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  // Molded gold collar band right at dome base
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, radius * 0.032, 8, 40),
    goldMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.1;
  g.add(collar);

  // Golden alem finial at apex
  const finial = new THREE.Mesh(createAlemFinialGeometry(radius * 0.085), goldMat);
  finial.position.y = height - radius * 0.04;
  g.add(finial);

  return g;
}

export interface MosqueHandle {
  group: THREE.Group;
  setDay: (d: number) => void;
}

export function buildSafavidMosque(histBrickMat: THREE.MeshStandardMaterial): MosqueHandle {
  const group = new THREE.Group();
  const domePair = makeSafavidDomeTexture();
  const drumTex = makeDomeDrumTexture();
  const minaretTex = makeMinaretTileTexture();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0c969,
    metalness: 0.85,
    roughness: 0.25,
    emissive: new THREE.Color(0x8a5f14),
    emissiveIntensity: 0.25,
  });

  const iwanTileTex = makeMinaretTileTexture();
  iwanTileTex.repeat.set(3, 3);
  const lapisFrameMat = new THREE.MeshStandardMaterial({
    map: iwanTileTex,
    color: 0x4578cf,
    roughness: 0.42,
    metalness: 0.1,
    emissive: new THREE.Color(0x163878),
    emissiveIntensity: 0.28,
  });

  const turquoiseTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1ca7b8,
    roughness: 0.35,
    metalness: 0.1,
    emissive: new THREE.Color(0x0f5c68),
    emissiveIntensity: 0.28,
  });

  const drumMat = new THREE.MeshStandardMaterial({
    map: drumTex.map,
    emissiveMap: drumTex.emissiveMap,
    emissive: new THREE.Color(0xffd28a),
    emissiveIntensity: 0.95,
    roughness: 0.42,
    metalness: 0.08,
  });

  const minaretMat = new THREE.MeshStandardMaterial({
    map: minaretTex,
    roughness: 0.45,
    metalness: 0.06,
    emissive: new THREE.Color(0x19536e),
    emissiveIntensity: 0.26,
  });

  const iwanGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd088,
    emissive: new THREE.Color(0xff9c38),
    emissiveIntensity: 1.1,
    roughness: 0.8,
  });

  // 1. Sanctuary mass + flanking low winter prayer hall wings (true Shah Mosque footprint)
  const sanctuary = new THREE.Mesh(new THREE.BoxGeometry(108, 34, 86), histBrickMat);
  sanctuary.position.y = 17;
  sanctuary.castShadow = true;
  sanctuary.receiveShadow = true;
  group.add(sanctuary);

  // Hollow thin lapis roof rim around warm brick sanctuary rooftop
  const addRoofRim = (w: number, d: number, y: number, xOffset: number, zOffset: number, mat: THREE.Material) => {
    const t = 2.0, h = 2.6;
    const front = new THREE.Mesh(new THREE.BoxGeometry(w + t, h, t), mat);
    front.position.set(xOffset, y, zOffset + d / 2);
    const back = front.clone(); back.position.z = zOffset - d / 2;
    const left = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), mat);
    left.position.set(xOffset - w / 2, y, zOffset);
    const right = left.clone(); right.position.x = xOffset + w / 2;
    group.add(front, back, left, right);
  };
  addRoofRim(108, 86, 35.0, 0, 0, lapisFrameMat);

  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(58, 22, 68), histBrickMat);
    wing.position.set(side * 80, 11, -4);
    wing.receiveShadow = true;
    group.add(wing);

    // Thin turquoise cornice parapet rim leaving warm brick roof exposed around the shallow domes
    addRoofRim(58, 68, 22.8, side * 80, -4, turquoiseTrimMat);

    // Pair of plain shallow brick domes over each winter prayer hall wing
    [-14, 14].forEach((dz) => {
      [-14, 14].forEach((dx) => {
        const smallPlain = new THREE.Mesh(
          new THREE.SphereGeometry(9.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
          histBrickMat,
        );
        smallPlain.scale.y = 0.65;
        smallPlain.position.set(side * 80 + dx, 22, dz - 4);
        group.add(smallPlain);
      });
    });
  });

  // 2. Monumental Pishtaq Iwan Portal facing the river (+Z)
  const iwanW = 54, iwanH = 58, iwanD = 18;
  const iwanShape = new THREE.Shape();
  iwanShape.moveTo(-iwanW / 2, 0);
  iwanShape.lineTo(iwanW / 2, 0);
  iwanShape.lineTo(iwanW / 2, iwanH);
  iwanShape.lineTo(-iwanW / 2, iwanH);
  iwanShape.closePath();

  const archHole = new THREE.Path();
  archHole.moveTo(-16.5, 0);
  archHole.lineTo(-16.5, 24);
  archHole.quadraticCurveTo(-14.5, 38, 0, 44.5);
  archHole.quadraticCurveTo(14.5, 38, 16.5, 24);
  archHole.lineTo(16.5, 0);
  archHole.closePath();
  iwanShape.holes.push(archHole);

  const iwanGeo = new THREE.ExtrudeGeometry(iwanShape, { depth: iwanD, bevelEnabled: false });
  // Normalize UVs from raw meters so the intricate geometric kashi tilework reads crisply on the portal!
  const iuv = iwanGeo.attributes.uv;
  for (let i = 0; i < iuv.count; i++) {
    iuv.setXY(i, iuv.getX(i) / 36, iuv.getY(i) / 68);
  }
  iwanGeo.translate(0, 0, -iwanD / 2);
  const iwan = new THREE.Mesh(iwanGeo, [lapisFrameMat, histBrickMat]);
  iwan.position.set(0, 0, 44);
  iwan.castShadow = true;
  group.add(iwan);

  // Decorative lapis & gold inscription frieze band across top of the Pishtaq portal (matching dome2.jpg)
  const iwanBandGeo = new THREE.PlaneGeometry(iwanW - 2, 6.2);
  const buv = iwanBandGeo.attributes.uv;
  // Crop strictly to the clean upper Thuluth calligraphy ribbon (v in [0.75..0.98]) of drumTex!
  for (let i = 0; i < buv.count; i++) {
    buv.setXY(i, buv.getX(i) * 0.8, 0.74 + buv.getY(i) * 0.22);
  }
  const iwanBand = new THREE.Mesh(iwanBandGeo, drumMat);
  iwanBand.position.set(0, iwanH - 4.2, 44 + iwanD / 2 + 0.12);
  group.add(iwanBand);

  // Turquoise outer frame molding crowning & bordering the pishtaq
  const iwanCap = new THREE.Mesh(new THREE.BoxGeometry(iwanW + 3.4, 2.2, iwanD + 2.4), turquoiseTrimMat);
  iwanCap.position.set(0, iwanH + 1.1, 44);
  group.add(iwanCap);
  [-1, 1].forEach((side) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, iwanH, 10), turquoiseTrimMat);
    cable.position.set(side * (iwanW / 2 + 0.4), iwanH / 2, 44 + iwanD / 2 + 0.2);
    group.add(cable);
  });

  // Warm illuminated interior alcove recessed behind the pointed arch
  const iwanBack = new THREE.Mesh(new THREE.PlaneGeometry(34, 44), iwanGlowMat);
  iwanBack.position.set(0, 22, 36.2);
  group.add(iwanBack);

  // 3. Sixteen-sided Safavid transition zone (گریو ۱۶ ضلعی) beneath the drum
  const base16 = new THREE.Mesh(new THREE.CylinderGeometry(31.5, 33.5, 11, 16), histBrickMat);
  base16.position.y = 39.5;
  group.add(base16);

  const transRing = new THREE.Mesh(new THREE.CylinderGeometry(30.8, 32.0, 2.2, 16), turquoiseTrimMat);
  transRing.position.y = 45.2;
  group.add(transRing);

  // 4. Tall richly tiled cylindrical drum with calligraphic frieze & glowing lattice windows
  const drumH = 21.5, drumR = 29.5;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(drumR, drumR * 1.02, drumH, 40, 1, false), drumMat);
  drum.position.y = 45.5 + drumH / 2;
  drum.castShadow = true;
  group.add(drum);

  const drumCrown = new THREE.Mesh(new THREE.CylinderGeometry(drumR * 1.04, drumR * 1.0, 2.0, 40), turquoiseTrimMat);
  drumCrown.position.y = 66.8;
  group.add(drumCrown);

  // 5. True bulbous Safavid turquoise arabesque main dome + golden alem finial
  const mainDome = buildBulbousDome(29.8, 49, domePair, goldMat, 0.42);
  mainDome.position.y = 66.8;
  group.add(mainDome);

  // Store dome material ref for subtle day/night balance
  const mainDomeMat = (mainDome.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial;

  // 6. Twin flanking Safavid minarets with 3-tier muqarnas balconies & bulbous caps
  [-36, 36].forEach((mx) => {
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, 0, 44);

    // Octagonal stone/brick base plinth
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 14, 8), histBrickMat);
    plinth.position.y = 7;
    mGroup.add(plinth);

    // Tall tapering banna'i tiled shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.1, 78, 24), minaretMat);
    shaft.position.y = 53;
    shaft.castShadow = true;
    mGroup.add(shaft);

    // Cobalt calligraphic collar band just beneath muqarnas
    const collarBand = new THREE.Mesh(new THREE.CylinderGeometry(3.92, 3.88, 4.2, 24), lapisFrameMat);
    collarBand.position.y = 90.5;
    mGroup.add(collarBand);

    // 3-tier flared muqarnas cornice supporting cantilevered balcony
    [
      [4.4, 3.9, 1.8, 93.4],
      [5.5, 4.4, 2.0, 95.3],
      [6.8, 5.5, 2.2, 97.4],
    ].forEach(([rt, rb, h, y]) => {
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 16), histBrickMat);
      tier.position.y = y;
      mGroup.add(tier);
    });

    // Balcony railing
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(6.7, 6.7, 2.8, 24, 1, true), turquoiseTrimMat);
    rail.position.y = 99.8;
    mGroup.add(rail);

    // Narrow upper lantern shaft
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 10, 20), minaretMat);
    lantern.position.y = 104.5;
    mGroup.add(lantern);

    // Mini bulbous turquoise cap + gold finial
    const miniDome = buildBulbousDome(2.9, 5.8, domePair, goldMat, 0.35);
    miniDome.position.y = 109.2;
    mGroup.add(miniDome);

    group.add(mGroup);
  });

  return {
    group,
    setDay(d: number) {
      // At night, gentle floodlight keeps the iconic turquoise tilework legible; in daylight, sunlight takes over cleanly
      mainDomeMat.emissiveIntensity = THREE.MathUtils.lerp(0.42, 0.08, d);
      drumMat.emissiveIntensity = THREE.MathUtils.lerp(0.95, 0.08, d);
      iwanGlowMat.emissiveIntensity = THREE.MathUtils.lerp(1.1, 0.12, d);
      lapisFrameMat.emissiveIntensity = THREE.MathUtils.lerp(0.28, 0.04, d);
      turquoiseTrimMat.emissiveIntensity = THREE.MathUtils.lerp(0.28, 0.04, d);
      minaretMat.emissiveIntensity = THREE.MathUtils.lerp(0.26, 0.04, d);
    },
  };
}

```

## src/three/ornaments.ts

```ts
import * as THREE from 'three';
import { makeTurquoiseTileTexture } from './textures';

export interface BridgeOrnamentParams {
  group: THREE.Group;
  L: number;
  halfW: number;
  halfL: number;
  pitch: number;
  lowSpring: number;
  lowRise: number;
  upTop: number;
  smallCenters: number[];
  smallSill: number;
  smallSpring: number;
  smallRise: number;
  allPierPos: number[];
  lowerCenters: number[];
  s99: number;
  brickMat: THREE.Material;
  voussoirMat: THREE.Material;
  trimMat: THREE.Material;
  darkWindowMat: THREE.Material;
  ironMat: THREE.Material;
  uBridgeGlow: { value: number };
  mBox: (w: number, h: number, d: number) => THREE.BoxGeometry;
}

/**
 * Architectural ornamentation of Si-o-se Pol: brick chevron spandrel fans (شاخ بزی / بنايی),
 * corbelled capitals, 99 stone sill copings & keystones, dentil tower cornices, carved
 * cutwater caps, submerged stone foundation apron, lantern niches, and turquoise central accents.
 */
export function addBridgeOrnaments(p: BridgeOrnamentParams) {
  const {
    group, L, halfW, halfL, pitch, lowSpring, lowRise, upTop,
    smallCenters, smallSill, smallSpring, smallRise, allPierPos, lowerCenters, s99,
    brickMat, voussoirMat, trimMat, darkWindowMat, ironMat, uBridgeGlow, mBox,
  } = p;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3(1, 1, 1);

  const place = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, rotY = 0, rotZ = 0, sx = 1, sy = 1, sz = 1) => {
    q.setFromEuler(new THREE.Euler(0, rotY, rotZ));
    m4.compose(pos.set(x, y, z), q, scale.set(sx, sy, sz));
    mesh.setMatrixAt(i, m4);
  };

  // 1. Submerged wet-stone foundation apron (real Safavid foundation slab is ~30m wide, below waterline)
  const wetStoneMat = new THREE.MeshStandardMaterial({ color: 0x4a453d, roughness: 0.95 });
  const apron = new THREE.Mesh(mBox(L + 12, 1.4, W_APRON), wetStoneMat);
  apron.position.set(0, -1.35, 0);
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Diagonal brick chevron ribs (شاخ بزی) radiating from each lower arch apex across its spandrel
  const chevronGeo = mBox(1.35, 0.13, 0.10);
  const chevInst = new THREE.InstancedMesh(chevronGeo, voussoirMat, lowerCenters.length * 2 * 2 * 3);
  let ci = 0;
  lowerCenters.forEach(cx => {
    [1, -1].forEach(side => {
      [-1, 1].forEach(dir => {
        for (let k = 0; k < 3; k++) {
          const y0 = lowSpring + lowRise + 0.25 + k * 0.34;
          const x0 = cx + dir * (0.55 + k * 0.52);
          place(chevInst, ci++, x0, y0, side * (halfW + 0.12), 0, -dir * 0.68);
        }
      });
    });
  });
  chevInst.receiveShadow = true;
  group.add(chevInst);

  // 3. Molded brick capitals crowning each lower pier pilaster (stepped corbel pairs)
  const capGeo1 = mBox(0.82, 0.20, 0.32);
  const capGeo2 = mBox(1.06, 0.16, 0.40);
  const capInst1 = new THREE.InstancedMesh(capGeo1, trimMat, allPierPos.length * 2);
  const capInst2 = new THREE.InstancedMesh(capGeo2, brickMat, allPierPos.length * 2);
  let pi = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    place(capInst1, pi, xp, 8.18, s * (halfW + 0.12));
    place(capInst2, pi, xp, 8.34, s * (halfW + 0.14));
    pi++;
  }));
  group.add(capInst1, capInst2);

  // 4. Continuous stone sill coping under the 99 small arches + tiny projection corbels
  [1, -1].forEach(s => {
    const sill = new THREE.Mesh(mBox(L, 0.16, 0.44), trimMat);
    sill.position.set(0, smallSill - 0.04, s * (halfW + 0.12));
    group.add(sill);

    // Thin decorative brick herringbone band just below the top roofline
    const band = new THREE.Mesh(mBox(L, 0.28, 0.18), voussoirMat);
    band.position.set(0, upTop - 0.55, s * (halfW + 0.14));
    group.add(band);
    const band2 = new THREE.Mesh(mBox(L, 0.11, 0.24), trimMat);
    band2.position.set(0, upTop - 0.78, s * (halfW + 0.15));
    group.add(band2);
  });

  // 5. Keystone at apex of each of the 99 small arches + small brick corbel between every 3 arches
  const keyGeo = mBox(0.26, 0.34, 0.18);
  const keyInst = new THREE.InstancedMesh(keyGeo, trimMat, smallCenters.length * 2);
  let ki = 0;
  smallCenters.forEach(cx => [1, -1].forEach(s => {
    place(keyInst, ki++, cx, smallSpring + smallRise + 0.06, s * (halfW + 0.16), 0, 0, 1, 1, 1);
  }));
  group.add(keyInst);

  const corbelGeo = mBox(0.42, 0.24, 0.32);
  const corbelInst = new THREE.InstancedMesh(corbelGeo, voussoirMat, 100 * 2);
  let corbi = 0;
  for (let j = 0; j <= 99; j++) {
    const x = -halfL + j * s99;
    [1, -1].forEach(s => place(corbelInst, corbi++, x, upTop - 0.16, s * (halfW + 0.18)));
  }
  group.add(corbelInst);

  // 6. Dentil brick cornice (دندان موشی) around the 4 round stone corner towers
  const dentilGeo = mBox(0.34, 0.34, 0.42);
  const towerX = halfL - 0.8, towerZ = 5.0, towerR = 2.88;
  const dentilInst = new THREE.InstancedMesh(dentilGeo, brickMat, 4 * 32);
  let di = 0;
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      place(dentilInst, di++, sx * towerX + Math.sin(a) * (towerR + 0.06), 14.88, sz * towerZ + Math.cos(a) * (towerR + 0.06), a);
    }
  }));
  dentilInst.castShadow = true;
  group.add(dentilInst);

  // 7. Carved stone capstones on the cutwater triangular noses + molded rim around pier platforms
  const capStoneGeo = mBox(1.6, 0.22, 2.5);
  const capStoneInst = new THREE.InstancedMesh(capStoneGeo, trimMat, allPierPos.length);
  allPierPos.forEach((xp, i) => place(capStoneInst, i, xp, 3.42, -halfW - 0.65));
  capStoneInst.castShadow = true;
  group.add(capStoneInst);

  // Stone curb strips around platform slabs on both facades
  const curbGeo = mBox(4.55, 0.16, 0.24);
  const curbInst = new THREE.InstancedMesh(curbGeo, trimMat, allPierPos.length * 2 * 2);
  let cui = 0;
  allPierPos.forEach(xp => [1, -1].forEach(s => {
    place(curbInst, cui++, xp, 1.52, s * (halfW + 3.32));
    place(curbInst, cui++, xp, 1.52, s * (halfW - 0.02));
  }));
  group.add(curbInst);

  // 8. Iron lantern brackets & small niche frames on chamber piers (traditional iron lamp holders)
  const bracketGeo = mBox(0.14, 0.14, 0.85);
  const bracketInst = new THREE.InstancedMesh(bracketGeo, ironMat, 10 * 2);
  let bi = 0;
  const chamberPiers = allPierPos.slice(1, allPierPos.length - 1).filter((_, i) => i % 3 === 1).slice(0, 10);
  chamberPiers.forEach(xp => [1, -1].forEach(s => {
    place(bracketInst, bi++, xp + 1.15, 5.6, s * (halfW + 0.42));
  }));
  group.add(bracketInst);

  // 9. Dark turquoise tile-inlay medallions in spandrels of the 5 central lower arches,
  //    illuminated in turquoise only when the bridge lights are switched on (like real night panorama!)
  const turqTex = makeTurquoiseTileTexture();
  const turqMat = new THREE.MeshStandardMaterial({
    map: turqTex,
    color: 0x1e7e8e,
    roughness: 0.25,
    metalness: 0.15,
    emissive: new THREE.Color(0x22c9d8),
    emissiveIntensity: 0,
  });
  const medGeo = new THREE.CircleGeometry(0.52, 16);
  const medInst = new THREE.InstancedMesh(medGeo, turqMat, 5 * 2);
  let mi = 0;
  [-2, -1, 0, 1, 2].forEach(i => {
    const cx = lowerCenters[16 + i];
    [1, -1].forEach(s => {
      place(medInst, mi++, cx, lowSpring + lowRise + 0.45, s * (halfW + 0.16), s > 0 ? 0 : Math.PI);
    });
  });
  group.add(medInst);

  // Subtle teal wash inside the central 5 lower vaults when bridge lights are ON
  const tealMat = new THREE.MeshStandardMaterial({
    map: turqTex,
    color: 0x166d80,
    roughness: 0.65,
    emissive: new THREE.Color(0x16c2d4),
    emissiveIntensity: 0,
    side: THREE.DoubleSide,
  });
  const innerTealGeo = mBox(pitch - 0.5, 0.14, 0.14);
  const innerTealInst = new THREE.InstancedMesh(innerTealGeo, tealMat, 5 * 2);
  let ti = 0;
  [-2, -1, 0, 1, 2].forEach(i => {
    const cx = lowerCenters[16 + i];
    [1, -1].forEach(s => place(innerTealInst, ti++, cx, lowSpring + lowRise + 0.25, s * (halfW - 0.7)));
  });
  group.add(innerTealInst);

  // 10. Decorative recessed arched doorway on the four corner towers' lower drums
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-0.72, 0);
  doorShape.lineTo(-0.72, 1.55);
  doorShape.quadraticCurveTo(-0.55, 1.98, 0, 2.15);
  doorShape.quadraticCurveTo(0.55, 1.98, 0.72, 1.55);
  doorShape.lineTo(0.72, 0);
  doorShape.closePath();
  const doorGeo = new THREE.ExtrudeGeometry(doorShape, { depth: 0.14, bevelEnabled: false });
  doorGeo.translate(0, 0, -0.07);
  [-1, 1].forEach(sx => [-1, 1].forEach(sz => {
    const door = new THREE.Mesh(doorGeo, darkWindowMat);
    door.position.set(sx * towerX, 1.0, sz * towerZ + sz * (towerR + 0.02));
    group.add(door);
  }));

  return {
    setGlow(level: number) {
      turqMat.emissiveIntensity = level * 0.55;
      tealMat.emissiveIntensity = level * 0.45;
      void uBridgeGlow;
    },
  };
}

const W_APRON = 21; // submerged stone foundation apron total width

```

## src/three/scene.ts

```ts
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

```

## src/three/swanBoat.ts

```ts
import * as THREE from 'three';
import { makeGlowTexture, makeSwanWingTexture } from './textures';

export interface SwanBoatAssets {
  lanternMaterials: THREE.SpriteMaterial[];
  bodyMat: THREE.MeshStandardMaterial;
  trimMats: THREE.MeshStandardMaterial[];
  beakMat: THREE.MeshStandardMaterial;
  blackMaskMat: THREE.MeshStandardMaterial;
  eyeMat: THREE.MeshStandardMaterial;
  wingMats: THREE.MeshStandardMaterial[];
  canopyMats: THREE.MeshStandardMaterial[];
  poleMat: THREE.MeshStandardMaterial;
  seatMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  passengerMats: THREE.MeshStandardMaterial[];
  wheelMat: THREE.MeshStandardMaterial;
  hullGeo: THREE.BufferGeometry;
  bumperGeo: THREE.BufferGeometry;
  chestGeo: THREE.BufferGeometry;
  neckGeo: THREE.BufferGeometry;
  beakGeo: THREE.BufferGeometry;
  wingGeo: THREE.BufferGeometry;
  tailGeo: THREE.BufferGeometry;
  glowTex: THREE.CanvasTexture;
}

/**
 * Custom variable-radius elliptical loft along an S-curve for an organic, graceful swan neck & head.
 * Forward = +X, Up = +Y, Width = Z.
 */
function buildSwanNeckGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.88, 0.42, 0),
    new THREE.Vector3(1.36, 0.62, 0),
    new THREE.Vector3(1.56, 0.96, 0),
    new THREE.Vector3(1.32, 1.48, 0),
    new THREE.Vector3(1.16, 1.98, 0),
    new THREE.Vector3(1.36, 2.26, 0),
    new THREE.Vector3(1.62, 2.26, 0),
    new THREE.Vector3(1.74, 2.18, 0),
  ]);

  const segments = 32;
  const radial = 16;

  // Radius profile (width Z, thickness perpendicular) along u in [0..1]
  // Starts broad where it blends into the chest, tapers to elegant neck, swells gently into head, closes at face tip.
  const radiusAt = (u: number): [number, number] => {
    if (u < 0.25) {
      const k = u / 0.25;
      return [THREE.MathUtils.lerp(0.56, 0.26, k * k * (3 - 2 * k)), THREE.MathUtils.lerp(0.42, 0.24, k)];
    }
    if (u < 0.68) {
      const k = (u - 0.25) / 0.43;
      const w = THREE.MathUtils.lerp(0.26, 0.145, Math.sin(k * Math.PI * 0.5));
      return [w, w * 1.06];
    }
    if (u < 0.88) {
      const k = (u - 0.68) / 0.20;
      const swell = Math.sin(k * Math.PI * 0.65);
      return [0.145 + swell * 0.065, 0.155 + swell * 0.055];
    }
    const k = (u - 0.88) / 0.12;
    const cap = Math.sqrt(Math.max(0.002, 1 - k * k));
    return [0.205 * cap, 0.195 * cap];
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const upRef = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPoint(u);
    const tangent = curve.getTangent(u).normalize();
    // Normal lies in XY plane perpendicular to tangent
    const normalXY = new THREE.Vector3().crossVectors(upRef, tangent).normalize();
    const [rZ, rN] = radiusAt(u);

    for (let j = 0; j <= radial; j++) {
      const v = j / radial;
      const ang = v * Math.PI * 2;
      const cz = Math.cos(ang) * rZ;
      const cn = Math.sin(ang) * rN;
      positions.push(
        p.x + normalXY.x * cn,
        p.y + normalXY.y * cn,
        p.z + cz,
      );
      uvs.push(u, v);
    }
  }

  const stride = radial + 1;
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1);
      indices.push(a + 1, b, b + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Graceful downward-curving tapered mute-swan beak oriented along +X */
function buildBeakGeometry(): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(0.115, 0.36, 12);
  geo.rotateZ(-Math.PI / 2); // tip points to +X
  geo.scale(1.0, 0.72, 0.92); // flatter duck/swan bill shape
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const t = Math.max(0, (x + 0.18) / 0.36);
    pos.setY(i, pos.getY(i) - t * t * 0.065); // subtle downward curve at tip
  }
  geo.computeVertexNormals();
  return geo;
}

/** Flat rounded pontoon hull with twin-pontoon stern transom silhouette */
function buildHullGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.82, -0.94);
  s.lineTo(0.85, -0.96);
  s.quadraticCurveTo(1.92, -0.82, 2.02, 0);
  s.quadraticCurveTo(1.92, 0.82, 0.85, 0.96);
  s.lineTo(-1.82, 0.94);
  s.quadraticCurveTo(-1.92, 0.92, -1.92, 0.78);
  s.lineTo(-1.92, -0.78);
  s.quadraticCurveTo(-1.92, -0.92, -1.82, -0.94);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.10,
    bevelSize: 0.09,
    bevelSegments: 3,
    curveSegments: 16,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.02, 0);
  return g;
}

/** Continuous perimeter rubber bumper / decorative stripe around the hull (clears bevel cleanly) */
function buildBumperGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const raw = new THREE.Shape();
  raw.moveTo(-1.86, -1.045);
  raw.lineTo(0.86, -1.065);
  raw.quadraticCurveTo(2.04, -0.91, 2.13, 0);
  raw.quadraticCurveTo(2.04, 0.91, 0.86, 1.065);
  raw.lineTo(-1.86, 1.045);
  raw.lineTo(-2.01, 0.84);
  raw.lineTo(-2.01, -0.84);
  raw.closePath();
  raw.getPoints(48).forEach((p) => pts.push(new THREE.Vector3(p.x, 0.34, p.y)));
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, 72, 0.044, 8, true);
}

/** Sculpted raised swan wing (one flank; mirrored cleanly via rotation/scale for the other side) */
function buildWingGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Starts sweeping up from front chest (x=+1.0), curves back into arched upper feather crest,
  // fans out into three layered scalloped feather tips at rear (x=-1.65)
  s.moveTo(-1.55, 0.0);
  s.lineTo(0.95, 0.0);
  s.quadraticCurveTo(1.25, 0.25, 0.95, 0.56);
  s.quadraticCurveTo(0.35, 0.42, -0.18, 0.62);
  s.quadraticCurveTo(-0.85, 0.88, -1.42, 1.05); // tall swept primary feather tip
  s.quadraticCurveTo(-1.26, 0.78, -1.62, 0.72); // secondary notch
  s.quadraticCurveTo(-1.38, 0.50, -1.72, 0.42); // lower notch
  s.quadraticCurveTo(-1.58, 0.22, -1.55, 0.0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 14,
  });
  // Normalize UVs into [0,1] for feather texture mapping
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const uv = g.attributes.uv;
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(
      i,
      (pos.getX(i) - bb.min.x) / Math.max(0.01, bb.max.x - bb.min.x),
      (pos.getY(i) - bb.min.y) / Math.max(0.01, bb.max.y - bb.min.y),
    );
  }
  g.translate(0, 0, -0.08);
  return g;
}

/** Sculpted upturned rear swan tail flanking the paddlewheel transom */
function buildTailGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-1.72, 0.0);
  s.lineTo(-0.98, 0.0);
  s.lineTo(-1.05, 0.34);
  s.quadraticCurveTo(-1.42, 0.58, -1.82, 0.82);
  s.quadraticCurveTo(-1.75, 0.38, -1.72, 0.0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  g.translate(0, 0, -0.48);
  return g;
}

export function createSwanBoatAssets(): SwanBoatAssets {
  const lanternMaterials: THREE.SpriteMaterial[] = [];
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf7f9fc,
    roughness: 0.28,
    metalness: 0.05,
  });
  const trimHexes = [0x145388, 0x16786b, 0x8f242c, 0x243b6b, 0xc28a1d];
  const trimMats = trimHexes.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.1 }));
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf05c1c, roughness: 0.32, metalness: 0.04 });
  const blackMaskMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.1, metalness: 0.3 });

  const wingAccents = ['#ffffff', '#dce9f2', '#d7ece4', '#f2e8dc'];
  const wingMats = wingAccents.map((acc) => new THREE.MeshStandardMaterial({
    map: makeSwanWingTexture(acc),
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.04,
  }));

  const canopyMats = [0xf2f5f9, 0x1a486e, 0x196658, 0x8c2a32].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, side: THREE.DoubleSide }),
  );

  const chestGeo = new THREE.SphereGeometry(0.68, 18, 14);
  chestGeo.scale(1.18, 0.72, 1.08);

  return {
    bodyMat,
    trimMats,
    beakMat,
    blackMaskMat,
    eyeMat,
    wingMats,
    canopyMats,
    poleMat: new THREE.MeshStandardMaterial({ color: 0xc8d2dc, roughness: 0.25, metalness: 0.85 }),
    seatMat: new THREE.MeshStandardMaterial({ color: 0x245d78, roughness: 0.72 }),
    skinMat: new THREE.MeshStandardMaterial({ color: 0xcfa384, roughness: 0.85 }),
    passengerMats: [0x2a3347, 0x7d2b35, 0x35533b, 0xc4b494, 0x3a4f7a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })),
    wheelMat: new THREE.MeshStandardMaterial({ color: 0x394452, roughness: 0.45, metalness: 0.55 }),
    hullGeo: buildHullGeometry(),
    bumperGeo: buildBumperGeometry(),
    chestGeo,
    neckGeo: buildSwanNeckGeometry(),
    beakGeo: buildBeakGeometry(),
    wingGeo: buildWingGeometry(),
    tailGeo: buildTailGeometry(),
    glowTex: makeGlowTexture(),
    lanternMaterials,
  };
}

export interface SwanBoatInstance {
  group: THREE.Group;
  paddleWheel: THREE.Group;
}

export function createSwanBoat(assets: SwanBoatAssets, variant: number, withCanopy: boolean): SwanBoatInstance {
  const group = new THREE.Group();
  const trimMat = assets.trimMats[variant % assets.trimMats.length];
  const wingMat = assets.wingMats[variant % assets.wingMats.length];

  // 1. Flat rounded fiberglass pontoon base hull + perimeter rubber bumper/stripe
  const hull = new THREE.Mesh(assets.hullGeo, assets.bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  const bumper = new THREE.Mesh(assets.bumperGeo, trimMat);
  group.add(bumper);

  // Subtle decorative lower waterline stripe
  const stripe = new THREE.Mesh(assets.bumperGeo, trimMat);
  stripe.position.y = -0.16;
  stripe.scale.set(1.0, 0.65, 1.0);
  group.add(stripe);

  // 2. Sculpted swan breast / chest blending seamlessly into the S-curved neck
  const chest = new THREE.Mesh(assets.chestGeo, assets.bodyMat);
  chest.position.set(0.96, 0.52, 0);
  chest.castShadow = true;
  group.add(chest);

  // 3. Graceful custom-lofted S-curved swan neck & head
  const neck = new THREE.Mesh(assets.neckGeo, assets.bodyMat);
  neck.castShadow = true;
  group.add(neck);

  // 4. Mute swan facial details: orange-red tapered beak, black basal knob, black eye mask & glossy eyes
  const beak = new THREE.Mesh(assets.beakGeo, assets.beakMat);
  beak.position.set(1.86, 2.16, 0);
  group.add(beak);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), assets.blackMaskMat);
  knob.scale.set(1.15, 0.85, 0.85);
  knob.position.set(1.76, 2.24, 0);
  group.add(knob);

  [-1, 1].forEach((s) => {
    // Black lore / eye-mask triangle from eye toward base of beak
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), assets.blackMaskMat);
    mask.scale.set(1.6, 0.72, 0.45);
    mask.position.set(1.68, 2.22, s * 0.135);
    group.add(mask);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), assets.eyeMat);
    eye.position.set(1.62, 2.24, s * 0.165);
    group.add(eye);
  });

  // 5. Raised sculpted wings flanking the open cockpit (flared slightly outward like real swan boats!)
  [-1, 1].forEach((s) => {
    const wing = new THREE.Mesh(assets.wingGeo, wingMat);
    wing.position.set(0.05, 0.42, s * 0.76);
    wing.rotation.y = -s * 0.08;
    wing.rotation.x = s * 0.08;
    wing.castShadow = true;
    wing.receiveShadow = true;
    group.add(wing);
  });

  // 6. Upturned sculpted tail fairing behind seats
  const tail = new THREE.Mesh(assets.tailGeo, assets.bodyMat);
  tail.position.set(-0.02, 0.44, 0);
  tail.castShadow = true;
  group.add(tail);

  // 7. Recessed rear paddlewheel (spins smoothly with motion!)
  const paddleWheel = new THREE.Group();
  paddleWheel.position.set(-1.72, 0.30, 0);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.74, 8), assets.wheelMat);
  axle.rotation.x = Math.PI / 2;
  paddleWheel.add(axle);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.64), trimMat);
    blade.rotation.z = (i / 6) * Math.PI;
    paddleWheel.add(blade);
  }
  group.add(paddleWheel);

  // 8. Cockpit bench seat, front pedal crank well & steering handle + two passengers
  const cockpitFloor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.32), assets.seatMat);
  cockpitFloor.position.set(-0.18, 0.48, 0);
  group.add(cockpitFloor);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 1.24), assets.seatMat);
  bench.position.set(-0.62, 0.66, 0);
  group.add(bench);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 1.22), assets.seatMat);
  backrest.position.set(-0.88, 0.96, 0);
  backrest.rotation.z = 0.14;
  group.add(backrest);

  // Steering console & tiller handle
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.42), assets.bodyMat);
  consoleBox.position.set(0.32, 0.64, 0);
  group.add(consoleBox);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 12), assets.wheelMat);
  wheel.rotation.y = Math.PI / 2;
  wheel.position.set(0.16, 0.88, 0);
  group.add(wheel);

  // Two seated passengers facing forward (+X) between the raised swan wings
  [-0.31, 0.31].forEach((pz, pIdx) => {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.46, 0.32),
      assets.passengerMats[(variant + pIdx) % assets.passengerMats.length],
    );
    body.position.set(-0.56, 1.02, pz);
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), assets.skinMat);
    head.position.set(-0.54, 1.38, pz);
    group.add(head);
  });

  // 9. Optional curved Bimini sun canopy on slim stainless poles (authentic swan1/swan2 look!)
  if (withCanopy) {
    const cGeo = new THREE.PlaneGeometry(1.42, 1.56, 8, 8);
    cGeo.rotateX(-Math.PI / 2);
    const cp = cGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i);
      const z = cp.getZ(i);
      // Graceful shallow arch bowing higher at center along both X and Z
      const arch = 0.20 * (1 - (x / 0.71) * (x / 0.71)) + 0.07 * (1 - (z / 0.78) * (z / 0.78));
      cp.setY(i, arch);
    }
    cGeo.computeVertexNormals();
    const canopy = new THREE.Mesh(cGeo, assets.canopyMats[variant % assets.canopyMats.length]);
    canopy.position.set(-0.34, 1.82, 0);
    canopy.castShadow = true;
    group.add(canopy);

    [[-0.90, -0.68, -0.09], [-0.90, 0.68, -0.09], [0.20, -0.68, 0.07], [0.20, 0.68, 0.07]].forEach(([px, pz, tilt]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.34, 6), assets.poleMat);
      pole.position.set(px, 1.22, pz);
      pole.rotation.z = tilt;
      group.add(pole);
    });
  } else {
    // Soft warm lantern glow at stern at night
    const sm = new THREE.SpriteMaterial({
      map: assets.glowTex,
      color: 0xffd796,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    assets.lanternMaterials.push(sm);
    const spr = new THREE.Sprite(sm);
    spr.position.set(-1.68, 1.18, 0);
    spr.scale.setScalar(1.4);
    group.add(spr);
  }

  // Slightly scale up so the iconic swan silhouette reads effortlessly from the river postcard angle
  group.scale.setScalar(1.25);
  return { group, paddleWheel };
}

```

## src/three/textures.ts

```ts
import * as THREE from 'three';

// Deterministic PRNG so materials always look identical
export function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function toTex(c: HTMLCanvasElement, srgb = true, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export interface PBRPair { map: THREE.CanvasTexture; bump: THREE.CanvasTexture; }

/**
 * Thin Safavid bricks (about 24 x 7 cm) with fine mortar joints and low colour contrast,
 * so the wall reads as one warm surface from afar. One tile = 3m x 3m.
 */
export function makeBrickTextures(seed = 12): PBRPair {
  const S = 1024;
  const col = canvas(S, S), bmp = canvas(S, S);
  const ctx = col.getContext('2d')!, bctx = bmp.getContext('2d')!;
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#d6c6a6'; ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#777777'; bctx.fillRect(0, 0, S, S);

  const rows = 32, rh = S / rows, bw = S / 10, joint = 4.2;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * bw * 0.5;
    for (let i = -1; i <= 10; i++) {
      // seeded per wrapped column so the tile repeats seamlessly
      const k = mulberry32(seed + r * 101 + ((i + 10) % 10) * 7);
      ctx.fillStyle = `hsl(${29 + k() * 6}, ${38 + k() * 8}%, ${50 + k() * 11}%)`;
      const x = i * bw + offset, y = r * rh;
      ctx.fillRect(x + joint / 2, y + joint / 2, bw - joint, rh - joint);
      const g = Math.floor(160 + k() * 25);
      bctx.fillStyle = `rgb(${g},${g},${g})`;
      bctx.fillRect(x + joint / 2, y + joint / 2, bw - joint, rh - joint);
    }
  }
  // fine clay grain
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(80,50,25,0.11)' : 'rgba(255,238,205,0.11)';
    ctx.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  const map = toTex(col, true), bump = toTex(bmp, false);
  map.anisotropy = bump.anisotropy = 16;
  return { map, bump };
}

/**
 * Dressed ashlar stone blocks (سنگ تراشه کرم-خاکستری) used on towers, plinths & platforms.
 * One texture tile = 4m x 4m.
 */
export function makeStoneTextures(seed = 77): PBRPair {
  const S = 512;
  const col = canvas(S, S), bmp = canvas(S, S);
  const ctx = col.getContext('2d')!, bctx = bmp.getContext('2d')!;
  const rnd = mulberry32(seed);
  ctx.fillStyle = '#958b7b'; ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#6a6a6a'; bctx.fillRect(0, 0, S, S);

  const rows = 9; // ~0.44m stone courses (matches n1 tower blocks)
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -45 + (rnd() - 0.5) * 20;
    while (x < S + 140) {
      const bw = 90 + rnd() * 65;
      const l = 60 + rnd() * 7;
      const warm = rnd() * 8;
      ctx.fillStyle = `hsl(${40 + warm}, ${9 + rnd() * 6}%, ${l}%)`;
      bctx.fillStyle = `rgb(${195 + rnd() * 40}, ${195 + rnd() * 40}, 200)`;
      const draw = (xx: number) => {
        const bx = xx + 1.4, by = r * rh + 1.4, w = bw - 2.8, h = rh - 2.8;
        ctx.fillRect(bx, by, w, h);
        bctx.fillRect(bx, by, w, h);
        // beveled stone rim like real ashlar
        ctx.strokeStyle = 'rgba(255,250,235,0.14)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx + 1, by + h - 1); ctx.lineTo(bx + 1, by + 1); ctx.lineTo(bx + w - 1, by + 1); ctx.stroke();
        ctx.strokeStyle = 'rgba(35,28,20,0.16)';
        ctx.beginPath(); ctx.moveTo(bx + w - 1, by + 1); ctx.lineTo(bx + w - 1, by + h - 1); ctx.lineTo(bx + 1, by + h - 1); ctx.stroke();
        for (let k = 0; k < 90; k++) {
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(40,35,30,0.08)' : 'rgba(255,255,240,0.10)';
          ctx.fillRect(bx + rnd() * w, by + rnd() * h, 2 + rnd() * 4, 2 + rnd() * 3);
        }
      };
      draw(x);
      // handle wrap-around blocks cleanly for seamless tiling
      if (x + bw > S) draw(x - S);
      if (x < 0) draw(x + S);
      x += bw;
    }
  }
  return { map: toTex(col, true), bump: toTex(bmp, false) };
}

/** Irregular polygonal flagstone paving (سنگ‌فرش نامنظم پیاده‌روهای زاینده‌رود) */
export function makePaverTextures(): PBRPair {
  const S = 512;
  const col = canvas(S, S), bmp = canvas(S, S);
  const ctx = col.getContext('2d')!, bctx = bmp.getContext('2d')!;
  const rnd = mulberry32(901);
  ctx.fillStyle = '#2b2926'; ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#404040'; bctx.fillRect(0, 0, S, S);
  const n = 9, step = S / n;
  // Build properly indexed grid
  const grid: { x: number; y: number }[][] = [];
  for (let y = 0; y <= n; y++) {
    grid[y] = [];
    for (let x = 0; x <= n; x++) {
      grid[y][x] = { x: x * step + ((x === 0 || x === n) ? 0 : (rnd() - 0.5) * step * 0.72), y: y * step + ((y === 0 || y === n) ? 0 : (rnd() - 0.5) * step * 0.72) };
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const poly = [grid[y][x], grid[y][x + 1], grid[y + 1][x + 1], grid[y + 1][x]];
      const l = 48 + rnd() * 18;
      ctx.fillStyle = `hsl(${36 + rnd() * 10}, ${6 + rnd() * 7}%, ${l}%)`;
      ctx.beginPath(); poly.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,18,15,0.55)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = `rgb(${170 + rnd() * 55},170,170)`;
      bctx.beginPath(); poly.forEach((p, i) => i === 0 ? bctx.moveTo(p.x, p.y) : bctx.lineTo(p.x, p.y)); bctx.closePath(); bctx.fill();
    }
  }
  return { map: toTex(col, true), bump: toTex(bmp, false) };
}

/** Asphalt road with lane markings (tile = along road X) */
export function makeRoadTexture(): THREE.CanvasTexture {
  const c = canvas(512, 128), ctx = c.getContext('2d')!;
  ctx.fillStyle = '#171b24'; ctx.fillRect(0, 0, 512, 128);
  const rnd = mulberry32(3);
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(rnd() * 512, rnd() * 128, 2, 2);
  }
  ctx.fillStyle = 'rgba(240,240,235,0.7)';
  for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 62, 34, 4);
  ctx.fillStyle = 'rgba(240,200,80,0.65)'; ctx.fillRect(0, 6, 512, 3); ctx.fillRect(0, 119, 512, 3);
  const t = toTex(c, true); t.repeat.set(20, 1); return t;
}

/**
 * Building facades with separated emissive map (ONLY windows glow, never walls!).
 */
export function makeFacadeMaterials(cityNight: { value: number } = { value: 1 }) {
  const palettes = ['#6c675e', '#7b6c58', '#5c5a55', '#867764', '#544e47', '#8a7a64'];
  const mats: THREE.MeshStandardMaterial[] = [];
  const seeds = [101, 202, 303, 404, 505, 606];
  seeds.forEach((seed, idx) => {
    const S = 256, H = 512;
    const col = canvas(S, H), emi = canvas(S, H);
    const ctx = col.getContext('2d')!, ectx = emi.getContext('2d')!;
    const rnd = mulberry32(seed);
    ctx.fillStyle = palettes[idx]; ctx.fillRect(0, 0, S, H);
    ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, S, H);
    // horizontal floor bands & subtle brick texture
    const floors = 12, fh = H / floors;
    for (let f = 0; f < floors; f++) {
      const isShop = f === 0 || f === 1;
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, f * fh, S, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, f * fh + 2, S, 2);
      for (let w = 0; w < 6; w++) {
        const wx = 10 + w * 41, wy = f * fh + 8, ww = isShop ? 32 : 24, wh = isShop ? fh - 10 : fh - 16;
        const lit = rnd() < (isShop ? 0.88 : 0.48);
        // window frame
        ctx.fillStyle = '#2c2926'; ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        if (lit) {
          const warm = rnd() < 0.78;
          const c = warm
            ? `rgb(${235 + Math.floor(rnd() * 20)}, ${165 + Math.floor(rnd() * 55)}, ${70 + Math.floor(rnd() * 50)})`
            : `rgb(${170 + Math.floor(rnd() * 40)}, ${205 + Math.floor(rnd() * 30)}, ${240})`;
          ctx.fillStyle = c; ctx.fillRect(wx, wy, ww, wh);
          ectx.fillStyle = c; ectx.fillRect(wx, wy, ww, wh);
          // curtain gradient (bright bottom / darker top)
          const g = ectx.createLinearGradient(0, wy, 0, wy + wh);
          g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ectx.fillStyle = g; ectx.fillRect(wx, wy, ww, wh);
        } else {
          ctx.fillStyle = '#121925'; ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = 'rgba(120,155,210,0.10)'; ctx.fillRect(wx, wy, ww * 0.4, wh);
        }
        // mullions & sill
        ctx.fillStyle = '#24211e';
        ctx.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        if (!isShop) ctx.fillRect(wx, wy + wh * 0.45, ww, 2);
        ctx.fillStyle = 'rgba(230,225,210,0.25)'; ctx.fillRect(wx - 3, wy + wh, ww + 6, 3);
      }
    }
    const map = toTex(col, true), emap = toTex(emi, true);
    map.repeat.set(1, 1); emap.repeat.set(1, 1);
    const mat = new THREE.MeshStandardMaterial({
      map, emissiveMap: emap, emissive: 0xffffff, emissiveIntensity: 1.35, roughness: 0.88, metalness: 0.05,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uCityNight = cityNight;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uCityNight;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float winMask = smoothstep(0.10, 0.45, max(emissiveColor.r, max(emissiveColor.g, emissiveColor.b)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.068, 0.105), winMask * (1.0 - uCityNight));
          totalEmissiveRadiance *= uCityNight;
        `);
    };
    mats.push(mat);
  });
  return mats;
}

/**
 * Emissive map for inner parapet wall visible inside the 99 small arches.
 * Drawn in EXACT 1:1 alignment with the 99 arch holes (local meters).
 */
export function makeAlcoveGlowTexture(L: number, yMin: number, yMax: number, centers: number[], halfW: number, sillY: number, springY: number, rise: number) {
  const W = 4096, H = 256;
  const c = canvas(W, H), ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);
  const tx = (x: number) => ((x + L / 2) / L) * W;
  const ty = (y: number) => ((yMax - y) / (yMax - yMin)) * H; // canvas y goes down

  centers.forEach((cx, idx) => {
    const cxp = tx(cx), wpx = (halfW * 2 / L) * W, hpx = (springY + rise - sillY) / (yMax - yMin) * H;
    const topY = ty(springY + rise), botY = ty(sillY), springPY = ty(springY);
    ctx.save();
    ctx.beginPath();
    // pointed arch silhouette matching geometry closely
    ctx.moveTo(cxp - wpx / 2, botY);
    ctx.lineTo(cxp - wpx / 2, springPY);
    ctx.quadraticCurveTo(cxp - wpx * 0.45, topY + hpx * 0.08, cxp, topY);
    ctx.quadraticCurveTo(cxp + wpx * 0.45, topY + hpx * 0.08, cxp + wpx / 2, springPY);
    ctx.lineTo(cxp + wpx / 2, botY);
    ctx.closePath();
    ctx.clip();
    const g = ctx.createRadialGradient(cxp, springPY - hpx * 0.15, 4, cxp, (botY + springPY) * 0.5, wpx * 1.35);
    g.addColorStop(0, '#ffb252');
    g.addColorStop(0.45, '#fa7418');
    g.addColorStop(1, '#b83808');
    ctx.fillStyle = g;
    ctx.fillRect(cxp - wpx, topY - 10, wpx * 2, hpx + 20);
    // occasional dark cross-doorway / window silhouette inside the alcove (like real photos!)
    if (idx % 4 === 1 || idx % 11 === 0) {
      const dw = wpx * 0.34, dh = hpx * 0.42;
      ctx.fillStyle = 'rgba(12, 5, 2, 0.92)';
      ctx.fillRect(cxp - dw / 2, botY - dh, dw, dh);
    }
    ctx.restore();
  });

  const t = toTex(c, true, false);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function makeGlowTexture(): THREE.CanvasTexture {
  const c = canvas(128, 128), ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,244,215,0.82)');
  g.addColorStop(0.45, 'rgba(255,215,150,0.22)');
  g.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return toTex(c, true, false);
}

export function makeSoftTexture(): THREE.CanvasTexture {
  const c = canvas(256, 128), ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 64, 0, 128, 64, 126);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.32)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 128);
  return toTex(c, true, false);
}

export function makeMoonTexture(): THREE.CanvasTexture {
  const c = canvas(512, 512), ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(210, 200, 15, 256, 256, 255);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.65, '#eef3ff'); g.addColorStop(0.95, '#c8d7f2'); g.addColorStop(1, '#b3c4e4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  const rnd = mulberry32(551);
  for (let i = 0; i < 140; i++) {
    const x = 80 + rnd() * 352, y = 80 + rnd() * 352, r = 4 + rnd() * rnd() * 48;
    const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
    cg.addColorStop(0, `rgba(135,152,185,${0.12 + rnd() * 0.18})`);
    cg.addColorStop(0.8, `rgba(135,152,185,${0.06 + rnd() * 0.08})`);
    cg.addColorStop(1, 'rgba(135,152,185,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  return toTex(c, true, false);
}

/** Turquoise Persian mosaic tile texture for domes */
export function makeTurquoiseTileTexture(): THREE.CanvasTexture {
  const S = 256, c = canvas(S, S), ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1f8f9e'; ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(245,235,205,0.35)'; ctx.lineWidth = 2;
  for (let y = 0; y < S; y += 32) {
    for (let x = 0; x < S; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 16, y); ctx.lineTo(x + 32, y + 16); ctx.lineTo(x + 16, y + 32); ctx.lineTo(x, y + 16); ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = ((x + y) % 64 === 0) ? 'rgba(20,65,120,0.35)' : 'rgba(60,200,205,0.25)';
      ctx.fill();
    }
  }
  return toTex(c, true);
}

/**
 * High-resolution Safavid dome glazing inspired by Shah Mosque (Masjid-e Shah) in Isfahan:
 * turquoise ceramic tile grid overlaid with spiraling white & golden-yellow arabesque motifs
 * radiating seamlessly around the dome perimeter from collar (v=0) up to the apex sunburst (v=1).
 */
export function makeSafavidDomeTexture(): PBRPair {
  const W = 1024, H = 512;
  const col = canvas(W, H), bmp = canvas(W, H);
  const ctx = col.getContext('2d')!, bctx = bmp.getContext('2d')!;

  // Vertical turquoise ceramic glaze gradient (richer deep turquoise near base, luminous cyan higher up)
  const bg = ctx.createLinearGradient(0, H, 0, 0);
  bg.addColorStop(0, '#0f738a');
  bg.addColorStop(0.18, '#1797ab');
  bg.addColorStop(0.65, '#19a9ba');
  bg.addColorStop(1, '#1f9bb0');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#909090'; bctx.fillRect(0, 0, W, H);

  // Subtle fine glazed tile grid for ceramic authenticity
  ctx.strokeStyle = 'rgba(7, 58, 72, 0.25)'; ctx.lineWidth = 1;
  bctx.strokeStyle = '#555555'; bctx.lineWidth = 1;
  for (let y = 0; y < H; y += 8) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, y); bctx.lineTo(W, y); bctx.stroke();
  }
  for (let x = 0; x < W; x += 12) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }

  // Deep lapis border band along base collar (v near 0 -> canvas y near H)
  ctx.fillStyle = '#123a85'; ctx.fillRect(0, H - 24, W, 24);
  ctx.fillStyle = '#f2cc3a'; ctx.fillRect(0, H - 28, W, 4);
  ctx.fillStyle = '#f5f2e6'; ctx.fillRect(0, H - 31, W, 2);

  // Repeat 16 symmetrical eslimi/arabesque spiral panels seamlessly across width W
  const petals = 16;
  const pw = W / petals;

  for (let i = 0; i < petals; i++) {
    const cx = (i + 0.5) * pw;
    const drawMotif = (offsetX: number) => {
      const mx = cx + offsetX;
      // Main sweeping cobalt-outlined S-scroll vine pair climbing toward the apex
      ctx.save();
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(mx, H - 32);
        ctx.bezierCurveTo(mx + dir * pw * 0.48, H * 0.78, mx + dir * pw * 0.54, H * 0.52, mx, H * 0.34);
        ctx.bezierCurveTo(mx - dir * pw * 0.36, H * 0.21, mx + dir * pw * 0.28, H * 0.11, mx, 24);
        ctx.strokeStyle = '#0f2f6d'; ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = '#f6f2e2'; ctx.lineWidth = 3.2; ctx.stroke();

        // Mirror curve in bump
        bctx.beginPath();
        bctx.moveTo(mx, H - 32);
        bctx.bezierCurveTo(mx + dir * pw * 0.48, H * 0.78, mx + dir * pw * 0.54, H * 0.52, mx, H * 0.34);
        bctx.bezierCurveTo(mx - dir * pw * 0.36, H * 0.21, mx + dir * pw * 0.28, H * 0.11, mx, 24);
        bctx.strokeStyle = '#d4d4d4'; bctx.lineWidth = 4; bctx.stroke();

        // Golden interlaced secondary scroll tendrils
        ctx.beginPath();
        ctx.moveTo(mx + dir * pw * 0.25, H - 34);
        ctx.quadraticCurveTo(mx - dir * pw * 0.15, H * 0.74, mx + dir * pw * 0.3, H * 0.58);
        ctx.quadraticCurveTo(mx + dir * pw * 0.42, H * 0.46, mx + dir * pw * 0.1, H * 0.32);
        ctx.strokeStyle = '#0f2f6d'; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = '#f2cc3a'; ctx.lineWidth = 2.6; ctx.stroke();

        // Small golden floral leaf/blossom medallions along the ribs
        const nodes: [number, number, number][] = [
          [mx + dir * pw * 0.28, H * 0.80, 6.5],
          [mx + dir * pw * 0.34, H * 0.58, 5.5],
          [mx + dir * pw * 0.18, H * 0.40, 4.5],
          [mx + dir * pw * 0.12, H * 0.22, 3.6],
        ];
        nodes.forEach(([nx, ny, nr]) => {
          ctx.fillStyle = '#0f2f6d';
          ctx.beginPath(); ctx.arc(nx, ny, nr + 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f2c938';
          ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff9df';
          ctx.beginPath(); ctx.arc(nx, ny, nr * 0.42, 0, Math.PI * 2); ctx.fill();
        });
      }

      // Bold golden shamseh / tulip-palmette anchors along the base frieze
      ctx.fillStyle = '#0f2f6d';
      ctx.beginPath();
      ctx.moveTo(mx, H - 80); ctx.quadraticCurveTo(mx + 22, H - 56, mx + 12, H - 30);
      ctx.lineTo(mx - 12, H - 30); ctx.quadraticCurveTo(mx - 22, H - 56, mx, H - 80);
      ctx.fill();
      ctx.fillStyle = '#f2cc3a';
      ctx.beginPath();
      ctx.moveTo(mx, H - 72); ctx.quadraticCurveTo(mx + 15, H - 52, mx + 8, H - 32);
      ctx.lineTo(mx - 8, H - 32); ctx.quadraticCurveTo(mx - 15, H - 52, mx, H - 72);
      ctx.fill();
      ctx.fillStyle = '#f5f1e4';
      ctx.beginPath(); ctx.arc(mx, H - 48, 4, 0, Math.PI * 2); ctx.fill();

      // Secondary diamond rosette at mid height
      const my = H * 0.65;
      ctx.fillStyle = '#0f2f6d';
      ctx.beginPath();
      ctx.moveTo(mx, my - 16); ctx.lineTo(mx + 13, my); ctx.lineTo(mx, my + 16); ctx.lineTo(mx - 13, my); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#20b6c4';
      ctx.beginPath();
      ctx.moveTo(mx, my - 11); ctx.lineTo(mx + 8.5, my); ctx.lineTo(mx, my + 11); ctx.lineTo(mx - 8.5, my); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2cc3a';
      ctx.beginPath(); ctx.arc(mx, my, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    drawMotif(0);
    if (i === 0) drawMotif(W);
    if (i === petals - 1) drawMotif(-W);
  }

  // Sunburst golden collar at apex
  ctx.fillStyle = '#123a85'; ctx.fillRect(0, 0, W, 28);
  ctx.fillStyle = '#f2cc3a'; ctx.fillRect(0, 24, W, 8);
  for (let i = 0; i < petals * 2; i++) {
    const sx = (i + 0.5) * (W / (petals * 2));
    ctx.fillStyle = i % 2 === 0 ? '#f2cc3a' : '#f7f3e4';
    ctx.beginPath();
    ctx.moveTo(sx - 10, 28); ctx.lineTo(sx, 50); ctx.lineTo(sx + 10, 28); ctx.closePath(); ctx.fill();
  }

  const map = toTex(col, true, true);
  map.wrapT = THREE.ClampToEdgeWrapping;
  const bump = toTex(bmp, false, true);
  bump.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bump };
}

/**
 * Drum texture for Shah Mosque dome: deep cobalt lapis calligraphic frieze (upper band),
 * alternating framed inscription cartouches and warm-lit pierced lattice windows.
 */
export function makeDomeDrumTexture(): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const W = 1024, H = 256;
  const col = canvas(W, H), emi = canvas(W, H);
  const ctx = col.getContext('2d')!, ectx = emi.getContext('2d')!;

  ctx.fillStyle = '#153b82'; ctx.fillRect(0, 0, W, H);
  ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, W, H);

  // Turquoise & gold divider bands
  const band = (y: number, h: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(0, y, W, h); };
  band(0, 10, '#f2cc3a');
  band(10, 6, '#1ba2b2');
  band(16, 48, '#0f3074'); // upper Thuluth inscription ribbon
  band(64, 6, '#f6f2e2');
  band(70, 8, '#179ab0');
  band(78, 128, '#154491'); // main window & cartouche register
  band(206, 8, '#179ab0');
  band(214, 6, '#f2cc3a');
  band(220, 36, '#1c6c82'); // lower geometric border above 16-sided brick base

  // Stylized white calligraphic stroke ribbon across upper frieze (authentic silhouette!)
  const rnd = mulberry32(414);
  ctx.strokeStyle = '#f8f5ea'; ctx.fillStyle = '#f8f5ea';
  for (let x = 6; x < W; x += 9) {
    // tall alif/lam stems
    if (rnd() > 0.45) {
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x, 22 + rnd() * 6); ctx.lineTo(x + (rnd() - 0.5) * 2, 54); ctx.stroke();
    }
    // horizontal sweeping baseline strokes
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 3, 46 + (rnd() - 0.5) * 12);
    ctx.quadraticCurveTo(x + 2, 56 - rnd() * 14, x + 7, 42 + (rnd() - 0.5) * 12);
    ctx.stroke();
    if (rnd() > 0.65) {
      ctx.beginPath(); ctx.arc(x + 2, 26 + rnd() * 12, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 8 bays alternating between framed calligraphic cartouche and pierced glowing arched lattice window
  const bays = 8;
  const bw = W / bays;
  for (let i = 0; i < bays; i++) {
    const bx = i * bw;
    // Window opening centered at bx + bw*0.26
    const wx = bx + bw * 0.25, ww = bw * 0.34, wyTop = 94, wyBot = 192;
    // Pointed arch frame
    ctx.strokeStyle = '#f2cc3a'; ctx.lineWidth = 3;
    ctx.fillStyle = '#18130d';
    const drawArch = (target: CanvasRenderingContext2D, fill: string, shrink = 0) => {
      target.fillStyle = fill;
      target.beginPath();
      target.moveTo(wx - ww / 2 + shrink, wyBot - shrink);
      target.lineTo(wx - ww / 2 + shrink, 134);
      target.quadraticCurveTo(wx - ww * 0.42 + shrink, 106 + shrink, wx, wyTop + shrink);
      target.quadraticCurveTo(wx + ww * 0.42 - shrink, 106 + shrink, wx + ww / 2 - shrink, 134);
      target.lineTo(wx + ww / 2 - shrink, wyBot - shrink);
      target.closePath(); target.fill();
    };
    drawArch(ctx, '#0c1c36', -5);
    drawArch(ctx, '#ffb85a', 0);
    drawArch(ectx, '#ffaa44', 0);

    // Intricate turquoise-cobalt moarraq latticework silhouette across window
    ctx.strokeStyle = '#125a72'; ectx.strokeStyle = '#090909';
    ctx.lineWidth = 3.2; ectx.lineWidth = 3.2;
    for (let lx = wx - ww / 2; lx <= wx + ww / 2; lx += 9) {
      for (const target of [ctx, ectx]) {
        target.beginPath(); target.moveTo(lx, wyTop); target.lineTo(lx + 18, wyBot); target.stroke();
        target.beginPath(); target.moveTo(lx + 18, wyTop); target.lineTo(lx, wyBot); target.stroke();
      }
    }
    // Re-stroke golden border cleanly
    ctx.strokeStyle = '#f6e8b8'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(wx - ww / 2, wyBot); ctx.lineTo(wx - ww / 2, 134);
    ctx.quadraticCurveTo(wx - ww * 0.42, 106, wx, wyTop);
    ctx.quadraticCurveTo(wx + ww * 0.42, 106, wx + ww / 2, 134);
    ctx.lineTo(wx + ww / 2, wyBot); ctx.closePath(); ctx.stroke();

    // Cartouche inscription panel beside window
    const cx = bx + bw * 0.52, cw = bw * 0.42, cy = 96, ch = 96;
    ctx.fillStyle = '#0f3074'; ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#6fe0eb'; ctx.lineWidth = 2.5; ctx.strokeRect(cx + 2, cy + 2, cw - 4, ch - 4);
    ctx.strokeStyle = '#f2cc3a'; ctx.lineWidth = 1.4; ctx.strokeRect(cx + 6, cy + 6, cw - 12, ch - 12);
    // Decorative inscription glyphs inside cartouche
    ctx.strokeStyle = '#f8f5ea'; ctx.lineWidth = 1.8;
    for (let row = 0; row < 2; row++) {
      const ry = cy + 32 + row * 38;
      for (let gx = cx + 12; gx < cx + cw - 12; gx += 7) {
        if (rnd() > 0.4) { ctx.beginPath(); ctx.moveTo(gx, ry - 14); ctx.lineTo(gx, ry + 6); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(gx - 2, ry + (rnd() - 0.5) * 6); ctx.lineTo(gx + 5, ry + (rnd() - 0.5) * 6); ctx.stroke();
      }
    }
  }

  // Lower geometric turquoise-gold tile lozenges
  for (let x = 0; x < W; x += 24) {
    ctx.fillStyle = '#f2cc3a';
    ctx.beginPath();
    ctx.moveTo(x + 12, 224); ctx.lineTo(x + 21, 238); ctx.lineTo(x + 12, 252); ctx.lineTo(x + 3, 238); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#123a85';
    ctx.beginPath(); ctx.arc(x + 12, 238, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  const map = toTex(col, true, true);
  const emissiveMap = toTex(emi, true, true);
  return { map, emissiveMap };
}

/** Banna'i diamond geometric tile texture for Safavid minaret shafts */
export function makeMinaretTileTexture(): THREE.CanvasTexture {
  const S = 256, c = canvas(S, S), ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1f95a6'; ctx.fillRect(0, 0, S, S);
  const step = 32;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      ctx.strokeStyle = '#f2e8cf'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + step / 2, y); ctx.lineTo(x + step, y + step / 2);
      ctx.lineTo(x + step / 2, y + step); ctx.lineTo(x, y + step / 2); ctx.closePath();
      ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#113a84' : '#26afc0';
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f2cc3a';
      ctx.beginPath(); ctx.arc(x + step / 2, y + step / 2, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  const t = toTex(c, true, true);
  t.repeat.set(2, 6);
  return t;
}

/** Layered sculpted feather texture for swan pedal boat wings */
export function makeSwanWingTexture(accentHex = '#ffffff'): THREE.CanvasTexture {
  const W = 512, H = 256;
  const c = canvas(W, H), ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#fcfdff');
  grad.addColorStop(0.55, '#eef3f8');
  grad.addColorStop(1, accentHex === '#ffffff' ? '#dde5ee' : accentHex);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  // Scalloped feather rows sweeping back toward the wingtip
  for (let row = 0; row < 4; row++) {
    const y = 40 + row * 48;
    const count = 6 - row * 0.5;
    for (let i = 0; i < count; i++) {
      const fx = 55 + i * 76 + row * 22;
      ctx.beginPath();
      ctx.ellipse(fx, y, 48, 22, -0.22, 0, Math.PI * 2);
      ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(225,235,245,0.5)';
      ctx.fill();
      ctx.strokeStyle = accentHex === '#ffffff' ? 'rgba(130,150,175,0.42)' : 'rgba(20,50,65,0.35)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
  }
  return toTex(c, true, false);
}

```

## src/three/water.ts

```ts
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const vertexShader = `
  uniform mat4 textureMatrix;
  varying vec4 vReflection;
  varying vec3 vWorld;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vReflection = textureMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = `
  uniform sampler2D tDiffuse;
  uniform sampler2D uNormalMap;
  uniform float uNormalReady;
  uniform float uTime;
  uniform float uDay;
  uniform vec3 color;
  uniform vec3 uFogColor;
  uniform vec2 uReflectionTexel;
  varying vec4 vReflection;
  varying vec3 vWorld;

  vec2 normalSample(vec2 uv) {
    return (texture2D(uNormalMap, uv).rg * 2.0 - 1.0) * uNormalReady;
  }

  vec3 reflectionAt(vec2 uv) {
    return texture2D(tDiffuse, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
  }

  void main() {
    vec2 p = vWorld.xz;
    // All scales share the river current, with a small cross-wind component.
    vec2 q = p - vec2(1.55, 0.07) * uTime;
    float footprint = max(length(dFdx(p)), length(dFdy(p)));
    float fineDetail = 1.0 - smoothstep(0.35, 1.8, footprint);
    vec2 swell = normalSample(q * vec2(0.017, 0.023));
    vec2 ripple = normalSample(q.yx * vec2(0.046, -0.032) + vec2(0.31, uTime * 0.009));
    vec2 detail = normalSample(q * vec2(0.093, 0.12) - uTime * 0.018);

    vec2 slope = swell * 0.15 + ripple.yx * 0.095 + detail * (0.035 * fineDetail);
    slope += vec2(
      sin(dot(q, vec2(0.38, 0.17))) * 0.018,
      sin(dot(q, vec2(-0.12, 0.67)) + 1.9) * 0.028
    );

    // Low, elongated eddies downstream of the piers, never additive particles.
    float downstream = max(0.0, p.x - 10.0);
    float pierDistance = abs(mod(p.y, 8.85) - 4.425);
    float wakeWidth = 0.8 + downstream * 0.045;
    float wake = exp(-pow(pierDistance / wakeWidth, 2.0))
      * exp(-downstream * 0.06) * smoothstep(9.0, 14.0, p.x)
      * (1.0 - smoothstep(141.0, 149.0, abs(p.y)));
    slope.y += sin(downstream * 1.35 - uTime * 2.9 + pierDistance) * wake * 0.042;

    vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 viewDir = normalize(cameraPosition - vWorld);
    float nDotV = clamp(dot(normal, viewDir), 0.0, 1.0);
    // Fresnel reflectance of water (IOR approximately 1.333).
    float fresnel = 0.0204 + 0.9796 * pow(1.0 - nDotV, 5.0);
    float distanceToEye = length(cameraPosition - vWorld);

    vec2 uv = vReflection.xy / vReflection.w;
    float distortion = clamp(distanceToEye / 180.0, 0.45, 1.6);
    uv += normal.xz * vec2(0.035, 0.092) * distortion;

    // A small anisotropic filter keeps reflected lights continuous, not glitter dots.
    vec2 blur = uReflectionTexel * (0.7 + (1.0 - fineDetail) * 1.2);
    vec3 reflected = reflectionAt(uv) * 0.44;
    reflected += reflectionAt(uv + vec2(blur.x, blur.y * 0.5)) * 0.18;
    reflected += reflectionAt(uv - vec2(blur.x, blur.y * 0.5)) * 0.18;
    reflected += reflectionAt(uv + vec2(0.0, blur.y * 1.7)) * 0.10;
    reflected += reflectionAt(uv - vec2(0.0, blur.y * 1.7)) * 0.10;

    float riverDepth = 1.0 - smoothstep(92.0, 125.0, abs(p.y));
    vec3 body = color * mix(1.1, 0.72, riverDepth);
    body *= 0.94 + 0.06 * dot(swell, vec2(0.4, 0.6));
    body += vec3(0.004, 0.008, 0.01) * uDay;
    float reflectance = mix(0.16, 0.96, fresnel);
    vec3 outgoing = mix(body, reflected * 0.92, reflectance);

    float fogDensity = mix(0.00082, 0.00045, uDay);
    float fogAmount = 1.0 - exp(-pow(distanceToEye * fogDensity, 2.0));
    gl_FragColor = vec4(mix(outgoing, uFogColor, fogAmount), 1.0);
  }
`;

export function createRiverSurface() {
  const width = Math.max(768, Math.min(1536, window.innerWidth));
  const height = Math.max(512, Math.min(1024, window.innerHeight));
  const mesh = new Reflector(new THREE.PlaneGeometry(2800, 272), {
    textureWidth: width,
    textureHeight: height,
    clipBias: 0.003,
    multisample: 0,
    shader: {
      name: 'FlowingRiver',
      uniforms: {
        tDiffuse: { value: null },
        textureMatrix: { value: new THREE.Matrix4() },
        color: { value: new THREE.Color(0x07151e) },
        uFogColor: { value: new THREE.Color(0x081527) },
        uNormalMap: { value: null },
        uNormalReady: { value: 0 },
        uReflectionTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
        uTime: { value: 0 },
        uDay: { value: 0 },
      },
      vertexShader,
      fragmentShader,
    },
  });
  mesh.name = 'ZayanderudWater';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  const uniforms = (mesh.material as THREE.ShaderMaterial).uniforms;
  let disposed = false;

  const normalMap = new THREE.TextureLoader().load('/textures/river-normal.jpg', () => {
    if (!disposed) uniforms.uNormalReady.value = 1;
  });
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = 8;
  normalMap.colorSpace = THREE.NoColorSpace;
  uniforms.uNormalMap.value = normalMap;

  // Stars stay in the sky; moving water cannot resolve them as bright point reflections.
  const renderReflection = mesh.onBeforeRender;
  mesh.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
    mesh.getReflectionCamera(camera).layers.set(0);
    renderReflection.call(this, renderer, scene, camera, geometry, material, group);
  };

  const night = new THREE.Color(0x07151e);
  const day = new THREE.Color(0x355b54);
  const nightFog = new THREE.Color(0x081527);
  const dayFog = new THREE.Color(0xbcdcec);

  return {
    mesh,
    uniforms,
    setDay(value: number) {
      uniforms.uDay.value = value;
      uniforms.color.value.lerpColors(night, day, value);
      uniforms.uFogColor.value.lerpColors(nightFog, dayFog, value);
    },
    dispose() {
      disposed = true;
      normalMap.dispose();
      mesh.dispose();
    },
  };
}
```

## src/utils/cn.ts

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

```
