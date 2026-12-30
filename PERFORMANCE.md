# Performance — One Million Cans

## Strategy
- **Authoritative data:** TypedArrays only (no per-can objects, no 1M meshes/bodies).
- **Rendering:** 1 aggregate mountain mesh + 24k instanced cans + 600 near-field detailed cans. Draw calls stay in the low hundreds.
- **Physics:** custom capsule/AABB player collision + pooled near-can animation; no heavyweight engine.
- **Adaptive quality:** pixel ratio + shadow map size scale with preset; particle/vegetation density adjustable.
- **Rendering:** `MeshStandardMaterial` everywhere with normal/roughness maps **baked once from the albedo and
  cached by texture identity** (`src/world/Materials.ts`), so the Sobel/luminance cost is a load-time cost only.
  Ground AO is a single multiply-blended quad per object rather than a lightmap.
- **Lighting:** one shadow-casting sun whose frustum is re-fit around the player each frame (18/26/34 m span by
  preset) — a fixed frustum over the whole lot would need a map far larger than 2048 to stay crisp.
- **Post:** one hand-written HDR chain (`src/world/PostFX.ts`): full-res half-float scene target, **half-resolution**
  bright pass + two separable blur passes, one composite pass that also does ACES/grade/sRGB. The renderer's own
  tone mapping is off, so grading is single-homed and there is no extra `EffectComposer` target.
- **Environment probe:** the PMREM cubemap of the procedural sky is regenerated at most every 2.5 s and only when
  the sun elevation, cloud cover or night state actually changed; `scene.environmentIntensity` is 0.45 rather than a
  second full light rig.
- **Save:** 125 KB bitset + small id lists; autosave is async and never blocks the frame loop.

## Targets
Low-end mobile 30 FPS · mid mobile 30–45 · high mobile 60 · desktop 60+.

## Budgets (typical desktop, High preset)
- Triangles: ~1.5–2.5M (instanced cans dominate; the aggregate pile is ~68k, up from ~24k, so its arc-length UVs
  can keep texels isotropic on the steep flanks)
- Draw calls: < 300
- Render targets: 1 full-res half-float (RGBA16F ≈ 14 MB at 1920×1080) + 2 half-res bloom ping-pongs (≈ 3.5 MB each)
- Post cost: ~2.4× a full-res pixel pass at 1080p (scene + bright + 2 blur + composite on half-res)
- JS heap: < 250 MB (inventory ≈ 30 MB, derived maps ≈ 25 MB, generated once)
- Save duration: < 50 ms

## Quality presets (what actually changes)
| Preset | Render scale | Shadow map | Shadow span | Bloom | Rain |
|---|---|---|---|---|---|
| Low | 0.7 | 1024 | 18 m | 0.34 | 1,400 + 200 near |
| Medium | 1.0 | 2048 | 26 m | 0.40 | 2,600 + 500 near |
| High | 1.0+ | 2048 | 34 m | 0.45 | 2,600 + 500 near |

`Game.updatePostResolution()` multiplies device pixel ratio × the user Render-scale slider × the preset factor, so
the post chain scales with the same knob as the rest of the frame; `Low` is the recommended starting point on
integrated graphics.

## Verification
`npm test` includes a deterministic 1M-can simulation (inventory invariant + economy + completion + restart) and,
since 1.1.0, `src/tests/render.test.ts` for the pipeline above (HDR target format, derived-map caching/colour space,
PMREM null-safety, single-home tone mapping).

**None of the frame-time numbers in this file are measurements.** The only environment available here renders
through ANGLE/SwiftShader (software), where a 960×540 frame took 7–100 s to rasterise; the GPU cost of the post
chain, PMREM regeneration and shadow re-fitting is therefore **budgeted, not benchmarked**. `scripts/smoke.mjs`
proves the pipeline compiles and draws correctly (framebuffer mean 134.3, 291 distinct colours, no page errors),
which is a correctness result, not a performance one. Before shipping, profile on a real GPU with the browser's
frame-timing tools and revisit these budgets.
