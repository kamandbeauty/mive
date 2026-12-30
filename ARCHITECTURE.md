# Architecture — One Million Cans

## Stack
TypeScript + Vite + Three.js (WebGL2), Web Audio API (procedural, no external assets), IndexedDB, PWA service worker, Vitest.

## Authoritative state vs visuals (spec §28–29)
- `CanInventory`: 1,000,000 cans in TypedArrays — `state: Uint8Array`, `design/sizeIdx: Uint8Array`, `pos: Float32Array(3M)`, `rot: Float32Array(4M)`. Counts per state always sum to 1,000,000 (`validate()`).
- States: WORLD, BAG, VACUUM_INTAKE, VACUUM_STORAGE, HOSE, HOPPER, CONVEYOR, CRUSHER, CRUSHED. Transitions are single-writer and idempotent (no double-count, no double-coin).
- Positions are deterministic from the world seed (rejection sampling inside the 12 m mountain volume), so saves store only the crushed bitset (125 KB) + transit id lists — not 1M positions.
- Visuals (`CanVisuals`): aggregate displaced mesh (silhouette shrinks with remaining fraction) + 24,000 instanced surface cans sampled from authoritative positions (each ≈ 40 cans) + 600 detailed near-field cans with simple physics. Rendering never mutates inventory.

## Modules
`core/Config` (economy tables, single source of truth) · `core/RNG` · `cans/` · `world/` (procedural neighbourhood, shed, textures, **Sky**, **PostFX**, **Materials**) · `player/` · `input/` · `equipment/` (hands, crusher, vacuum, conveyor) · `economy/` · `save/` (IndexedDB, checksum, backup, migration v1→v3) · `audio/` · `ui/` (HUD/menu/shop/settings, EN/FA RTL) · `core/Game` (orchestration, queues, backpressure, completion cinematic).

## Rendering pipeline (1.1.0)
One pass, no third-party post-processing dependency:

```
procedural Sky (BackSide sphere, GLSL gradient/sun/moon/stars/FBM clouds)
   └─ PMREM probe (≤ every 2.5 s, keyed on night · cloud · sun elevation) → scene.environment
sun + hemisphere + moon + bounce (shadow frustum re-fit around the player each frame)
   → MeshStandardMaterial world (albedo + baked normal + baked roughness + env intensity)
   → HDR half-float scene target (renderer tone mapping OFF)
   → bright pass (½ res) → separable blur ×2 (ping-pong)
   → composite: ACES · exposure · contrast · saturation · night-cool grade · vignette · grain
                · chromatic aberration · linear→sRGB encode  → canvas
```

Ownership is explicit, which is what makes the look debuggable: `world/Sky.ts` owns colour *of the light*,
`world/Materials.ts` owns *surface* response (normal/roughness/AO derived from albedo, cached by texture
identity), `world/PostFX.ts` owns *all* tone mapping and grading, `core/Game.ts` owns which of those values
apply for the current quality preset, time of day and wetness. Nothing else writes `toneMappingExposure`.

The aggregate pile carries **arc-length UVs** (accumulated 3D distance per row/column) rather than the
planar UVs of its source plane: on a 12 m cone, planar UVs smear one texture row into a metre-long ribbon on
the steep flanks. See TEST_REPORT.md §5.22.

## Performance
GPU instancing, chunked LOD (aggregate → instanced → detailed near pool), fixed-step gameplay timers, adaptive pixel ratio/shadows, pooled particles, no per-can JS objects, cached texture bakes so derived maps cost load time only. Quality presets: Low/Medium/High/Ultra/Cinematic — presets scale render resolution, shadow span, bloom strength and particle counts together.

## Save format
`{ version, playthroughId, seed, crushedBits, bag[], vacuumStorage[], hopper[], conveyor[], crusherQueue[], economy, player, inGameTime, weather, settings, completed, completionDate, previousCompletions, checksum }`. Latest + backup keys; corrupted latest falls back to backup.
