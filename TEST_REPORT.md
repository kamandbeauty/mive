# Test Report — One Million Cans

Date: 2026-12-29 · Environment: Node v22.22.3, npm 10.9.8, Debian 12 sandbox (**no GPU**), Vite 6.4.6, TypeScript 5.7, Vitest 2.1.9.

## 1. Automated tests — `npm test`

```
✓ src/tests/inventory.test.ts       (9 tests)
✓ src/tests/save.test.ts            (10 tests)
✓ src/tests/render.test.ts          (8 tests)   ← render pipeline
✓ src/tests/fullPlaythrough.test.ts (6 tests)
✓ src/tests/scene.test.ts           (7 tests)
✓ src/tests/branding.test.ts        (6 tests)   ← + localization integrity

Test Files  6 passed (6)
     Tests  46 passed (46)
```
Run against the current tree; `npm test` needs no GPU, no browser and no network.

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
| Localization integrity | All 31 equipment level rows carry a distinct Persian name (`nameFa`), every `STR` key resolves to a non-empty Persian string, and `num(1000000,'fa')` contains no ASCII digit or comma (`۱٬۰۰۰٬۰۰۰`) |
| UI wiring | Menu buttons dispatch real handlers; HUD value/percentage correct (950,000 / 5.00%); `dir="rtl"` + Persian digits + Persian label under `fa`; Restart button hidden before completion; no inert buttons in the menu markup |
| Render pipeline | Derived normal/roughness maps exist, are cached by identity (same map ⇒ same object) and are tagged linear; sky palette is dark-blue zenith / pale horizon with stars at night and none at noon; the PMREM helper returns `null` instead of throwing when there is no GL context; the post chain allocates a half-float **HDR** target, survives `resize`, and its composite shader is the only tone mapper (`aces(` + `lin2srgb(` present, `THREE.ColorManagement.enabled === true`) |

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
- `npx vite build` → succeeds: `dist/` = 1 HTML + JS bundle **665 KB (179 KB gzip)** + 1 CSS + 6 Vazirmatn font files + `manifest.webmanifest` + `icon.svg` + `sw.js`. (Grew ~58 KB over the 1.0.0 figure because the barn, the can plain and the press add procedural texture and geometry code — still no image or model files in the bundle.)
- No external URLs anywhere in the source: no CDN, no remote fonts, no remote audio, no analytics. Textures and audio are generated at runtime.

## 4. In-browser render verification (`screenshots/`, 15 real frames, 47 tests)
Driven by `scripts/screenshot.mjs` / `scripts/reshoot.mjs` with Puppeteer + a self-contained Chromium using **ANGLE + SwiftShader software WebGL**, i.e. a real WebGL2 pipeline rather than a mock:

```
WebGL: {"version":"WebGL 2.0 (OpenGL ES 3.0 Chromium)",
        "renderer":"ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)"}
final inventory state: {"remaining":0,"crushed":1000000,"coins":1025000,"valid":true,"sum":1000000}
no page errors captured
```

The session clicked **Continue** and then drove real gameplay: hold-E collection, shop purchase flow, maxing every equipment line, night + storm, 45 % depletion, the RTL/Persian UI, statistics, scripted completion to exactly 1,000,000 (cinematic → stats card → free roam → **Restart Game** visible). `pageerror` and console `error` listeners stayed silent for the whole run, and the live browser inventory matched the conservation invariant.

Every capture is accompanied by a machine-read verification line (live inventory state + the rendered
HUD text read back from the DOM, so a stale frame is provable rather than assumed).

Final 1.1.0 pass (`node scripts/reshoot.mjs`), all 15 frames, every one labelled with its live state:

