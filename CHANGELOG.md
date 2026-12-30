# Changelog — One Million Cans

## 1.0.0 — Initial release
- Complete playable game: FPS controller, 1M-can authoritative inventory, 12 m mountain, shed + Studio Javid sign (javiiid.ir), shop board.
- Equipment: bags (5), crushers (10), vacuums (8), conveyors (6), hopper with backpressure.
- Day/night cycle (45 min), 8 weather states, procedural audio, EN/FA RTL UI, mobile touch controls.
- IndexedDB autosave (10 s) with backup/checksum/migration, export/import, PWA offline support.
- Completion cinematic, final statistics, post-completion free roam, Restart Game flow.
- Vitest suite: 36 tests across 5 files (inventory, economy, full-playthrough simulation, save integrity, scene construction, branding).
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
