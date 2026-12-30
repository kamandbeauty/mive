import { describe, it, expect } from 'vitest';
import { CanInventory, CanState } from '../cans/CanInventory';
import { TOTAL_CANS, MOUNTAIN_HEIGHT, LOT_W, LOT_D } from '../core/Config';
import { Economy, freshEconomy } from '../economy/Economy';
import { BAG_LEVELS, CRUSHER_LEVELS } from '../core/Config';

describe('CanInventory', () => {
  it('initializes exactly 1,000,000 cans, all WORLD, unique ids', () => {
    const inv = new CanInventory(1337);
    expect(inv.total).toBe(1_000_000);
    expect(inv.counts[CanState.WORLD]).toBe(TOTAL_CANS);
    expect(inv.remaining()).toBe(TOTAL_CANS);
    expect(inv.crushed()).toBe(0);
    expect(inv.validate()).toBe(true);
  });

  it('mountain peaks at exactly 12m, surrounds the shed, keeps the shed + corridor flat', () => {
    expect(MOUNTAIN_HEIGHT).toBe(12);
    let max = 0;
    for (let x = -LOT_W / 2; x <= LOT_W / 2; x += 0.25) {
      for (let z = -LOT_D / 2; z <= LOT_D / 2; z += 0.25) max = Math.max(max, CanInventory.heightAt(x, z));
    }
    expect(max).toBeCloseTo(12, 1);      // reaches 12 m
    expect(max).toBeLessThanOrEqual(12);  // never exceeds 12 m
    expect(CanInventory.heightAt(0, -11)).toBeLessThan(0.5); // shed interior carved out
    expect(CanInventory.heightAt(0, 0)).toBeLessThan(0.5);   // street -> shed corridor
    // ring surrounds the shed on rear + both sides
    expect(CanInventory.heightAt(-5.2, -11)).toBeGreaterThan(8);
    expect(CanInventory.heightAt(5.2, -11)).toBeGreaterThan(8);
    expect(CanInventory.heightAt(0, -17)).toBeGreaterThan(6);
  });

  it('state transitions are mutually exclusive and never duplicate', () => {
    const inv = new CanInventory(42);
    expect(inv.transition(0, CanState.BAG)).toBe(true);
    expect(inv.transition(0, CanState.BAG)).toBe(false); // no double-count
    expect(inv.counts[CanState.BAG]).toBe(1);
    expect(inv.counts[CanState.WORLD]).toBe(TOTAL_CANS - 1);
    expect(inv.validate()).toBe(true);
    expect(inv.transition(0, CanState.CRUSHED)).toBe(true);
    expect(inv.crushed()).toBe(1);
    expect(inv.validate()).toBe(true);
  });

  it('crushed bitset round-trips', () => {
    const inv = new CanInventory(7);
    inv.transition(5, CanState.CRUSHED);
    inv.transition(999999, CanState.CRUSHED);
    const bits = inv.exportCrushedBitset();
    const inv2 = new CanInventory(7);
    inv2.importCrushedBitset(bits);
    expect(inv2.crushed()).toBe(2);
    expect(inv2.getState(5)).toBe(CanState.CRUSHED);
    expect(inv2.getState(999999)).toBe(CanState.CRUSHED);
    expect(inv2.validate()).toBe(true);
  });
});

describe('Economy', () => {
  it('awards exactly 1 coin per crushed can', () => {
    const e = new Economy(freshEconomy());
    e.awardCrush(1);
    expect(e.s.coins).toBe(1);
    expect(e.s.lifetimeEarned).toBe(1);
  });

  it('enforces bag capacity table and purchase funds', () => {
    expect(BAG_LEVELS[0].capacity).toBe(10);
    expect(BAG_LEVELS[4].capacity).toBe(100);
    const e = new Economy(freshEconomy());
    expect(e.purchase('bag')).toBe(false); // no funds
    e.awardCrush(30);
    expect(e.purchase('bag')).toBe(true);
    expect(e.bagCapacity()).toBe(25);
    expect(e.s.coins).toBe(0);
  });

  it('crusher throughput = batch / cycle', () => {
    expect(CRUSHER_LEVELS[0].batch).toBe(1);
    expect(CRUSHER_LEVELS[9].batch).toBe(2500);
    const e = new Economy(freshEconomy());
    expect(e.crusherRate()).toBeCloseTo(1 / 1.5, 5);
  });

  it('effective rate is limited by slowest stage', () => {
    const e = new Economy(freshEconomy());
    e.s.equipment.vacuum = 8; // 90/s vacuum
    e.s.equipment.conveyor = 6; // 100/s conveyor
    expect(e.effectiveRate()).toBeCloseTo(1 / 1.5, 5); // crusher still bottleneck
  });

  it('prevents duplicate/maxed purchases', () => {
    const e = new Economy(freshEconomy());
    e.awardCrush(10_000_000);
    for (let i = 0; i < 10; i++) e.purchase('bag');
    expect(e.s.equipment.bag).toBe(BAG_LEVELS.length - 1);
  });
});
