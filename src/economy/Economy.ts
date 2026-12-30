import { BAG_LEVELS, CRUSHER_LEVELS, VACUUM_LEVELS, CONVEYOR_LEVELS } from '../core/Config';

export interface EquipmentState { bag: number; crusher: number; vacuum: number; conveyor: number }
export interface EconomyState {
  coins: number; lifetimeEarned: number; coinsSpent: number;
  equipment: EquipmentState;
  stats: {
    collectedBag: number; collectedVacuum: number; transportedConveyor: number;
    manualCrushOps: number; autoCrushOps: number; upgradesPurchased: number;
    distanceM: number; playtimeSec: number;
  };
}

export function freshEconomy(): EconomyState {
  return {
    coins: 0, lifetimeEarned: 0, coinsSpent: 0,
    equipment: { bag: 0, crusher: 0, vacuum: 0, conveyor: 0 },
    stats: { collectedBag: 0, collectedVacuum: 0, transportedConveyor: 0, manualCrushOps: 0, autoCrushOps: 0, upgradesPurchased: 0, distanceM: 0, playtimeSec: 0 },
  };
}

export class Economy {
  constructor(public s: EconomyState) {}
  bagCapacity(): number { return BAG_LEVELS[this.s.equipment.bag].capacity; }
  crusherBatch(): number { return CRUSHER_LEVELS[this.s.equipment.crusher].batch; }
  crusherCycle(): number { return CRUSHER_LEVELS[this.s.equipment.crusher].cycleSec; }
  crusherRate(): number { return this.crusherBatch() / this.crusherCycle(); }
  vacuumRate(): number { return VACUUM_LEVELS[this.s.equipment.vacuum].rate; }
  vacuumRadius(): number { return VACUUM_LEVELS[this.s.equipment.vacuum].radius; }
  conveyorRate(): number { return CONVEYOR_LEVELS[this.s.equipment.conveyor].rate; }
  /** Effective end-to-end throughput = slowest stage (spec §17). */
  effectiveRate(): number {
    const stages = [this.crusherRate()];
    if (this.vacuumRate() > 0) stages.push(this.vacuumRate());
    if (this.conveyorRate() > 0) stages.push(this.conveyorRate());
    return Math.min(...stages);
  }
  /** Award exactly 1 coin per successfully crushed can. Returns new balance. */
  awardCrush(n = 1): number { this.s.coins += n; this.s.lifetimeEarned += n; return this.s.coins; }
  canAfford(cost: number): boolean { return this.s.coins >= cost; }
  /** Attempt purchase; returns true only if funds sufficient and not already maxed. */
  purchase(category: keyof EquipmentState): boolean {
    const lvl = this.s.equipment[category];
    const table = category === 'bag' ? BAG_LEVELS : category === 'crusher' ? CRUSHER_LEVELS : category === 'vacuum' ? VACUUM_LEVELS : CONVEYOR_LEVELS;
    if (lvl + 1 >= table.length) return false;
    const cost = table[lvl + 1].cost;
    if (this.s.coins < cost) return false;
    this.s.coins -= cost; this.s.coinsSpent += cost;
    this.s.equipment[category] = lvl + 1;
    this.s.stats.upgradesPurchased++;
    return true;
  }
  nextCost(category: keyof EquipmentState): number | null {
    const lvl = this.s.equipment[category];
    const table = category === 'bag' ? BAG_LEVELS : category === 'crusher' ? CRUSHER_LEVELS : category === 'vacuum' ? VACUUM_LEVELS : CONVEYOR_LEVELS;
    return lvl + 1 < table.length ? table[lvl + 1].cost : null;
  }
}
