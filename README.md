# One Million Cans — Every Can Counts

**Studio Javid · javiiid.ir** — a first-person simulation: collect and crush exactly **1,000,000** aluminum cans from a 12-metre mountain in an ordinary American suburb. One shed. One crusher. Every can counts.

## Run
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
npm run preview  # preview production build
npm test         # Vitest unit + full-playthrough simulation
```

## Controls
| Action | Desktop | Mobile |
|---|---|---|
| Move / Look | WASD / mouse | Joystick / drag |
| Run / Jump / Crouch | Shift / Space / Ctrl | RUN / JUMP buttons |
| Collect | Hold E | COLLECT (hold) |
| Operate / Unload | Left mouse | USE |
| Interact (shop board) | E | E |
| Vacuum toggle | V | — (toggle via pause menu settings flow) |
| Pause | Esc | II |

## Gameplay
Hold **E** near cans to fill your bag, return to the crusher in the shed and click to unload & crush (1 coin per can). Buy upgrades at the wooden shop board beside the shed: bags (10→100), vacuums (5→90/s), conveyors (10→100/s), crushers (batch 1→2,500). Throughput is limited by the slowest stage. Autosaves every 10 s to IndexedDB; export/import from the main menu.

## Screenshots
Real frames rendered by the game itself (software WebGL2 / ANGLE SwiftShader, captured headlessly
from the dev build — no concept art, no AI images):

| File | What it shows |
|---|---|
| `screenshots/01-menu.png` | Main menu over the live scene |
| `screenshots/02-day-mountain.png` | The 12 m can mountain from the lawn, front corridor |
| `screenshots/03-shed-crusher-sign.png` | Shed interior: crusher + **Studio Javid / javiiid.ir** sign |
| `screenshots/04-collecting-bag.png` | Holding E to collect, bag filling |
| `screenshots/05-shop.png` | Equipment shop board (4 categories, real prices) |
| `screenshots/06-maxed-workshop.png` | Fully upgraded crusher / vacuum / conveyor |
| `screenshots/07-night-storm.png` | Night + storm, streetlights, wet pile |
| `screenshots/08-golden-hour.png` | Sunset lighting pass |
| `screenshots/09-45-percent-crushed.png` | Mountain visibly depleted at 45% |
| `screenshots/10-persian-rtl-menu.png` | فارسی RTL menu |
| `screenshots/11-statistics.png` | Statistics screen (real playthrough numbers) |
| `screenshots/12-completion-cinematic.png` | Completion cinematic |
| `screenshots/13-completion-stats.png` | 1,000,000 / 1,000,000 · 100% card |
| `screenshots/14-free-roam-restart-button.png` | Post-completion free roam + Restart Game |
| `screenshots/15-persian-rtl-hud.png` | In-game HUD in Persian |

Regenerate with `npm run shots` (needs the dev server running on :5173; installs a self-contained
Chromium + SwiftShader via `@sparticuz/chromium`, no external asset downloads).

## Docs
`GDD.md` · `ARCHITECTURE.md` · `ROADMAP.md` · `ASSET_LICENSES.md` · `PERFORMANCE.md` · `TEST_REPORT.md` · `CHANGELOG.md`

## Offline
Installable PWA (`public/manifest.webmanifest` + `public/sw.js`); after first load the game runs fully offline.
