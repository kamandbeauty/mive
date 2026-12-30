export type Lang = 'en' | 'fa';
const STR: Record<string, { en: string; fa: string }> = {
  remaining: { en: 'CANS REMAINING', fa: 'قوطی‌های باقی‌مانده' },
  complete: { en: 'COMPLETE', fa: 'تکمیل شده' },
  coins: { en: 'Coins', fa: 'سکه‌ها' },
  continueBtn: { en: 'Continue', fa: 'ادامه' },
  statistics: { en: 'Statistics', fa: 'آمار' },
  graphics: { en: 'Graphics Settings', fa: 'تنظیمات گرافیک' },
  audio: { en: 'Audio Settings', fa: 'تنظیمات صدا' },
  controls: { en: 'Controls', fa: 'کنترل‌ها' },
  language: { en: 'Language', fa: 'زبان' },
  exit: { en: 'Exit', fa: 'خروج' },
  shop: { en: 'Equipment Shop', fa: 'فروشگاه تجهیزات' },
  cansUnit: { en: 'cans', fa: 'قوطی' },
  coinsUnit: { en: 'coins', fa: 'سکه' },
  bags: { en: 'Bags', fa: 'کیسه‌ها' },
  vacuums: { en: 'Vacuums', fa: 'جاروبرقی‌ها' },
  conveyors: { en: 'Conveyors', fa: 'نوار نقاله‌ها' },
  crushers: { en: 'Crushers', fa: 'خردکن‌ها' },
  buy: { en: 'Buy', fa: 'خرید' },
  maxed: { en: 'MAX', fa: 'حداکثر' },
  restartGame: { en: 'Restart Game', fa: 'شروع مجدد' },
  restartConfirm: { en: 'Are you sure you want to restart the game? Your current playthrough will be reset.', fa: 'مطمئنید می‌خواهید بازی را از نو شروع کنید؟ پیشرفت فعلی شما بازنشانی می‌شود.' },
  cancel: { en: 'Cancel', fa: 'لغو' },
  saving: { en: 'Saving...', fa: 'در حال ذخیره...' },
  saved: { en: 'Saved', fa: 'ذخیره شد' },
  saveFailed: { en: 'Save failed — will retry', fa: 'ذخیره ناموفق بود — دوباره تلاش می‌شود' },
  youDidIt: { en: 'YOU DID IT!', fa: 'انجامش دادی!' },
  everyCanCounts: { en: 'Every Can Counts.', fa: 'هر قوطی مهم است.' },
  oneMillionCans: { en: 'ONE MILLION CANS', fa: 'یک میلیون قوطی' },
  holdE: { en: 'Hold E to collect', fa: 'E را نگه دارید برای جمع‌آوری' },
  pressE: { en: 'Press E', fa: 'E را فشار دهید' },
  bagFull: { en: 'Bag full — return to crusher', fa: 'کیسه پر شد — به خردکن برگردید' },
  unload: { en: 'Press LMB at crusher to unload & crush', fa: 'در خردکن کلیک چپ برای تخلیه و خرد کردن' },
  vacuumOn: { en: 'Vacuum ON (V to toggle)', fa: 'جاروبرقی روشن است (V برای تغییر)' },
  holdToCrush: { en: 'Hold LMB to work the crusher lever', fa: 'LMB را نگه دارید تا اهرم خردکن کار کند' },
  dragToCrush: { en: 'Hold LMB and drag the mouse down to pull the lever', fa: 'LMB را نگه دارید و ماوس را پایین بکشید تا اهرم کشیده شود' },
  paused: { en: 'Paused', fa: 'متوقف شده' },
  resume: { en: 'Resume', fa: 'ادامه' },
  back: { en: 'Back', fa: 'بازگشت' },
  exportSave: { en: 'Export Save', fa: 'خروجی ذخیره' },
  importSave: { en: 'Import Save', fa: 'ورودی ذخیره' },
  offlineReady: { en: 'Offline ready', fa: 'آماده آفلاین' },
  hudBag: { en: 'Bag', fa: 'کیسه' },
  hudHopper: { en: 'Hopper', fa: 'قیف' },
  hudCrusherQ: { en: 'Crusher queue', fa: 'صف خردکن' },
  hudRate: { en: 'throughput', fa: 'ظرفیت' },
  hudTime: { en: 'Time', fa: 'ساعت' },
  hudCrushed: { en: 'CANS CRUSHED', fa: 'قوطی‌های خردشده' },
  hudNextGoal: { en: 'next goal', fa: 'هدف بعدی' },
  hudPerHour: { en: 'coins/hr', fa: 'سکه/ساعت' },
  hudWeather: { en: 'Weather', fa: 'آب‌وهوا' },
  loading: { en: 'Loading...', fa: 'در حال بارگذاری...' },
};
export function t(key: string, lang: Lang): string { return STR[key]?.[lang] ?? key; }
/** Format a number in the active language (Persian digits + thousands separator). */
export function num(n: number, lang: Lang, minFrac = 0, maxFrac = minFrac): string {
  const lo = Math.max(0, Math.min(minFrac, maxFrac));
  const hi = Math.max(lo, maxFrac);
  return n.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US', { minimumFractionDigits: lo, maximumFractionDigits: hi });
}
/** Two-digit localized number (Persian digits get Persian zeros, not ASCII padding). */
export function numPad(n: number, lang: Lang): string {
  return n.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US', {
    minimumIntegerDigits: 2, useGrouping: false, minimumFractionDigits: 0, maximumFractionDigits: 0,
  });
}
/** In-game clock from a 0..1 day fraction, e.g. 0.5 -> "12:00" / "۱۲:۰۰". */
export function formatClock(dayFrac: number, lang: Lang): string {
  const total = ((Math.floor(dayFrac * 1440) % 1440) + 1440) % 1440;
  return `${numPad(Math.floor(total / 60), lang)}:${numPad(total % 60, lang)}`;
}
export const STR_KEYS: string[] = Object.keys(STR);
