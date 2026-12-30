# Performance — One Million Cans

## Strategy
- **Authoritative data:** TypedArrays only (no per-can objects, no 1M meshes/bodies).
- **Rendering:** 1 aggregate mountain mesh + 24k instanced cans + 600 near-field detailed cans. Draw calls stay in the low hundreds.
- **Physics:** custom capsule/AABB player collision + pooled near-can animation; no heavyweight engine.
- **Adaptive quality:** pixel ratio + shadow map size scale with preset; particle/vegetation density adjustable.
- **Save:** 125 KB bitset + small id lists; autosave is async and never blocks the frame loop.

## Targets
Low-end mobile 30 FPS · mid mobile 30–45 · high mobile 60 · desktop 60+.

## Budgets (typical desktop, High preset)
- Triangles: ~1.5–2.5M (instanced cans dominate)
- Draw calls: < 300
- JS heap: < 250 MB (inventory ≈ 30 MB)
- Save duration: < 50 ms

## Verification
`npm test` includes a deterministic 1M-can simulation (inventory invariant + economy + completion + restart). Frame-time monitoring is available via renderer info in devtools; dynamic resolution is exposed as Render scale in Graphics settings.