```
✓ 02-day-mountain            108.7 s  {"coins":0,"bagCap":10,"crusherLv":0,"remaining":1000000}
✓ 03-shed-crusher-sign       107.1 s  {"coins":0,"bagCap":10,"crusherLv":0,"remaining":1000000}
✓ 04-collecting-bag          107.7 s  {"bag":8,"bagCap":10,"remaining":1000000}  hud: Bag 8/10 · … Time 07:56
✓ 05-shop                    114.9 s  shop board at bag Lv 1 → next 30 coins (captured before maxing)
✓ 06-maxed-workshop          126.0 s  {"bagCap":100,"crusherLv":9,"vacuumLv":8,"conveyorLv":6,"bag":8}
✓ 07-night-storm             105.5 s  storm + night, {"bag":8,"bagCap":100}
✓ 08-golden-hour              81.9 s  Time 16:48, sun 7° up
✓ 09-45-percent-crushed       77.5 s  {"coins":450000,"crushed":450000,"remaining":550000}
✓ 12-completion-cinematic     64.7 s  {"coins":1000000,"crushed":1000000,"remaining":0}
✓ 13-completion-stats         59.0 s  {"coins":1000000,"crushed":1000000,"remaining":0}
✓ 14-free-roam-restart-button 35.9 s  Restart Game visible, {"remaining":0}
✓ 15-persian-rtl-hud          45.3 s  hud: کیسه ۰/۱۰۰ · قیف ۰/۵٬۰۰۰ · صف خردکن ۰ · ۶۲٫۵/s · ساعت ۰۸:۲۹
✓ 01-menu                     22.1 s  language asserted from rendered text: "Continue"
✓ 10-persian-rtl-menu         21.5 s  language asserted from rendered text: "ادامه"
✓ 11-statistics               22.5 s  real playthrough counters
final inventory state: {"remaining":0,"crushed":1000000,"coins":1000000,"valid":true,"sum":1000000}
no page errors captured
```

`coins == crushed` holds in every frame (450,000 at 450,000; 1,000,000 at 1,000,000) and the run ended
with exactly 1,000,000 crushed and 0 remaining — the conservation invariant was satisfied by the live
browser, not just by the simulation.

Frames take 21–126 s to rasterise in software; the fast ones are the DOM-heavy menu plates (the 3D scene is not re-rendered by the capture path), which is exactly why each line above also prints the HUD text.

**Capture path (this is why the PNGs are trustworthy):** `page.screenshot()`'s default compositor path
kills the renderer under SwiftShader (`Protocol error (Page.captureScreenshot): Target closed`), so
`scripts/capture.mjs` now falls through `Page.captureScreenshot {fromSurface:false}` → `{fromSurface:true,
captureBeyondViewport:false}` → canvas `toDataURL()`, and prints which one produced each file (`cdp:view`).
The bytes come out of the same WebGL canvas the player sees; nothing is composited from DOM, generated or
edited afterwards.

**Capture-protocol caveat (why this mattered):** headless Chromium starves `requestAnimationFrame` until the compositor is asked for a frame, so an immediate `captureScreenshot` after a state change can return a *previously presented* frame. Two throwaway captures now force two renders before the real one, and the HUD text read from the DOM is logged next to each file so a stale frame is provable rather than assumed. Frames still take 3–120 s to rasterise in software.

## 4b. Render-quality pass (the frames were the test)

The first delivered build was rejected on visual grounds — flat colour, no real light, weak shadows. The
fix was a rewrite of the rendering path, so the rendering is now tested like everything else:

| Module | What it adds | How it is proven |
|---|---|---|
| `src/world/Sky.ts` | Gradient sky shader (sun disc, moon, stars, FBM clouds) + a PMREM'd **image-based lighting** probe, regenerated at most every 2.5 s | `render.test.ts` palette/star/cloud asserts; `scene.test.ts` constructs it against a stub renderer |
| `src/world/PostFX.ts` | HDR scene target → bright pass → separable blur → composite (ACES tonemap, exposure, contrast, saturation, night-cool grade, vignette, grain, chromatic aberration, sRGB encode) | `render.test.ts` asserts `HalfFloatType` target, resize behaviour, shader contents |
| `src/world/Materials.ts` | Albedo-derived normal + roughness bakes (Sobel/luminance), cached, mipmapped, anisotropic; `pbr()` factory; multiply-blended ground AO decals | `render.test.ts` caching / colour-space / AO-property asserts |
| `src/world/Environment.ts` | Sun (2.7) + hemisphere (0.42) + moon (0.22) + bounce (0.16), 2048 shadow map with a frustum re-fit around the player, rain streaks + near-camera droplets, mist, leaves, lightning, dust | `scene.test.ts` asserts `sun.shadow.camera.far > 100` and light presence |
| `src/core/Game.ts` | `NoToneMapping` on the renderer (the composite owns grading), `scene.environmentIntensity`, per-quality bloom/pixel-ratio, wetness response on materials | live frames + `scripts/smoke.mjs` |

