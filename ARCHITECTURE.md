# Architecture — One Million Cans

## Stack
TypeScript + Vite + Three.js (WebGL2), Web Audio API (procedural, no external assets), IndexedDB, PWA service worker, Vitest.

## Authoritative state vs visuals (spec §28–29)
- `CanInventory`: 1,000,000 cans in TypedArrays — `state: Uint8Array`, `design/sizeIdx: Uint8Array`, `pos: Float32Array(3M)`, `rot: Float32Array(4M)`. Counts per state always sum to 1,000,000 (`validate()`).
- States: WORLD, BAG, VACUUM_INTAKE, VACUUM_STORAGE, HOSE, HOPPER, CONVEYOR, CRUSHER, CRUSHED. Transitions are single-writer and idempotent (no double-count, no double-coin).
- Positions are deterministic from the world seed (rejection sampling inside the 12 m mountain volume), so saves store only the crushed bitset (125 KB) + transit id lists — not 1M positions.
- Visuals (`CanVisuals`): aggregate displaced mesh (silhouette shrinks with remaining fraction) + 24,000 instanced surface cans sampled from authoritative positions (each ≈ 40 cans) + 600 detailed near-field cans with simple physics. Rendering never mutates inventory.

## Modules
`core/Config` (economy tables, single source of truth) · `core/RNG` · `cans/` · `world/` (procedural neighbourhood, shed, textures) · `player/` · `input/` · `equipment/` (hands, crusher, vacuum, conveyor) · `economy/` · `save/` (IndexedDB, checksum, backup, migration v1→v3) · `audio/` · `ui/` (HUD/menu/shop/settings, EN/FA RTL) · `core/Game` (orchestration, queues, backpressure, completion cinematic).

## Performance
GPU instancing, chunked LOD (aggregate → instanced → detailed near pool), fixed-step gameplay timers, adaptive pixel ratio/shadows, pooled particles, no per-can JS objects. Quality presets: Low/Medium/High/Ultra/Cinematic.

## Save format
`{ version, playthroughId, seed, crushedBits, bag[], vacuumStorage[], hopper[], conveyor[], crusherQueue[], economy, player, inGameTime, weather, settings, completed, completionDate, previousCompletions, checksum }`. Latest + backup keys; corrupted latest falls back to backup.
