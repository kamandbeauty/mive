import { describe, it, expect } from 'vitest';
import { CanInventory, CanState } from '../cans/CanInventory';
import { Economy, freshEconomy } from '../economy/Economy';
import { TOTAL_CANS, HOPPER_CAPACITY, BAG_LEVELS, CRUSHER_LEVELS } from '../core/Config';

/**
 * Full-playthrough simulation: crushes all 1,000,000 cans through the real
 * stage chain (collect -> hopper -> conveyor -> crusher queue -> crush) using
 * the real Economy rates, purchasing upgrades whenever affordable. Verifies the
 * conservation invariant every tick, that no can is ever crushed twice, and
 * that coins == crushed exactly (1 coin per crushed can, max 1,000,000).
 */
function simulate(seed = 1337) {
  const inv = new CanInventory(seed);
  const econ = new Economy(freshEconomy());
  const crushedOnce = new Uint8Array(TOTAL_CANS); // double-award detector
  const bag: number[] = [];
  const hopper: number[] = [];
  const crusherQ: number[] = [];
  let pointer = 0;
  let coinsAwarded = 0;
  let cycleLeft = 0;
  let cycleDur = 0;
  let batch: number[] = [];
  const TICK = 1;

  const takeWorld = (n: number, into: number[], target: CanState): number => {
    let got = 0;
    while (got < n && pointer < TOTAL_CANS) {
      const id = pointer++;
      if (inv.getState(id) === CanState.WORLD && inv.transition(id, target)) { into.push(id); got++; }
    }
    return got;
  };

  const buyPriority = ['crusher', 'vacuum', 'conveyor', 'bag'] as const;
  let ticks = 0;
  const milestones: Record<number, number> = {};

  while (inv.crushed() < TOTAL_CANS && ticks < 400000) {
    ticks++;
    const t = ticks * TICK;
    // player behaviour: upgrade greedily
    for (const cat of buyPriority) econ.purchase(cat);

    // 1) collect: vacuum once owned, else manual bag trips
    const collectRate = Math.max(econ.vacuumRate(), econ.bagCapacity() / 6); // bag trip ≈ 6 s
    const room = HOPPER_CAPACITY - hopper.length;
    if (room > 0) {
      const n = Math.min(Math.ceil(collectRate * TICK), room);
      takeWorld(n, hopper, CanState.HOPPER);
      // bag stage bookkeeping (10-level bag used for the early game)
      if (econ.vacuumRate() === 0 && bag.length < econ.bagCapacity()) takeWorld(econ.bagCapacity() - bag.length, bag, CanState.BAG);
    }
    // bag -> crusher queue when home
    while (bag.length && crusherQ.length < 5000) {
      const id = bag.shift()!;
      if (inv.transition(id, CanState.CRUSHER)) crusherQ.push(id);
    }
    // 2) hopper -> conveyor -> crusher queue (throughput = slowest stage)
    const move = Math.min(hopper.length, Math.ceil(econ.conveyorRate() || 60), 5000 - crusherQ.length);
    for (let i = 0; i < move; i++) {
      const id = hopper.shift()!;
      if (inv.transition(id, CanState.CRUSHER)) crusherQ.push(id);
    }
    // 3) crusher cycles
    if (batch.length === 0 && crusherQ.length) {
      batch = crusherQ.splice(0, Math.min(econ.crusherBatch(), crusherQ.length));
      cycleDur = CRUSHER_LEVELS[econ.s.equipment.crusher].cycleSec;
      cycleLeft = cycleDur;
    }
    if (batch.length) {
      cycleLeft -= TICK;
      if (cycleLeft <= 0) {
        for (const id of batch) {
          expect(crushedOnce[id]).toBe(0);      // never crush the same can twice
          expect(inv.transition(id, CanState.CRUSHED)).toBe(true);
          crushedOnce[id] = 1;
          econ.awardCrush(1);
          coinsAwarded++;
        }
        batch = [];
      }
    }
    // 4) conservation invariants
    expect(inv.validate()).toBe(true);
    expect(inv.remaining() + inv.crushed()).toBe(TOTAL_CANS);
    expect(coinsAwarded).toBe(inv.crushed());
    for (const m of [1200, 10000, 35000, 100000, 250000, 450000, 680000, 1000000]) {
      if (!milestones[m] && inv.crushed() >= m) milestones[m] = t;
    }
  }
  return { inv, econ, coinsAwarded, ticks, hours: (ticks * TICK) / 3600, milestones, crushedOnce };
}