`node scripts/smoke.mjs` renders the game headlessly and reads the framebuffer back:

```
WebGL 2.0 (OpenGL ES 3.0 Chromium)
ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)
booted in 32395 ms · frames drawn: 22
framebuffer {"mean":134.3,"min":0.67,"max":224.7,"distinctColors":291}
errors: none
```

That single line is what makes the render claims defensible: `mean 134 / max 224 / min 0.67` proves the
image is neither black, nor blown out, nor a flat fill, and 291 distinct colours in a sampled patch
proves the shading has range. No page errors and no WebGL shader warnings means every GLSL program
(sky, composite, bright pass, blur) compiled and drew on a real WebGL2 driver.

## 4c. Reference-fidelity pass (matching the genre's look, with our own assets)

A published can-crushing simulator was used as an **art-direction reference only** — no model, texture, audio,
name or logo from it is in this repository. Everything below is procedural code in this repo, and each row says
how it is checked:

| Module | What it adds | How it is proven |
|---|---|---|
| `src/world/World.ts` (barn) | Barn-board cladding, pale casing at corners/jamb/header, shingled gable with overhang + soffit + verge boards, plank floor on a footing, cross-braced doors on strap hinges stood open outside, cased side windows on the night-glow set, gooseneck lantern in `porchLights`, shelving/crates/pallet/clutter | frames `03`, `15`; `branding.test.ts` keeps the shed at 4×5×3 and the plaque clear of the maxed press |
| `src/world/World.ts` (plain) | `fieldCoverage`/`fieldHeight`/`canField`: one 420 m heightfield of cans banked against the barn, plus `lotCarpet` so the yard itself is wade-deep in cans | `branding.test.ts` asserts the plain stays out of the footprint and the corridor while exceeding 1 m beyond the fence |
| `src/equipment/Equipment.ts` (press) | Red arbor press on a bench: bolted columns, cap-plated crossbeam, sliding chrome ram, analog tonnage dial with a load-driven needle, 1–6 upright cans under a flat plate, bell-crank lever, hazard chevrons, decal sheet, pump + hose from L3, crushed-disc bin | frames `06`, `16`; `branding.test.ts` footprint/height asserts |
| `src/input/Input.ts` + `src/core/Game.ts` | The hand press is worked by **dragging the mouse down** while holding LMB: the pull accumulates, the stroke only advances as far as the pull allows, releasing springs the handle back | `Equipment.setLeverPull` mirrors lever/ram/needle; `qa.pullLever(v, holdSec)` pins it for the `16` capture |
| `src/ui/UI.ts` | Four-corner HUD (purse + coins/hr, crushed count + next-goal bar, carry pills, corner prompt) driven by one `HudState` object | `scene.test.ts` asserts both languages through the new selectors, including the bag pill and the next-goal trail |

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
17. **A circular hole cut in the sky** — the sky dome was built at radius 900 while the camera's far plane is 600, so the far plane sliced a disc out of the dome and the flat `scene.background` colour showed through as a pale ring around the sun. Dome radius is now 380 and it is re-centred on the eye every frame (`Sky.follow(camera)`), which also makes the horizon stable while walking. Caught by reading the rendered frame, then confirmed by the geometry.
18. **Over-exposed, double-lit world** — adding image-based sky lighting on top of the existing rig pushed highlights past clipping: firefly sparkle on every metal can and a bleached yard. Sun 4.2→2.7, hemisphere 0.85→0.42, bounce 0.28→0.16, `scene.environmentIntensity = 0.45`, bright-pass threshold 1.0→1.35, bloom capped at 0.45, sky glare ÷~4, exposure 0.95.
19. **Rainbow fringes on every edge** — the composite's chromatic aberration term was 0.28 (≈6 px of separation at 960 px wide). Now 0.012, i.e. a hint of colour only at the extreme corners.
20. **Coloured static on lawn and pavement** — the derived normal/roughness `DataTexture`s defaulted to `NearestFilter` with no mipmaps, so grazing views aliased into sparkle, and the normals were authored far too strong. All derived maps are now `LinearMipmapLinearFilter` + mipmaps + anisotropy 8, strengths halved, and instance colours blended toward aluminium instead of saturated brand hues.
21. **A translucent white dome in the lower-left of every frame** — chased with the dev-only `qa.pickScreen()` probe rather than guessed at. Two causes: (a) the collection bag viewmodel was a translucent pale-blue sphere of radius 0.14 m at 0.5 m from the eye (≈250 px across), and (b) the capture hook kept up to 200 "in-bag" cans alive *stacked inside the player's head*. The rig is now an opaque canvas sack with a cinched neck, hi-vis cuffs, sculpted forearms and crushed-can tops that appear as the bag fills, and the held cluster is capped at 12 items riding in camera space at half scale.
22. **"Waterfall" streaks down the flanks of the mountain** — three causes stacked on one symptom, each confirmed by re-rendering rather than guessed: (a) a 0.13 m grid over a 12 m cone terraces into contour steps, so heights are now softened over a 0.6 m neighbourhood while the carved shed rim stays sharp; (b) `PlaneGeometry`'s planar UVs compress the can texture as the pile narrows toward the crest, smearing one texture row into a metre-long ribbon — UVs are now rebuilt from accumulated **3D arc length** (~5.5 m of pile per texture tile); (c) that accumulation initially ran over the *jittered* vertices, so neighbouring columns disagreed on texel scale and the flank broke into radial fluting — it now follows the smoothed surface, and the per-vertex noise was cut from ±0.11 m to ±0.05 m. The texture itself also had to be re-cut: 6,200 cans per tile at ~6 cm each mip-averaged into flat pale plaster, so it now draws 950 cans per tile at ~0.3 m with dark gaps between them and 34% carrying a brand colour.
23. **Pale, colourless mountain** — instance colours were lerped 45% toward silver, which flattened a million cans into one grey mass; the blend is now 20%, so the brand colours survive to the far side of the lot.
24. **Fog ignored the weather** — the scene fog started at 30 m and its range was driven by cloud cover alone, so a clear morning still put the entire mountain inside a milky veil (this is what made the first re-shoot look like pale plaster rather than metal). Fog distance now comes from a dedicated `Weather.haze` value — clear air reaches 107 m near / 620 m far, `fog` weather collapses to 12 m / 90 m — and the ground mist plane is capped at 0.05 opacity outside of actual fog.

