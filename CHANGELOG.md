# Changelog — One Million Cans

## 1.1.0 — Render quality overhaul
Prompted by review: the delivered build was too flat in colour, lighting and shadow. Not a filter on top of
the old renderer — the lighting, material and grading path were rebuilt.
- **Real sky as a light source** (`src/world/Sky.ts`): gradient/sun/moon/star/FBM-cloud shader, and a PMREM
  probe of that sky feeding image-based lighting into every PBR material (cached, regenerated ≤ every 2.5 s).
- **Hand-written HDR post chain** (`src/world/PostFX.ts`): scene → half-float target → bright pass → separable
  blur → composite with ACES tone mapping, exposure, contrast, saturation, night-cool grade, vignette, film
  grain, chromatic aberration and an explicit linear→sRGB encode. Renderer tone mapping is off so grading
  happens in exactly one place.
- **Materials** (`src/world/Materials.ts`): every surface moved from flat Lambert-ish colour to
  `MeshStandardMaterial` with albedo-derived **normal** and **roughness** maps (baked once, cached, mipmapped,
  anisotropic), per-material environment intensity, and multiply-blended ground **AO** decals under houses,
  fences, the crusher and the pile.
- **Lighting rig** (`src/world/Environment.ts`): sun + hemisphere + moon + bounce with a 2048 shadow map whose
  frustum is re-fit around the player each frame (quality-scaled 18/26/34 m span), so contact shadows stay
  crisp while you walk; wetness now drives roughness/specular response on roads, the pile and the sign.
- **Texture detail** (`src/world/Textures.ts`): grass with tonal patches, dirt and layered blades; asphalt with
  9,000 aggregate stones, tar repairs and oil stains; concrete with blotches and control joints; wood with knots;
  siding with butt joints; dimensional-shingle roof; a per-can cylindrical mountain sheet; new aluminium can skin.
- **World geometry**: height-following lot ground, house foundations/fascia/gutters/muntins/sills/curtains,
  driveways, parked cars with rims, mailboxes, wheelie bins, jittered sidewalk slabs, curbs, worn lane dashes,
  picket fences, hedges, pines/maples/oaks with root flares, hydrants, poles with catenary wires and lamp
  fixtures, and a lined shed interior with rafters, ridge cap, oil stains, sign screws and a pendant fitting.
- **First-person rig rebuilt**: opaque canvas sack with cinched neck, drawstring, shoulder strap and crushed-can
  tops that appear as it fills; sculpted forearms with hi-vis cuffs and gloves; vacuum lance with a grip.
- Adaptive quality now also governs the post chain (resolution scale, bloom strength per preset, shadow span).
- **Twilight fix**: the day curve reached zero the moment the sun touched the horizon, so 17:38 rendered as a
  night silhouette with stars out; dusk now keeps a skylight floor, and the sun has an intensity floor while its
  disc is above the horizon (gated off below it, so twilight shadows never come from underground).
- **Weather-driven fog**: new `Weather.haze` feeds fog distance instead of cloud cover (clear air 107–620 m,
  `fog` weather 12–90 m). Fog previously began at 30 m regardless of weather, which pale-washed every daytime frame.
- **Round particles**: leaves, rain droplets and dust use a generated soft alpha sprite; `THREE.Points` without one
  draws squares, so a mote near the lens showed up as a floating coloured tile.
- **Persian shop**: all 31 equipment rows have `nameFa`, and shop figures/units go through `num()`/`t()` — in `fa`
  mode the panel used to be Persian chrome around English product names and ASCII digits.
- New `src/tests/render.test.ts` (8 tests) covering derived maps, sky behaviour, PMREM null-safety and the HDR
  composite, plus localization-integrity tests; suite is 6 files / **46 tests**. All 15 `screenshots/` frames
  re-rendered from the new pipeline (21–126 s each through software WebGL2, no page errors).
- Fixes in TEST_REPORT.md §5 items **17–23** (sky far-plane disc, double-lit overexposure, chromatic fringing,
  coloured aliasing on the ground, the translucent bag dome, striped pile flanks, washed-out pile colour).

## 1.0.0 — Initial release
- Complete playable game: FPS controller, 1M-can authoritative inventory, 12 m mountain, shed + Studio Javid sign (javiiid.ir), shop board.
- Equipment: bags (5), crushers (10), vacuums (8), conveyors (6), hopper with backpressure.
- Day/night cycle (45 min), 8 weather states, procedural audio, EN/FA RTL UI, mobile touch controls.
- IndexedDB autosave (10 s) with backup/checksum/migration, export/import, PWA offline support.
- Completion cinematic, final statistics, post-completion free roam, Restart Game flow.
- Vitest suite: 35 tests across 5 files (inventory, economy, full-playthrough simulation, save integrity, scene construction, branding).
- QA tooling: dev-only `window.__omc` hooks + `scripts/screenshot.mjs` / `scripts/reshoot.mjs` capture 15 real WebGL2 frames through software rendering (ANGLE/SwiftShader), with per-shot inventory state verification and page-error capture.
- Localized HUD: Persian digits throughout (counters, percentage with ٪, in-game clock), translated status line, no ASCII padding of Persian numerals.
- Fixed-geometry guarantees enforced by tests: crusher/vacuum/conveyor cannot outgrow the 4×5×3 m shed, and the maxed crusher never reaches the Studio Javid sign.

### Fixes found by testing (see TEST_REPORT.md §5 for detail)
- Mountain crest was inside the carved shed footprint (max height was ~10.9 m instead of 12 m).
- `nearest()` was O(1,000,000) per collection query — replaced with a spatial grid (~11 µs/query).
- Save export produced files its own importer rejected; `String.fromCharCode(...)` overflowed the stack on the 125 KB bitset; sampled checksum missed single-bit corruption.
- Maxed crusher could overlap the sign; conveyor could extend through the shed wall; vacuum hose stretched across the whole lot.
- `toLocaleString` crashed the HUD (`maximumFractionDigits` out of range) and ASCII-padded Persian clock digits.
- Settings sliders forced the main menu open and wrote to storage on every tick (now debounced).
