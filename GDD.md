# One Million Cans — Game Design Document

**Title:** One Million Cans · **Tagline:** Every Can Counts · **Developer:** Studio Javid · **Website:** javiiid.ir (three i's)
**Genre:** First-person simulation · **Mode:** Single-player · **Platforms:** Desktop + mobile (landscape) · **Offline:** Yes (PWA)

## Core loop
Collect cans from a 12 m mountain → carry to the shed crusher → crush → earn 1 coin/can → buy upgrades → repeat until 1,000,000 crushed.

## Systems
- **Collection:** Hold E (bag, 10→100 capacity) or vacuum (5→90 cans/s, radius 3.5→9 m).
- **Transport:** Hopper (5,000) + conveyor (10→100/s) with backpressure; no can is ever deleted by a full machine.
- **Crushing:** 10 levels, batch 1→2,500, cycle 1.5→40 s. Effective throughput = slowest stage.
- **Economy:** 1 coin per crushed can; lifetime max 1,000,000. No other income, no timers, no IAP.
- **World:** 20×30 m lot (same as neighbours), shed 4×5×3 m (never upgraded), Studio Javid sign above crusher.
- **Environment:** 45-min day cycle, 8 weather states, wet materials, dust/leaves/rain particles, procedural audio.
- **Persistence:** IndexedDB autosave every 10 s + on purchase/pause/hide; backup snapshot + checksum recovery; export/import.
- **Completion:** At exactly 1,000,000 crushed → cinematic → stats → free roam → Restart Game button (only then).

## Progression curve (measured by `src/tests/fullPlaythrough.test.ts`, not assumed)
The simulation runs the real stage rates (collect → hopper → conveyor → crusher batch/cycle) with
greedy purchasing, so it is the **theoretical floor** for an always-playing, always-optimising player:

| Cans crushed | Measured hours (sim) | Realistic estimate (×2–3: walking, bag trips, idle, exploring) |
|---|---|---|
| 1,200 | 0.18 h | ~0.5 h |
| 10,000 | 0.68 h | ~1.5–2 h |
| 35,000 | 1.47 h | ~3–4 h |
| 100,000 | 2.92 h | ~6–8 h |
| 250,000 | 4.84 h | ~10–14 h |
| 450,000 | 6.62 h | ~14–18 h |
| 680,000 | 7.96 h | ~16–22 h |
| **1,000,000** | **9.39 h** | **~20–28 h** |

Design intent: a long, deliberately grindy, meditative completion — 1,000,000 is never reachable in one
sitting, and every hour of it is spent doing the core loop with real feedback (no timers, no waits, no pay).

## Controls
Desktop: WASD move, mouse look, Shift run, Space jump, Ctrl/C crouch, hold E collect, LMB operate, E interact, V vacuum, Esc pause.
Mobile: joystick, drag-look, COLLECT/USE/JUMP/RUN/E/pause buttons (size/opacity/sensitivity adjustable).

## Languages
English + Persian (full RTL, Vazirmatn).