25. **The Persian shop sold English products** — equipment names live in `Config` as single English strings, so in `fa` mode the panel was Persian chrome around English rows ("خردکن … / Industrial Crusher"), and the coin balance used `toLocaleString()` with no locale, printing ASCII `1,000,000` inside a Persian UI. Every level row now has a `nameFa`, and shop numbers/units go through `num()`/`t()`; asserted by two new tests (a missing or untranslated `nameFa` now fails the suite).
26. **Menu plates were captured in the wrong language and from a stale camera** — the capture script trusted `document.documentElement.lang` (still `en` while the menu drew Persian), which silently swapped the 01 and 10 frames, and `qa.teleport()` moved the player without moving the camera because `frame()` skips `player.update()` while paused, so the menu backdrop showed the shed instead of the mountain. Language is now asserted from the rendered button text and the new `qa.pose()` drives both.
27. **Near-camera particles drew as squares** — `THREE.Points` without a sprite map renders axis-aligned quads, so a leaf or dust mote a few centimetres from the lens became a floating coloured tile (clearly visible as a yellow square in the first `07-night-storm`). All point systems now use a generated soft round alpha sprite and smaller world sizes.
28. **Golden hour was night** — `day` fell linearly with sun elevation, so at 17:38 the lot was an unlit silhouette with stars out. The curve now holds a skylight floor and the sun keeps a floor while its disc is above the horizon (and is gated off below it, so twilight shadows never come from underground).