describe('Full playthrough simulation (1,000,000 cans)', () => {
  const res = simulate(1337);

  it('crushes exactly 1,000,000 cans', () => {
    expect(res.inv.crushed()).toBe(TOTAL_CANS);
    expect(res.inv.remaining()).toBe(0);
    expect(res.inv.validate()).toBe(true);
  });

  it('pays exactly one coin per crushed can, never more', () => {
    expect(res.coinsAwarded).toBe(TOTAL_CANS);
    let ones = 0;
    for (let i = 0; i < TOTAL_CANS; i++) ones += res.crushedOnce[i];
    expect(ones).toBe(TOTAL_CANS); // 1,000,000 unique cans, no double crush / double pay
    expect(res.econ.s.lifetimeEarned).toBe(TOTAL_CANS);
    expect(res.econ.s.coins).toBeLessThanOrEqual(TOTAL_CANS);
  });

  it('leaves nothing stranded in transit', () => {
    expect(res.inv.counts[CanState.BAG]).toBe(0);
    expect(res.inv.counts[CanState.HOPPER]).toBe(0);
    expect(res.inv.counts[CanState.CONVEYOR]).toBe(0);
    expect(res.inv.counts[CanState.CRUSHER]).toBe(0);
    expect(res.inv.counts[CanState.WORLD]).toBe(0);
  });

  it('progression milestones (measured, not assumed)', () => {
    const h = (m: number) => (res.milestones[m] ? +(res.milestones[m] / 3600).toFixed(2) : null);
    const table = {
      '1,200': h(1200), '10,000': h(10000), '35,000': h(35000), '100,000': h(100000),
      '250,000': h(250000), '450,000': h(450000), '680,000': h(680000), '1,000,000': h(1000000),
    };
    console.log('SIM hours to total:', res.hours.toFixed(2), 'table:', table);
    expect(table['1,000,000']).not.toBeNull();
    expect(res.hours).toBeGreaterThan(1); // it must not be trivially fast
  });

  it('restart restores exactly 1,000,000 cans and a zeroed economy', () => {
    const inv2 = new CanInventory(2024);
    const econ2 = new Economy(freshEconomy());
    expect(inv2.remaining()).toBe(TOTAL_CANS);
    expect(inv2.crushed()).toBe(0);
    expect(inv2.validate()).toBe(true);
    expect(econ2.s.coins).toBe(0);
    expect(econ2.bagCapacity()).toBe(BAG_LEVELS[0].capacity);
    // the finished save from the simulation stays valid after archive/reset
    expect(res.inv.validate()).toBe(true);
  });
});

describe('Spatial collection against the real mountain', () => {
  it('collects 20,000 cans through nearest()/findNear() with invariants intact', () => {
    const inv = new CanInventory(1337);
    let collected = 0;
    const seen = new Set<number>();
    const rngPos = [[4, 4], [-4, 4], [4, -6], [-4, -6], [0, 6]] as const;
    while (collected < 20000) {
      const [px, pz] = rngPos[collected % rngPos.length];
      const id = inv.nearest(px, 1.7, pz, 4.5);
      if (id < 0) break;
      expect(seen.has(id)).toBe(false); // unique cans only
      seen.add(id);
      const x = inv.pos[id * 3], y = inv.pos[id * 3 + 1], z = inv.pos[id * 3 + 2];
      expect((x - px) ** 2 + (y - 1.7) ** 2 + (z - pz) ** 2).toBeLessThanOrEqual(4.5 ** 2 + 1e-3);
      expect(inv.transition(id, CanState.BAG)).toBe(true);
      collected++;
    }
    expect(collected).toBe(20000);
    expect(inv.validate()).toBe(true);
    // "remaining" = not yet crushed, so collected cans still count as remaining
    expect(inv.remaining()).toBe(TOTAL_CANS);
    expect(inv.counts[CanState.WORLD]).toBe(TOTAL_CANS - 20000);
    expect(inv.counts[CanState.BAG]).toBe(20000);
  });
});
