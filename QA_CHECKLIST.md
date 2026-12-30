# Manual QA Checklist — One Million Cans

Run through this in a real browser (the Arena live preview, or `npm run dev`).
Automated coverage is in `src/tests/*` — see `TEST_REPORT.md` for what is machine-verified vs. human-verified.

## Boot & persistence
- [ ] Fresh profile → menu opens over the live 3D scene, HUD reads **1,000,000 / 0.00% COMPLETE**
- [ ] Continue starts the game, pointer locks (desktop), no console errors
- [ ] Play ~15 s, refresh the page → progress (coins, crushed count, upgrades, position, time of day) is restored
- [ ] DevTools → Application → IndexedDB → `one-million-cans / saves` contains `latest`, `backup`, `settings`
- [ ] Corrupt `latest` (edit any byte, refresh) → game loads from `backup` instead of resetting
- [ ] Settings → change language/volumes → Restart Game → settings survive
- [ ] Export Save downloads a JSON file; Import Save restores it

## Core loop
- [ ] Hold E near the pile → can flies to the bag, bag grows, HUD bag counter increments
- [ ] Bag caps at the purchased level (10 at start) and shows "Bag full — return to crusher"
- [ ] At the crusher, LMB unloads and the lever/piston press deforms a visible can, then a crushed disc appears in the tray
- [ ] +1 coin per crushed can, never more; HUD + `qa.state()` agree; crushed count decreases the mountain
- [ ] Levels 1–2 only crush while you hold the operate button at the shed; level 3+ runs on its own
- [ ] Hopper fills up → vacuum stops intake (backpressure) and nothing disappears: remaining + crushed = 1,000,000

## Shop & economy
- [ ] E at the wooden board opens the shop; four tabs (Bags / Vacuums / Conveyors / Crushers)
- [ ] Buy button disabled when unaffordable; each purchase raises the level and changes the 3D model
- [ ] Crushers reach L10 (2,500 / 40 s), bags L5 (100), vacuums L8 (90/s), conveyors L6 (100/s) → all show MAX
- [ ] Coins never exceed cans crushed (lifetime max 1,000,000)

## World & systems
- [ ] Studio Javid sign above the crusher reads exactly **Studio Javid** / **javiiid.ir** (three i's) / *Every Can Counts*
- [ ] Sign is never covered or removed by any upgrade; shed stays 4×5×3 m
- [ ] Mountain surrounds the shed on rear + sides, front corridor stays walkable, peak touches ~12 m
- [ ] You can walk up onto the pile; cans do not respawn once collected
- [ ] Day/night cycle visibly changes sun/sky/streetlights; rain wets the pile, storm plays thunder
- [ ] Weather cycles on its own between clear / partly / overcast / lightrain / wind / fog / heavyrain / storm
- [ ] Conveyor, vacuum hose and crusher all animate while running; motor hum pitches with equipment level

## Interface
- [ ] Language switch to فارسی flips the whole UI to RTL with Persian digits in the HUD
- [ ] Esc pause menu → Resume / Graphics / Exit; every button does something
- [ ] Graphics/Audio/Controls sliders take effect immediately and persist
- [ ] Mobile: joystick moves, right-side drag looks, COLLECT/USE/JUMP/RUN/E/VAC/II buttons work; layout stays inside safe areas
- [ ] Statistics screen shows the real numbers of the current playthrough

## Completion (dev build: `__omc.qa.crushForQA(1000000)`)
- [ ] At exactly 1,000,000 the cinematic plays (camera pulls back over the cleared lot)
- [ ] Stats card appears with the 1,000,000 / 1,000,000 · 100% line
- [ ] After the card you keep free roam — no lock, no "the end" screen
- [ ] **Restart Game** button appears only after completion; it asks for confirmation; after restart the pile is back to 1,000,000 and coins are 0

## Offline
- [ ] `npm run build && npm run preview` → reload with DevTools "Offline" checked → the game still boots
- [ ] Installable as a PWA (manifest + icon), runs standalone in landscape
