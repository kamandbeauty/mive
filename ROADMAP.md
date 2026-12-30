# Roadmap — One Million Cans

| Phase | Scope | Status |
|---|---|---|
| 1 Foundation | Vite/TS/Three, inventory, save, tests, docs | ✅ Done |
| 2 Environment | Suburban neighbourhood, 20×30 m lots, road/sidewalk, vegetation, props | ✅ Done (procedural) |
| 3 Shed & branding | 4×5×3 m open-front shed, corrugated roof, Studio Javid sign (javiiid.ir), shop board | ✅ Done |
| 4 Player | FPS controller, collision, mobile touch, hands | ✅ Done |
| 5 Cans | Lathe geometry, 128 procedural designs, 7 sizes, IDs, state machine | ✅ Done |
| 6 Mountain | 1M deterministic generation, 12 m peak, instanced LOD, aggregate shrink | ✅ Done |
| 7 Collection | Bag 10→100, fly-to-hand animation, unload | ✅ Done |
| 8 Crushing | 10 levels, deforming can, output tray fade, 1 coin/can | ✅ Done |
| 9 Shop | 4 categories, funds/prereq checks, atomic purchase + save | ✅ Done |
| 10 Vacuum | 8 levels, suction radius/rate, hose, hopper transfer | ✅ Done |
| 11 Conveyors | 6 levels, predetermined install, backpressure | ✅ Done |
| 12 Integration | Throughput = slowest stage, invariant validated in tests | ✅ Done |
| 13 Graphics | PBR, ACES, shadows, IBL-ish hemisphere, procedural textures | ✅ Done (browser-realistic) |
| 14 Dynamic env | Day/night (45 min), 8 weather states, wetness, wind sway | ✅ Done |
| 15 Audio | Procedural Web Audio: clinks, crush, motors, rain/wind/thunder, music | ✅ Done |
| 16 Interface | HUD, menu, settings, EN/FA RTL, mobile layout | ✅ Done |
| 17 Persistence | Autosave 10 s, backup, checksum, migration, export/import, offline PWA | ✅ Done |
| 18 Completion | Final-can detection, cinematic, stats, free roam | ✅ Done |
| 19 Restart | Post-completion button, confirm, atomic reset, archives | ✅ Done |
| 20 Release | Build, tests, simulation, docs | ✅ Done (see TEST_REPORT.md) |
| 21 Post-release QA | Real rendered captures (15 frames, software WebGL2), save-corruption drills, localization pass | ✅ Done |

## Known limitations (honest)
- True UE5-grade photorealism is not achievable in browser WebGL; visuals target high-quality stylised realism with PBR/ACES/shadows.
- The steep faces of the aggregate pile still show some texture streaking where the slope is near-vertical (mitigated by instanced surface cans + finer tiling, not eliminated — triplanar mapping is the known fix).
- All performance numbers in PERFORMANCE.md are design targets: this sandbox has no GPU, so FPS was never measured on hardware.
- 1M individual rigid bodies are simulated via hybrid aggregate + instanced sampling (documented in ARCHITECTURE.md); authoritative count is exact.
- Brand labels are procedural text references, not licensed artwork — see ASSET_LICENSES.md before any public distribution.
- No Rapier/WebGPU/KTX2 pipeline: custom lightweight physics + procedural canvas textures keep the build fully offline and dependency-light.