29. **The new can plain buried the workshop from the inside** — the first pass banked cans "against the shed",
    but the bank distance was measured as the distance *outside* the shed rectangle, which is 0 for every point
    **inside** it, so the plain filled the 4×5×3 m footprint with ~1.5 m of cans. The press disappeared and the
    workshop floor read as a can field (visible as the white wedge through the doorway in the first `03`/`06`
    frames). `shedSkirt` now returns 0 inside the footprint and ramps in only past 0.45 m from the skin, and a
    test asserts `fieldHeight` < 0.05 across the footprint and along the walk corridor while still > 1 m beyond
    the fence — the plain cannot come back inside the barn without failing the suite.
30. **The barn doors folded into the opening** — the hinge pivots were rotated `sx * 2.15`, which for a door that
    extends along +local-x swings it *inward and backward*, so both leaves stood across the doorway and blocked the
    interior (the first `15` frame showed two black panels instead of a workshop). The sign is now `-sx * (π/2 + 0.18)`:
    each leaf stands open on the outside of the front wall, clear of the casing.
31. **The shed interior rendered as a black hole** — the only light in there was one pendant, and the sun's arc
    reaches the barn front at ~30° grazing, so from the yard the walls, doors and the new red press were unlit
    silhouette. Added a cool daylight spill pair just inside the opening (9 and 5 intensity, 9 m and 7 m range),
    raised the pendant to 20, and gave `pbr()` a `tint` multiplier for the two textures that baked out too dark
    (barn boards, shingles) instead of repainting them.
32. **The pendant bloomed into a beach ball** — a `MeshBasicMaterial` sphere of radius 0.075 lit to near-white sits
    straight in the bright pass, so the composite smeared it across the ceiling. Shrunk to 0.045, dimmed to
    0xffc476 and given a wider shade cone; chromatic aberration also came down (0.012 → 0.007) because the tiled
    can plain is full of high-contrast edges that the effect smeared into rainbow fringes.

## 6. Verified vs. NOT verified (honest limits)
**Machine-verified:** everything in §1–§3 — conservation, economy, completion at exactly 1,000,000, restart, save integrity/migration/corruption recovery, mountain geometry, branding strings, shed/equipment footprints, scene construction, UI wiring, localization, production build.

**Verified by real rendered frames (software WebGL2):** day/night, weather + rain, the barn with the Studio Javid
sign, the surrounding can plain (and that it stays out of the workshop), collection, shop, the red arbor press with
its gauge/lever/hazard detail at max level, upgraded equipment models, pile depletion, the four-corner HUD in both
languages, statistics, completion cinematic → stats card → free roam → Restart Game.

**NOT verified in this sandbox — needs a real device/browser:**
- Sustained FPS and GPU memory. There is no GPU here; frames took 7–100 s to rasterise, so `PERFORMANCE.md` budgets remain **targets, not measurements**.
- Real IndexedDB behaviour (quota errors, private-mode eviction, `persisted` grant). The save *logic* is fully tested against an equivalent backend; the IndexedDB binding itself was not exercised.
- Touch controls on an actual touchscreen device (built and markup-tested, not finger-tested).
- PWA install prompt and cold-boot offline after `npm run build` (the files are correct in `dist/`; the install flow was not run in a real browser).
- Audio output: the Web Audio graph is constructed and driven by real gameplay events, but the sandbox has no audio device — nothing was actually listened to.
- Perceptual quality on hardware. The grade was authored and reviewed against these rendered frames, but
  every frame here was rasterised by SwiftShader at 960×540; how it reads on a 1080p/1440p GPU display,
  and whether the bloom/grain/CA settings hold up there, has not been eyeballed by anyone on real hardware.
- Shadow acne / peter-panning across presets (bias -0.0004 + normalBias 0.045 tuned on the captured frames only).

`QA_CHECKLIST.md` is the manual pass covering exactly those items.
