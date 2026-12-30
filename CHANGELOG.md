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
  composite, plus localization-integrity tests; suite reached 6 files / 46 tests. All 15 `screenshots/` frames
  re-rendered from the new pipeline (21–126 s each through software WebGL2, no page errors).
- Fixes in TEST_REPORT.md §5 items **17–23** (sky far-plane disc, double-lit overexposure, chromatic fringing,
  coloured aliasing on the ground, the translucent bag dome, striped pile flanks, washed-out pile colour).

### Reference-driven world pass (same 1.1.0 build)
Reviewed against a published can-crushing simulator for art direction only — every mesh, texture, material and
line of code here is generated procedurally by this repo, and the branding, economy and world layout stay our own.
- **The barn** (`src/world/World.ts`): the shed is now a painted agricultural barn — oxide-red barn boards with
  nailed, sun-bleached planks (`barnSidingTexture`), pale casing boards at every corner, jamb and header, a shingled
  gable roof with a real overhang, cut soffit boards, verge trim and ridge cap, a plank floor on a stone footing,
  two cross-braced plank doors on strap hinges **standing open to the outside**, cased side windows wired into the
  night-glow set, a gooseneck lantern added to `porchLights`, a red threshold mat, shelving with jars, crates, a
  pallet of bagged cans, and a broom and shovel by the door.
- **A plain of cans to the horizon**: new `fieldCoverage`/`fieldHeight`/`canField` build one 420 m heightfield
  (168×168) tiled with a chunkier can mat (`canFieldTexture`) at 5.2 m per tile, rising ~2.4 m out of the lot and
  banked against the barn's sides and back so the building reads as buried. Houses settle into the plain, tree
  trunks disappear into it, and shrubs/stones are suppressed where it covers the ground.
- **The crusher rebuilt from photographs of real shop presses**: an oxide-red arbor press bolted to a steel bench —
  machined columns with bolt rows, a cap-plated crossbeam, a chrome ram on a sliding stroke, a cream analog tonnage
  dial whose **needle sweeps with the load**, upright cans standing in a row (1→6 as the batch grows) that squash
  under a flat plate, a bell-crank lever with a rubber grip, yellow/black hazard chevrons on the bed lip, a bolted
  nameplate/DANGER decal sheet, a pump + hydraulic hose on the powered tiers and a bin that catches crushed discs.
  The press dwells at the bottom of its stroke instead of snapping, and the level scale cap came down to 1.15 so it
  still clears the plaque.
- **First-person rig**: black plastic bin liner (creased `plasticCreaseTexture`, held low and central, twist-knotted
  neck) instead of a tan canvas sack, and red plaid flannel sleeves (`plaidTexture`).
- **HUD re-laid out** to the conventions of the genre: purse + coins/hr top-left, the running crushed count with its
  orange next-goal bar pinned top-centre, bag/hopper/queue/throughput/clock pills bottom-left (the bag pill turns
  amber when full) and the interaction prompt in the lower corner instead of over the crosshair. New `HudState`
  object, `CRUSH_GOALS`/`nextGoal()` in `Config.ts`, four new localized keys.
- `pbr()` gained a `tint` option so textures that baked out too dark can be lifted without repainting them;
  chromatic aberration came down from 0.012 to 0.007 (the plain is full of high-contrast edges); the pendant
  bulb was shrunk after it bloomed into a beach ball.
- **Cans underfoot**: `lotCarpet` lays a ~0.34 m carpet of cans across the whole yard, so you wade through them
  instead of walking on grass between them — the shed, the doormat apron and the shop board stay clear.
- **The lever is pulled with the mouse**: holding LMB and *dragging down* at a hand press (levels 1–2) accumulates
  a pull, and the stroke only advances as far as that pull lets it — stop halfway and the ram stops halfway, let go
  and the handle springs back. The lever, the ram and the gauge needle all mirror the grip between cycles too
  (`Crusher.setLeverPull`), and `qa.pullLever(v, holdSec)` can pin it for captures. Powered tiers keep their clock.
- Suite is 6 files / **47 tests**: added a regression test that the plain never enters the shed footprint or the
  walk corridor (it originally buried the press under 1.5 m of cans). All 16 frames (the 15 originals plus the
  new lever-pull frame) re-rendered from this build, no page errors.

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
