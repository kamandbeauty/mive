# What changed in this pass

Ten graphics features were audited against the source; the ones that were missing or fake were added, the ones that were already right were left alone.

| # | Feature | Before | Now |
|---|---|---|---|
| 1 | Displacement | geometry only (`surface()`) | unchanged on purpose (see note) |
| 2 | Instancing | `InstancedMesh` for grit / clumps / flakes | unchanged |
| 3 | Normal maps | none (6 × `bumpMap` only) | tileable procedural normal map on every snow surface |
| 4 | Roughness maps | none | 0.62–1.0 snow roughness map + shader-varied road |
| 5 | Ambient occlusion | screen-space AO in the grade + contact decals | unchanged |
| 6 | Soft shadows | PCFSoft 4096 + normalBias | unchanged |
| 7 | Subsurface scattering | none | warm back-scatter on snow, live sun direction |
| 8 | Planar reflections | street mirror in the road shader | unchanged |
| 9 | Volumetric light | fog + corner haze only | sun-anchored shaft field, depth-gated |
| 10 | Emissive bloom | 48-tap glare in the grade | unchanged |

Earlier in the same session:

- **Azadi crown** — the 25 mullions and 29 upper slots were 0.15–0.22 m boxes seen from 300 m, so they aliased into a barcode. Painted into two mipmapped canvas textures instead.
- **Glass** — every pane (windscreens, shopfronts, Pride glazing) now carries a fresnel sky term, so it answers to the sunset instead of reading as grey board.
- **Ruts** — the tyre tracks were an infinite analytic function: perfectly parallel, unbroken to the horizon. They now break up under noise and hold grey-brown slush in the wheel paths.
- **Snow** — flakes have a real size spread, per-flake spin, and big near ones render as soft out-of-focus disks instead of identical dots.
- **Parked cars** — nothing sits perfectly level any more (per-car roll and sink).
- **Headlamps** — parked cars had no headlamps at all. Each now gets a recessed cluster with a chrome bezel, a reflector bowl, a bulb and a clear glass cover (the same fresnel material as the windscreens), plus an amber indicator. The hero Pride's bowl also got its missing lens.

Note on displacement: the road is a single flat quad and all of its relief comes from the normal map, roughness and the planar reflection. Subdividing it would add ~24k triangles for detail that is not resolvable at 4 m; the snow banks already carry analytic vertex displacement.

## Film

`?film=1` renders a cheaper but visually identical frame (1024 shadow map, 384x683 road reflection, 96 px radiance probe) for the 480-frame export. `film/` holds the encoded result.
