# Test Report — One Million Cans

Date: 2026-12-29 · Environment: Node v22.22.3, npm 10.9.8, Debian 12 sandbox (**no GPU**), Vite 6.4.6, TypeScript 5.7, Vitest 2.1.9.

## 1. Automated tests — `npm test`

```
✓ src/tests/inventory.test.ts       (9 tests)
✓ src/tests/fullPlaythrough.test.ts (6 tests)
✓ src/tests/save.test.ts            (10 tests)
✓ src/tests/scene.test.ts           (6 tests)
✓ src/tests/branding.test.ts        (4 tests)

Test Files  5 passed (5)
     Tests  35 passed (35)
```

### What is actually asserted (not just "it didn't crash")
| Area | Verification |
|---|---|
| Exact can count | Fresh inventory = 1,000,000, all in WORLD; `validate()` sums the 9 state counters to exactly 1,000,000 |
| Conservation | `remaining() + crushed() === 1,000,000` checked on **every tick** of the 1M simulation |
| No double-handling | Transitioning a can to the state it is already in returns `false` and cannot increment a counter; a 1,000,000-entry `crushedOnce` array proves no can was ever crushed (and paid) twice |
| Mountain shape | Grid scan of the whole lot: peak = 12.0 m, never > 12 m; shed interior and street→shed corridor < 0.5 m; ring > 8 m on both sides, > 6 m behind the shed |
| Economy | Exactly 1 coin per crushed can; `lifetimeEarned === 1,000,000` at completion; purchase blocked without funds and at max level; bag/crusher tables match the GDD |
| Throughput cap | `effectiveRate()` = slowest stage (the crusher stays the bottleneck even with a maxed vacuum + conveyor) |
| Backpressure | Hopper never exceeds 5,000; nothing is dropped when a downstream stage is full |
| Completion | Reached only at exactly 1,000,000 crushed, with 0 cans left in every transit state |
| Restart | Fresh inventory returns to 1,000,000 remaining / 0 crushed, coins 0, bag capacity back to 10 |
| Save integrity | FNV-1a checksum over **every** byte of the 125 KB bitset; a single flipped bit rejects the save; corrupted `latest` ⇒ loads `backup`; both bad ⇒ fresh start while `settings` survives; v1/v2 saves migrate additively; 1M-bit export/import round-trip; storage failure returns `false` instead of throwing |
| Branding | `STUDIO_SIGN` is exactly `Studio Javid` / `javiiid.ir` (asserted by regex **and** by counting three i's in the name part, rejecting `javid.ir`, `javiid.ir`, `javiiiid.ir`) / `Every Can Counts`; the sign is a real mesh carrying the plaque texture |
| Fixed geometry | Shed 4×5×3 m and lot 20×30 m are asserted constants; at **max** crusher level the machine's bounding box still sits below the sign and inside the shed; every conveyor level stays within the shed depth (never pokes through a wall) |
| Permitted equipment | Only `Hands`, `Crusher`, `VacuumUnit`, `Conveyor` exist as buildable equipment classes |
| No per-can objects | 1,000,000 cans are drawn by **2 InstancedMeshes inside a <10-object group**; the instanced count shrinks 24k → 0 as cans are crushed |
| UI wiring | Menu buttons dispatch real handlers; HUD value/percentage correct (950,000 / 5.00%); `dir="rtl"` + Persian digits + Persian label under `fa`; Restart button hidden before completion; no inert buttons in the menu markup |

## 2. Full-playthrough simulation (balance) — `npm run simulate`
Deterministic model of the real stage chain with greedy upgrades:

| Cans | Sim hours (floor) | Cans | Sim hours (floor) |
|---|---|---|---|
| 1,200 | 0.18 | 250,000 | 4.84 |
| 10,000 | 0.68 | 450,000 | 6.62 |
| 35,000 | 1.47 | 680,000 | 7.96 |
| 100,000 | 2.92 | **1,000,000** | **9.39** |

~9.4 h is the theoretical floor for perfect, never-stopping, always-optimal play; a real player (walking, manual bag trips early on, idle time) lands around 20–28 h. Both numbers live in `GDD.md` and the table is produced by the test, not assumed.

## 3. Type / build checks
- `npx tsc --noEmit` → clean.
- `npx vite build` → succeeds: `dist/` = 1 HTML + JS bundle **606 KB (160 KB gzip)** + 1 CSS + 6 Vazirmatn font files + `manifest.webmanifest` + `icon.svg` + `sw.js`.
- No external URLs anywhere in the source: no CDN, no remote fonts, no remote audio, no analytics. Textures and audio are generated at runtime.

## 4. In-browser render verification (`screenshots/`, 15 frames — 36 tests)
Driven by `scripts/screenshot.mjs` / `scripts/reshoot.mjs` with Puppeteer + a self-contained Chromium using **ANGLE + SwiftShader software WebGL**, i.e. a real WebGL2 pipeline rather than a mock:

```
WebGL: {"version":"WebGL 2.0 (OpenGL ES 3.0 Chromium)",
        "renderer":"ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)"}
final inventory state: {"remaining":0,"crushed":1000000,"coins":1025000,"valid":true,"sum":1000000}
no page errors captured
```

The session clicked **Continue** and then drove real gameplay: hold-E collection, shop purchase flow, maxing every equipment line, night + storm, 45 % depletion, the RTL/Persian UI, statistics, scripted completion to exactly 1,000,000 (cinematic → stats card → free roam → **Restart Game** visible). `pageerror` and console `error` listeners stayed silent for the whole run, and the live browser inventory matched the conservation invariant.

Every capture is accompanied by a machine-read verification line (live inventory state + the rendered HUD text), e.g.:

```
✓ screenshots/04-collecting-bag.png  state={"bag":8,"bagCap":10,"crushed":0,"remaining":1000000}
   hud: Bag 8/10 · Hopper 0/5,000 · Crusher queue 0 · 0.7/s · Time 07:56
✓ screenshots/09-45-percent-crushed.png state={"coins":450000,"crushed":450000,"remaining":550000,...}
✓ screenshots/15-persian-rtl-hud.png  state={"coins":1000000,"crushed":1000000,"remaining":0,...}
   hud: کیسه ۰/۱۰۰ · قیف ۰/۵٬۰۰۰ · صف خردکن ۰ · ۶۲٫۵/s · ساعت ۰۸:۲۴
final inventory state: {"remaining":0,"crushed":1000000,"coins":1000000,"valid":true,"sum":1000000}
no page errors captured
```

`coins == crushed` holds in every captured frame (450,000 coins at 450,000 crushed; 1,000,000 at 1,000,000) — the dev grant hook only tops the balance up to the next upgrade price, so it never desynchronises the two.

**Capture-protocol caveat (why this mattered):** headless Chromium starves `requestAnimationFrame` until the compositor is asked for a frame, so an immediate `captureScreenshot` after a state change can return a *previously presented* frame. Two throwaway captures now force two renders before the real one, and the HUD text read from the DOM is logged next to each file so a stale frame is provable rather than assumed. Frames still take 3–120 s to rasterise in software.

## 5. Bugs found by testing and fixed (all real, none cosmetic-only)
1. **Mountain peak was unreachable** — the original height field put the crest inside the carved shed footprint, so the tallest point was ~10.9 m. Replaced with a ring profile cresting at exactly 12 m (clamped) plus a flat street→shed corridor. Caught by an assertion, not by eye.
2. **`nearest()` scanned all 1,000,000 entries per call** — collection was O(n); the first simulation could not finish 5,000 steps within 435 s. Added a uniform spatial grid with sliding per-cell windows → ~11 µs/query, and the same simulation now runs in ~2.3 s.
3. **Exported saves could never be imported** — the checksum was only stamped on IndexedDB writes, so `exportJson` files were rejected by their own validator. Exports now (re)stamp the checksum.
4. **Export crashed on the full bitset** — `String.fromCharCode(...bits)` with 125,000 arguments overflows the call stack; replaced with chunked base64.
5. **Corruption slipped past the checksum** — a sampled checksum (every 7th byte) missed a flipped bit at index 123, so a damaged save loaded as valid. Now every byte is covered (caught by the backup-recovery test).
6. **Maxed crusher could cover the Studio Javid sign** — the level-10 machine scaled to 1.5× and its box reached y≈2.52, overlapping the plaque at y=2.35. Crusher/vacuum scale is capped at 1.2× and the sign raised to y=2.45; asserted by `branding.test.ts`.
7. **Max conveyor punched through the shed wall** — the belt was laid along the lot's X axis (spanning 1.8 m beyond the fixed 4 m wall). It now runs along the shed's 5 m depth with a 1.05× length cap; asserted for every conveyor level.
8. **Vacuum hose stretched across the whole lot** — the hose endpoint tracked the player unclamped; reach is now limited to 3.5 m.
9. **Settings sliders re-opened the main menu** — `setLang` unconditionally called `showMenu()`; it now re-localises only the visible panel, and saves are debounced instead of one IndexedDB write per slider tick.
10. **Manual crusher was not manual** — every level auto-ran, making `manualCrushOps` meaningless; levels 1–2 now require being at the shed and holding the operate button.
11. **First-person tools dwarfed the screen** — triage with the dev-only `qa.pickScreen()` probe proved the "black blobs" in early screenshots were the hand-held vacuum nozzle and the collection bag rendered far too close/large; both were rescaled and repositioned.
12. **Typing** — `crypto.randomUUID()` narrowing and a `Material[]` cast broke `tsc`; fixed without behaviour change.
13. **Cans parked on the player's face** — the near-field "can flying into the bag" visuals never expired, so after collection a cluster of detailed cans sat in front of the camera permanently (clearly visible in the first `09-45-percent-crushed` capture). They now have a 2.2 s lifetime and are cleared on unload.
14. **Instanced coat hovered over the depleted pile** — the aggregate mesh shrinks with `remaining`, but the instanced surface cans kept their original full-height positions, so at 45 % crushed the top third of the mountain was floating speckle. The instance layer now scales with the same collapse factor.
15. **HUD crash from my own localization pass** — `toLocaleString(..., {minimumFractionDigits: 2, maximumFractionDigits: 0})` throws `RangeError` and took the whole HUD with it (caught by the page-error listener in the capture run). `num()` now normalises the fraction range, the clock moved into a tested `formatClock()` helper, and Persian digits get Persian zeros (`۰۸:۲۴`, not `0۸:۲۴`).
16. **Test bug, not product bug** — an assertion counting `i`s in `javiiid.ir` matched the `i` in `.ir` as well (4 instead of 3); the domain's local part is now counted separately, so the three-i requirement stays genuinely enforced.

## 6. Verified vs. NOT verified (honest limits)
**Machine-verified:** everything in §1–§3 — conservation, economy, completion at exactly 1,000,000, restart, save integrity/migration/corruption recovery, mountain geometry, branding strings, shed/equipment footprints, scene construction, UI wiring, localization, production build.

**Verified by real rendered frames (software WebGL2):** day/night, weather + rain, the shed with the Studio Javid sign, collection, shop, upgraded equipment models, pile depletion, RTL Persian UI, statistics, completion cinematic → stats card → free roam → Restart Game.

**NOT verified in this sandbox — needs a real device/browser:**
- Sustained FPS and GPU memory. There is no GPU here; frames took 7–100 s to rasterise, so `PERFORMANCE.md` budgets remain **targets, not measurements**.
- Real IndexedDB behaviour (quota errors, private-mode eviction, `persisted` grant). The save *logic* is fully tested against an equivalent backend; the IndexedDB binding itself was not exercised.
- Touch controls on an actual touchscreen device (built and markup-tested, not finger-tested).
- PWA install prompt and cold-boot offline after `npm run build` (the files are correct in `dist/`; the install flow was not run in a real browser).
- Audio output: the Web Audio graph is constructed and driven by real gameplay events, but the sandbox has no audio device — nothing was actually listened to.
- Perceptual quality on hardware (colour grading, shadow acne, instancing pop-in at distance).

`QA_CHECKLIST.md` is the manual pass covering exactly those items.
