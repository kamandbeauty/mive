# Asset Licenses — One Million Cans

All runtime assets are **original and procedurally generated** in code (canvas textures, lathe geometry, Web Audio synthesis). No third-party models, textures, fonts (except Vazirmatn via npm `@fontsource/vazirmatn`, SIL Open Font License), or audio files are bundled.

| Asset | Category | Source | Author | License | Commercial status |
|---|---|---|---|---|---|
| Procedural textures (wood, siding, grass, asphalt, concrete, roof, corrugated metal, can labels, mountain, Studio Javid sign, shop board) | Textures | Generated at runtime (`src/world/Textures.ts`) | Studio Javid | Original | ✅ Cleared |
| Can geometry (lathe profile) | Model | Generated at runtime (`src/cans/CanVisuals.ts`) | Studio Javid | Original | ✅ Cleared |
| Neighbourhood/shed/equipment geometry | Models | Generated at runtime (`src/world/World.ts`, `src/equipment/Equipment.ts`) | Studio Javid | Original | ✅ Cleared |
| Audio (clinks, crush, motors, rain, wind, thunder, music pad) | Audio | Synthesised with Web Audio API (`src/audio/AudioEngine.ts`) | Studio Javid | Original | ✅ Cleared |
| Vazirmatn font | Font | npm `@fontsource/vazirmatn` | Vazirmatn authors | SIL OFL 1.1 | ✅ Cleared |
| Three.js, Vite, TypeScript, Vitest | Libraries | npm | respective authors | MIT / BSD | ✅ Cleared |

## ⚠️ Brand-name notice
Can labels display **brand names as plain text** (Coca-Cola, Pepsi, etc.) for recognisability. These are **not** licensed trademarks, logos, or packaging artwork. **Do not distribute publicly with these names without verifying commercial usage rights** — replace `CAN_DESIGNS` in `src/cans/CanInventory.ts` with original fictional brands for a commercial release.
