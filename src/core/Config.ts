// Central game configuration & economy tables (single source of truth).
export const TOTAL_CANS = 1_000_000;
export const MOUNTAIN_HEIGHT = 12; // metres, exact
export const SHED = { w: 4, d: 5, h: 3, x: 0, z: -11 } as const; // fixed: never upgraded or expanded
export const LOT_W = 20; // metres
export const LOT_D = 30; // metres
export const EYE_HEIGHT = 1.7;
export const DAY_LENGTH_SEC = 45 * 60; // 45 real minutes per in-game day

export interface BagLevel { capacity: number; cost: number; name: string; nameFa: string }
export const BAG_LEVELS: BagLevel[] = [
  { capacity: 10, cost: 0, name: 'Small Plastic Bag', nameFa: 'کیسه پلاستیکی کوچک' },
  { capacity: 25, cost: 30, name: 'Reinforced Bag', nameFa: 'کیسه تقویتی' },
  { capacity: 50, cost: 120, name: 'Heavy-Duty Bag', nameFa: 'کیسه کاری سنگین' },
  { capacity: 75, cost: 350, name: 'Large Work Bag', nameFa: 'کیسه کاری بزرگ' },
  { capacity: 100, cost: 800, name: 'Industrial Collection Bag', nameFa: 'کیسه جمع‌آوری صنعتی' },
];

export interface CrusherLevel { batch: number; cycleSec: number; cost: number; name: string; nameFa: string }
export const CRUSHER_LEVELS: CrusherLevel[] = [
  { batch: 1, cycleSec: 1.5, cost: 0, name: 'Manual Crusher', nameFa: 'خردکن دستی' },
  { batch: 3, cycleSec: 2, cost: 50, name: 'Reinforced Manual', nameFa: 'دستی تقویتی' },
  { batch: 10, cycleSec: 3, cost: 250, name: 'Multi-Can Lever', nameFa: 'اهرم چندقوطفه‌ای' },
  { batch: 25, cycleSec: 5, cost: 1000, name: 'Electric Crusher', nameFa: 'خردکن برقی' },
  { batch: 50, cycleSec: 6, cost: 3000, name: 'Pneumatic Crusher', nameFa: 'خردکن بادی' },
  { batch: 100, cycleSec: 8, cost: 8000, name: 'Hydraulic Crusher', nameFa: 'خردکن هیدرولیک' },
  { batch: 250, cycleSec: 12, cost: 20000, name: 'Automatic Crusher', nameFa: 'خردکن خودکار' },
  { batch: 500, cycleSec: 18, cost: 40000, name: 'High-Speed Automatic', nameFa: 'خودکار پرسرعت' },
  { batch: 1000, cycleSec: 25, cost: 70000, name: 'Industrial Crusher', nameFa: 'خردکن صنعتی' },
  { batch: 2500, cycleSec: 40, cost: 120000, name: 'Advanced Continuous Industrial', nameFa: 'صنعتی پیوسته پیشرفته' },
];

export interface VacuumLevel { rate: number; cost: number; radius: number; name: string; nameFa: string }
export const VACUUM_LEVELS: VacuumLevel[] = [
  { rate: 0, cost: 0, radius: 0, name: 'No Vacuum', nameFa: 'بدون جاروبرقی' },
  { rate: 5, cost: 1500, radius: 3.5, name: 'Handheld Vacuum', nameFa: 'جاروبرقی دستی' },
  { rate: 8, cost: 3000, radius: 4, name: 'Reinforced Handheld', nameFa: 'دستی تقویتی' },
  { rate: 12, cost: 6000, radius: 4.5, name: 'Backpack Vacuum', nameFa: 'جاروبرقی کوله‌ای' },
  { rate: 18, cost: 10000, radius: 5, name: 'Professional Backpack', nameFa: 'کوله‌ای حرفه‌ای' },
  { rate: 25, cost: 18000, radius: 6, name: 'Small Stationary Vacuum', nameFa: 'جاروبرقی ثابت کوچک' },
  { rate: 40, cost: 30000, radius: 7, name: 'Industrial Vacuum', nameFa: 'جاروبرقی صنعتی' },
  { rate: 60, cost: 50000, radius: 8, name: 'Dual-Motor Industrial', nameFa: 'صنعتی دوموتوره' },
  { rate: 90, cost: 80000, radius: 9, name: 'Advanced Industrial Vacuum', nameFa: 'جاروبرقی صنعتی پیشرفته' },
];

export interface ConveyorLevel { rate: number; cost: number; name: string; nameFa: string }
export const CONVEYOR_LEVELS: ConveyorLevel[] = [
  { rate: 0, cost: 0, name: 'No Conveyor', nameFa: 'بدون نوار نقاله' },
  { rate: 10, cost: 2000, name: 'Short Conveyor', nameFa: 'نوار نقاله کوتاه' },
  { rate: 20, cost: 5000, name: 'Medium Conveyor', nameFa: 'نوار نقاله متوسط' },
  { rate: 30, cost: 10000, name: 'Long Conveyor', nameFa: 'نوار نقاله بلند' },
  { rate: 45, cost: 18000, name: 'Wide Conveyor', nameFa: 'نوار نقاله پهن' },
  { rate: 65, cost: 30000, name: 'High-Speed Conveyor', nameFa: 'نوار نقاله پرسرعت' },
  { rate: 100, cost: 50000, name: 'Connected Industrial Conveyors', nameFa: 'نوارهای نقاله صنعتی متصل' },
];

/** Milestones the HUD bar counts toward, so progress reads as a goal instead of a percentage. */
export const CRUSH_GOALS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000] as const;
/** The next milestone above `crushed`, or the final goal once everything is crushed. */
export function nextGoal(crushed: number): number {
  return CRUSH_GOALS.find((g) => g > crushed) ?? CRUSH_GOALS[CRUSH_GOALS.length - 1];
}

export const HOPPER_CAPACITY = 5000; // shared receiving hopper between vacuum/conveyor/crusher
export const SAVE_INTERVAL_MS = 10_000;
export const SAVE_SCHEMA_VERSION = 3;
