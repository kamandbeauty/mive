import { BAG_LEVELS, CRUSHER_LEVELS, VACUUM_LEVELS, CONVEYOR_LEVELS, TOTAL_CANS, nextGoal } from '../core/Config';
import type { Economy } from '../economy/Economy';
import type { Settings } from '../save/SaveSystem';
import { t, num, type Lang } from './Localization';

/** Everything the HUD needs for one frame; built by Game.updateHUD(). */
export interface HudState {
  crushed: number; coins: number; coinsPerHour: number;
  bag: number; bagCap: number; hopper: number; hopperCap: number; queue: number;
  throughput: number; clock: string; prompt: string; bagFull: boolean;
}

export interface UIHandlers {
  onContinue: () => void;
  onBuy: (cat: 'bag' | 'vacuum' | 'conveyor' | 'crusher') => void;
  onSettingsChange: (s: Settings) => void;
  onRestart: () => void;
  onExport: () => void;
  onImport: (json: string) => void;
  onPauseToggle: () => void;
  onStats: () => Record<string, string | number>;
}

export class UI {
  root: HTMLDivElement;
  private hudCrushed: HTMLDivElement;
  private hudPct: HTMLDivElement;
  private hudBar: HTMLDivElement;
  private hudTrail: HTMLDivElement;
  private hudCoins: HTMLDivElement;
  private hudRate: HTMLDivElement;
  private hudBag: HTMLDivElement;
  private hudPrompt: HTMLDivElement;
  private saveIndicator: HTMLDivElement;
  private menu: HTMLDivElement;
  private shopEl: HTMLDivElement;
  private settingsEl: HTMLDivElement;
  private pauseEl: HTMLDivElement;
  private statsEl: HTMLDivElement;
  private completionEl: HTMLDivElement;
  private restartBtn: HTMLButtonElement;
  private touchEl: HTMLDivElement;
  private shopTab: 'bag' | 'vacuum' | 'conveyor' | 'crusher' = 'bag';
  private econRef: Economy | null = null;
  private settingsTab: 'graphics' | 'audio' | 'controls' = 'graphics';
  lang: Lang = 'en';

  constructor(private handlers: UIHandlers, private settings: Settings) {
    this.lang = settings.language;
    this.root = document.createElement('div');
    this.root.id = 'ui-root';
    document.body.appendChild(this.root);
    this.root.innerHTML = `
    <style>
      #ui-root{position:fixed;inset:0;pointer-events:none;font-family:'Vazirmatn',system-ui,sans-serif;color:#fff;z-index:10}
      #ui-root[dir=rtl]{direction:rtl}
      /* HUD laid out the way the genre does it: purse top-left, the running count and its goal bar
         pinned top-centre, what you are carrying bottom-left, and the interaction prompt in the
         lower corner rather than floating in the middle of the screen. */
      .hud-coins{position:absolute;top:calc(12px + env(safe-area-inset-top));left:16px;background:rgba(10,18,12,.55);backdrop-filter:blur(6px);padding:9px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.12);display:flex;flex-direction:column;gap:2px}
      .hud-coins .row{display:flex;align-items:center;gap:8px;font-size:23px;font-weight:800;line-height:1}
      .hud-coins .rate{font-size:11px;opacity:.8;letter-spacing:.04em}
      .coin{display:inline-block;width:19px;height:19px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a3,#d4af37 55%,#8a6a17);box-shadow:inset 0 0 0 2px rgba(255,255,255,.25)}
      .hud-goal{position:absolute;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(420px,52vw);text-align:center}
      .hud-goal .label{font-size:11px;letter-spacing:.16em;opacity:.85;text-shadow:0 1px 3px rgba(0,0,0,.8)}
      .hud-goal .num{font-size:38px;font-weight:800;line-height:1.05;text-shadow:0 2px 0 rgba(0,0,0,.55),0 0 14px rgba(0,0,0,.5)}
      .hud-goal .pct{font-size:11px;opacity:.85;text-shadow:0 1px 3px rgba(0,0,0,.8)}
      .bar{height:7px;background:rgba(8,14,10,.6);border:1px solid rgba(255,255,255,.16);border-radius:4px;margin-top:5px;overflow:hidden}
      .bar>div{height:100%;background:linear-gradient(90deg,#e2792b,#f0b429);width:0%;transition:width .4s}
      .hud-trail{margin-top:3px;font-size:11px;opacity:.9;text-shadow:0 1px 3px rgba(0,0,0,.8)}
      .hud-bag{position:absolute;bottom:calc(14px + env(safe-area-inset-bottom));left:16px;display:flex;gap:8px;flex-wrap:wrap}
      .pill{background:rgba(10,18,12,.55);backdrop-filter:blur(6px);padding:7px 13px;border-radius:9px;border:1px solid rgba(255,255,255,.12);font-size:14px;font-weight:700;white-space:nowrap}
      .pill small{font-weight:400;opacity:.75;font-size:11px;margin-inline-end:5px}
      .pill.warn{border-color:rgba(240,180,41,.7);background:rgba(60,38,6,.6)}
      .hud-prompt{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom));right:16px;max-width:46vw;text-align:end}
      .prompt{display:inline-block;background:rgba(10,18,12,.7);padding:8px 14px;border-radius:9px;font-size:15px;border:1px solid rgba(255,255,255,.14)}
      .hud-center{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);pointer-events:none}
      .crosshair{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.85);box-shadow:0 0 4px rgba(0,0,0,.6);margin:0 auto}
      .save-ind{position:absolute;bottom:calc(14px + env(safe-area-inset-bottom));right:16px;font-size:12px;opacity:.85;background:rgba(10,18,12,.5);padding:4px 10px;border-radius:6px}
      .panel{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(4,9,6,.5);backdrop-filter:blur(4px);pointer-events:auto}
      .card{background:linear-gradient(160deg,#1c2b1f,#121c14);border:1px solid rgba(212,175,55,.35);border-radius:16px;padding:28px;max-width:560px;width:92%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.6)}
      .card h1{margin:0 0 4px;font-size:30px;letter-spacing:.02em}
      .card h2{margin:0 0 12px;font-size:20px}
      .card .sub{opacity:.75;font-size:14px;margin-bottom:18px}
      .btn{display:block;width:100%;margin:8px 0;padding:13px;border-radius:10px;border:1px solid rgba(212,175,55,.4);background:rgba(212,175,55,.12);color:#fff;font-size:16px;cursor:pointer;font-family:inherit}
      .btn:hover{background:rgba(212,175,55,.28)}
      .btn:disabled{opacity:.4;cursor:not-allowed}
      .btn.primary{background:linear-gradient(90deg,#7ac74f,#4a7c3a);border-color:transparent;font-weight:700}
      .tabs{display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap}
      .tab{padding:8px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#fff;cursor:pointer;font-family:inherit}
      .tab.active{background:rgba(212,175,55,.3);border-color:#d4af37}
      .shop-row{display:flex;justify-content:space-between;align-items:center;padding:10px;border:1px solid rgba(255,255,255,.12);border-radius:10px;margin:8px 0}
      .shop-row .info{font-size:13px;opacity:.9}
      .shop-row .buy{padding:8px 16px;border-radius:8px;border:none;background:linear-gradient(90deg,#d4af37,#b8962e);font-weight:700;cursor:pointer;font-family:inherit}
      .shop-row .buy:disabled{opacity:.4;cursor:not-allowed}
      .setting-row{display:flex;justify-content:space-between;align-items:center;margin:10px 0;font-size:14px;gap:10px}
      .setting-row input[type=range]{flex:1}
      .setting-row select{background:#223;border:1px solid #555;color:#fff;padding:6px;border-radius:6px;font-family:inherit}
      .restart-btn{position:absolute;top:50%;right:8px;transform:translateY(-50%);writing-mode:vertical-rl;padding:14px 8px;border-radius:8px;border:1px solid rgba(212,175,55,.5);background:rgba(10,18,12,.6);color:#fff;cursor:pointer;pointer-events:auto;font-family:inherit;font-size:13px}
      .touch-ui{position:absolute;inset:0;pointer-events:none}
      .joy{position:absolute;bottom:70px;left:24px;width:110px;height:110px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(255,255,255,.08);pointer-events:auto}
      .joy-knob{position:absolute;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.35);left:31px;top:31px}
      .tbtn{position:absolute;width:58px;height:58px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(10,18,12,.5);color:#fff;font-size:12px;pointer-events:auto;font-family:inherit}
      .stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:14px}
      .stat-grid div{background:rgba(255,255,255,.06);padding:8px 10px;border-radius:8px}
      .hidden{display:none!important}
      @media (max-width:700px){ .hud-goal{width:70vw} .hud-goal .num{font-size:26px} .hud-coins .row{font-size:18px} .card{padding:18px} }
    </style>
    <div class="hud-coins"><div class="row"><i class="coin"></i><span></span></div><div class="rate"></div></div>
    <div class="hud-goal"><div class="label" data-i18n="hudCrushed"></div><div class="num"></div><div class="bar"><div></div></div><div class="hud-trail"><span class="pct"></span> · <span class="goal"></span></div></div>
    <div class="hud-center"><div class="crosshair"></div></div>
    <div class="hud-prompt"><div class="prompt hidden"></div></div>
    <div class="hud-bag"></div>
    <div class="save-ind hidden"></div>
    <button class="restart-btn hidden"></button>
    <div class="touch-ui hidden"></div>
    <div class="panel" id="menu-panel"></div>
    <div class="panel hidden" id="shop-panel"></div>
    <div class="panel hidden" id="settings-panel"></div>
    <div class="panel hidden" id="pause-panel"></div>
    <div class="panel hidden" id="stats-panel"></div>
    <div class="panel hidden" id="completion-panel"></div>
    `;
    this.hudCrushed = this.root.querySelector('.hud-goal .num')!;
    this.hudPct = this.root.querySelector('.hud-goal .pct')!;
    this.hudBar = this.root.querySelector('.bar>div')!;
    this.hudTrail = this.root.querySelector('.hud-goal .goal')!;
    this.hudCoins = this.root.querySelector('.hud-coins .row span')!;
    this.hudRate = this.root.querySelector('.hud-coins .rate')!;
    this.hudBag = this.root.querySelector('.hud-bag')!;
    this.hudPrompt = this.root.querySelector('.prompt')!;
    this.saveIndicator = this.root.querySelector('.save-ind')!;
    this.menu = this.root.querySelector('#menu-panel')!;
    this.shopEl = this.root.querySelector('#shop-panel')!;
    this.settingsEl = this.root.querySelector('#settings-panel')!;
    this.pauseEl = this.root.querySelector('#pause-panel')!;
    this.statsEl = this.root.querySelector('#stats-panel')!;
    this.completionEl = this.root.querySelector('#completion-panel')!;
    this.restartBtn = this.root.querySelector('.restart-btn')!;
    this.touchEl = this.root.querySelector('.touch-ui')!;
    this.restartBtn.addEventListener('click', () => this.confirmRestart());
    this.applyLang();
  }

  applyLang(): void {
    this.root.dir = this.lang === 'fa' ? 'rtl' : 'ltr';
    this.root.querySelector('[data-i18n="hudCrushed"]')!.textContent = t('hudCrushed', this.lang);
    this.restartBtn.textContent = t('restartGame', this.lang);
  }
  /** Re-localise the currently visible panel only (never force the menu open). */
  setLang(l: Lang): void {
    this.lang = l;
    this.applyLang();
    if (!this.menu.classList.contains('hidden')) this.showMenu();
    else if (!this.settingsEl.classList.contains('hidden')) this.showSettings();
    else if (!this.shopEl.classList.contains('hidden') && this.econRef) this.showShop(this.econRef);
    else this.updateHUD(this.lastHud);
  }

  private lastHud: HudState = { crushed: 0, coins: 0, coinsPerHour: 0, bag: 0, bagCap: 10, hopper: 0, hopperCap: 5000, queue: 0, throughput: 0, clock: '', prompt: '', bagFull: false };
  updateHUD(h: HudState): void {
    this.lastHud = h;
    const L = this.lang;
    const pct = (h.crushed / TOTAL_CANS) * 100;
    const goal = nextGoal(h.crushed);
    this.hudCrushed.textContent = num(h.crushed, L);
    const pctSign = L === 'fa' ? '٪' : '%';
    this.hudPct.textContent = `${num(pct, L, 2, 2)}${pctSign} ${t('complete', L)}`;
    this.hudBar.style.width = `${Math.min(100, (h.crushed / goal) * 100)}%`;
    this.hudTrail.textContent = `${t('hudNextGoal', L)} ${num(goal, L)} · ${num(TOTAL_CANS, L)}`;
    this.hudCoins.textContent = num(h.coins, L);
    this.hudRate.textContent = `${num(h.coinsPerHour, L, 1, 1)} ${t('hudPerHour', L)}`;
    // what you are carrying, bottom-left; the bag pill turns amber when it is full
    const pills: [string, string, boolean][] = [
      [t('hudBag', L), `${num(h.bag, L)}/${num(h.bagCap, L)}`, h.bagFull],
      [t('hudHopper', L), `${num(h.hopper, L)}/${num(h.hopperCap, L)}`, h.hopper >= h.hopperCap],
      [t('hudCrusherQ', L), num(h.queue, L), false],
      [t('hudRate', L), `${num(h.throughput, L, 1, 1)}/s`, false],
      [t('hudTime', L), h.clock, false],
    ];
    this.hudBag.innerHTML = pills.map(([k, v, warn]) =>
      `<div class="pill${warn ? ' warn' : ''}"><small>${k}</small>${v}</div>`).join('');
    if (h.prompt) { this.hudPrompt.textContent = h.prompt; this.hudPrompt.classList.remove('hidden'); }
    else this.hudPrompt.classList.add('hidden');
  }
  showSave(state: 'saving' | 'saved' | 'failed' | null): void {
    if (!state) { this.saveIndicator.classList.add('hidden'); return; }
    this.saveIndicator.classList.remove('hidden');
    this.saveIndicator.textContent = state === 'saving' ? t('saving', this.lang) : state === 'saved' ? t('saved', this.lang) : t('saveFailed', this.lang);
  }
  showRestart(v: boolean): void { this.restartBtn.classList.toggle('hidden', !v); }

  showMenu(): void {
    this.menu.classList.remove('hidden');
    this.menu.innerHTML = `<div class="card">
      <h1>${t('oneMillionCans', this.lang)}</h1>
      <div class="sub">${t('everyCanCounts', this.lang)} · Studio Javid · javiiid.ir</div>
      <button class="btn primary" id="m-continue">${t('continueBtn', this.lang)}</button>
      <button class="btn" id="m-stats">${t('statistics', this.lang)}</button>
      <button class="btn" id="m-graphics">${t('graphics', this.lang)}</button>
      <button class="btn" id="m-audio">${t('audio', this.lang)}</button>
      <button class="btn" id="m-controls">${t('controls', this.lang)}</button>
      <button class="btn" id="m-lang">${t('language', this.lang)}: ${this.lang === 'en' ? 'English' : 'فارسی'}</button>
      <button class="btn" id="m-export">${t('exportSave', this.lang)}</button>
      <button class="btn" id="m-import">${t('importSave', this.lang)}</button>
      <button class="btn" id="m-exit">${t('exit', this.lang)}</button>
      <div class="sub" style="margin-top:10px">${t('offlineReady', this.lang)} · WASD + Mouse · E collect · LMB operate · Esc pause</div>
    </div>`;
    this.menu.querySelector('#m-continue')!.addEventListener('click', () => { this.menu.classList.add('hidden'); this.handlers.onContinue(); });
    this.menu.querySelector('#m-stats')!.addEventListener('click', () => this.showStatsFromGame());
    this.menu.querySelector('#m-graphics')!.addEventListener('click', () => { this.settingsTab = 'graphics'; this.showSettings(); });
    this.menu.querySelector('#m-audio')!.addEventListener('click', () => { this.settingsTab = 'audio'; this.showSettings(); });
    this.menu.querySelector('#m-controls')!.addEventListener('click', () => { this.settingsTab = 'controls'; this.showSettings(); });
    this.menu.querySelector('#m-lang')!.addEventListener('click', () => { this.settings.language = this.lang === 'en' ? 'fa' : 'en'; this.handlers.onSettingsChange(this.settings); this.setLang(this.settings.language); });
    this.menu.querySelector('#m-export')!.addEventListener('click', () => this.handlers.onExport());
    this.menu.querySelector('#m-import')!.addEventListener('click', () => {
      const ta = document.createElement('textarea'); ta.placeholder = 'Paste save JSON';
      ta.style.cssText = 'width:100%;height:80px;margin:8px 0';
      this.menu.querySelector('.card')!.appendChild(ta);
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = t('importSave', this.lang);
      b.addEventListener('click', () => { if (ta.value.trim()) this.handlers.onImport(ta.value.trim()); });
      this.menu.querySelector('.card')!.appendChild(b);
    });
    this.menu.querySelector('#m-exit')!.addEventListener('click', () => { this.menu.classList.add('hidden'); this.handlers.onPauseToggle(); });
  }
  private showStatsFromGame(): void { this.showStats(this.handlers.onStats()); }

  showShop(econ: Economy): void {
    this.econRef = econ;
    this.shopEl.classList.remove('hidden');
    const tabs: [string, 'bag' | 'vacuum' | 'conveyor' | 'crusher'][] = [[t('bags', this.lang), 'bag'], [t('vacuums', this.lang), 'vacuum'], [t('conveyors', this.lang), 'conveyor'], [t('crushers', this.lang), 'crusher']];
    const tables = { bag: BAG_LEVELS, vacuum: VACUUM_LEVELS, conveyor: CONVEYOR_LEVELS, crusher: CRUSHER_LEVELS } as const;
    const lvl = econ.s.equipment[this.shopTab];
    const table = tables[this.shopTab];
    const cur = table[lvl];
    const next = lvl + 1 < table.length ? table[lvl + 1] : null;
    /** Equipment rows are labelled from Config, which carries both languages. */
    const nm = (e: { name: string; nameFa?: string }) => (this.lang === 'fa' && e.nameFa ? e.nameFa : e.name);
    const fmt = (e: object) => {
      if (this.shopTab === 'bag') { const b = e as { capacity: number }; return `${num(b.capacity, this.lang)} ${t('cansUnit', this.lang)}`; }
      if (this.shopTab === 'crusher') { const c = e as { batch: number; cycleSec: number }; return `${num(c.batch, this.lang)} / ${num(c.cycleSec, this.lang, 1)}s (${num(c.batch / c.cycleSec, this.lang, 1)}/s)`; }
      const v = e as { rate: number }; return `${num(v.rate, this.lang)}/s`;
    };
    this.shopEl.innerHTML = `<div class="card">
      <h2>${t('shop', this.lang)} — <i class="coin" style="width:15px;height:15px;vertical-align:-2px"></i> ${num(econ.s.coins, this.lang)}</h2>
      <div class="tabs">${tabs.map(([label, key]) => `<button class="tab ${key === this.shopTab ? 'active' : ''}" data-tab="${key}">${label}</button>`).join('')}</div>
      <div class="shop-row"><div><b>${nm(cur)}</b> (Lv ${lvl + 1})<div class="info">${fmt(cur)}</div></div></div>
      ${next ? `<div class="shop-row"><div><b>${nm(next)}</b> (Lv ${lvl + 2})<div class="info">${fmt(next)}</div></div><button class="buy" id="buy-btn" ${econ.s.coins < next.cost ? 'disabled' : ''}>${t('buy', this.lang)} · ${num(next.cost, this.lang)} ${t('coinsUnit', this.lang)}</button></div>`
        : `<div class="shop-row"><div><b>${t('maxed', this.lang)}</b></div></div>`}
      <button class="btn" id="shop-close">${t('back', this.lang)}</button>
    </div>`;
    this.shopEl.querySelectorAll('.tab').forEach((el) => el.addEventListener('click', () => { this.shopTab = (el as HTMLElement).dataset.tab as typeof this.shopTab; this.showShop(econ); }));
    this.shopEl.querySelector('#shop-close')!.addEventListener('click', () => this.shopEl.classList.add('hidden'));
    const buy = this.shopEl.querySelector('#buy-btn');
    if (buy) buy.addEventListener('click', () => { this.handlers.onBuy(this.shopTab); this.showShop(econ); });
  }
  hideShop(): void { this.shopEl.classList.add('hidden'); }

  showSettings(): void {
    this.settingsEl.classList.remove('hidden');
    const s = this.settings;
    const row = (label: string, input: string) => `<div class="setting-row"><span>${label}</span>${input}</div>`;
    let body = '';
    if (this.settingsTab === 'graphics') {
      body = row('Quality', `<select id="s-quality">${['low', 'medium', 'high', 'ultra', 'cinematic'].map((q) => `<option ${s.quality === q ? 'selected' : ''}>${q}</option>`).join('')}</select>`)
        + row('Render scale', `<input type="range" id="s-renderScale" min="0.5" max="1.5" step="0.1" value="${s.renderScale}">`)
        + row('Shadow quality', `<input type="range" id="s-shadowQuality" min="0" max="3" step="1" value="${s.shadowQuality}">`)
        + row('Shadow distance', `<input type="range" id="s-shadowDistance" min="30" max="200" step="10" value="${s.shadowDistance}">`)
        + row('FOV', `<input type="range" id="s-fov" min="60" max="100" step="1" value="${s.fov}">`)
        + row('Camera shake', `<input type="range" id="s-cameraShake" min="0" max="1" step="0.1" value="${s.cameraShake}">`)
        + row('Head bob', `<input type="range" id="s-headBob" min="0" max="1" step="0.1" value="${s.headBob}">`)
        + row('Particle density', `<input type="range" id="s-particleDensity" min="0" max="2" step="0.25" value="${s.particleDensity}">`)
        + row('Vegetation density', `<input type="range" id="s-vegetationDensity" min="0.25" max="2" step="0.25" value="${s.vegetationDensity}">`);
    } else if (this.settingsTab === 'audio') {
      body = row('Master volume', `<input type="range" id="s-masterVol" min="0" max="1" step="0.05" value="${s.masterVol}">`)
        + row('Music volume', `<input type="range" id="s-musicVol" min="0" max="1" step="0.05" value="${s.musicVol}">`)
        + row('Environment volume', `<input type="range" id="s-envVol" min="0" max="1" step="0.05" value="${s.envVol}">`)
        + row('Equipment volume', `<input type="range" id="s-equipVol" min="0" max="1" step="0.05" value="${s.equipVol}">`);
    } else {
      body = row('Sensitivity', `<input type="range" id="s-sensitivity" min="0.3" max="2.5" step="0.1" value="${s.sensitivity}">`)
        + row('Touch size', `<input type="range" id="s-touchSize" min="0.6" max="1.6" step="0.1" value="${s.touchSize}">`)
        + row('Touch opacity', `<input type="range" id="s-touchOpacity" min="0.3" max="1" step="0.05" value="${s.touchOpacity}">`)
        + row('Touch sensitivity', `<input type="range" id="s-touchSensitivity" min="0.3" max="2.5" step="0.1" value="${s.touchSensitivity}">`);
    }
    this.settingsEl.innerHTML = `<div class="card"><h2>${this.settingsTab === 'graphics' ? t('graphics', this.lang) : this.settingsTab === 'audio' ? t('audio', this.lang) : t('controls', this.lang)}</h2>
      <div class="tabs">${(['graphics', 'audio', 'controls'] as const).map((k) => `<button class="tab ${k === this.settingsTab ? 'active' : ''}" data-st="${k}">${k}</button>`).join('')}</div>
      ${body}<button class="btn" id="settings-close">${t('back', this.lang)}</button></div>`;
    this.settingsEl.querySelectorAll('.tab').forEach((el) => el.addEventListener('click', () => { this.settingsTab = (el as HTMLElement).dataset.st as typeof this.settingsTab; this.showSettings(); }));
    this.settingsEl.querySelector('#settings-close')!.addEventListener('click', () => { this.settingsEl.classList.add('hidden'); this.showMenu(); });
    const bind = (id: string, key: keyof Settings, parse: (v: string) => number | string) => {
      const el = this.settingsEl.querySelector(`#${id}`) as HTMLInputElement | HTMLSelectElement | null;
      if (el) el.addEventListener('input', () => { (this.settings as unknown as Record<string, unknown>)[key] = parse(el.value); this.handlers.onSettingsChange(this.settings); });
    };
    bind('s-quality', 'quality', (v) => v); bind('s-renderScale', 'renderScale', Number);
    bind('s-shadowQuality', 'shadowQuality', Number); bind('s-shadowDistance', 'shadowDistance', Number);
    bind('s-fov', 'fov', Number); bind('s-cameraShake', 'cameraShake', Number); bind('s-headBob', 'headBob', Number);
    bind('s-particleDensity', 'particleDensity', Number); bind('s-vegetationDensity', 'vegetationDensity', Number);
    bind('s-masterVol', 'masterVol', Number); bind('s-musicVol', 'musicVol', Number);
    bind('s-envVol', 'envVol', Number); bind('s-equipVol', 'equipVol', Number);
    bind('s-sensitivity', 'sensitivity', Number); bind('s-touchSize', 'touchSize', Number);
    bind('s-touchOpacity', 'touchOpacity', Number); bind('s-touchSensitivity', 'touchSensitivity', Number);
  }

  showPause(): void {
    this.pauseEl.classList.remove('hidden');
    this.pauseEl.innerHTML = `<div class="card"><h2>${t('paused', this.lang)}</h2>
      <button class="btn primary" id="p-resume">${t('resume', this.lang)}</button>
      <button class="btn" id="p-settings">${t('graphics', this.lang)}</button>
      <button class="btn" id="p-menu">${t('exit', this.lang)}</button></div>`;
    this.pauseEl.querySelector('#p-resume')!.addEventListener('click', () => { this.pauseEl.classList.add('hidden'); this.handlers.onPauseToggle(); });
    this.pauseEl.querySelector('#p-settings')!.addEventListener('click', () => { this.pauseEl.classList.add('hidden'); this.settingsTab = 'graphics'; this.showSettings(); });
    this.pauseEl.querySelector('#p-menu')!.addEventListener('click', () => { this.pauseEl.classList.add('hidden'); this.showMenu(); });
  }
  hidePause(): void { this.pauseEl.classList.add('hidden'); }

  showStats(stats: Record<string, string | number>): void {
    this.statsEl.classList.remove('hidden');
    const rows = Object.entries(stats).map(([k, v]) => `<div><b>${k}</b><br>${v}</div>`).join('');
    this.statsEl.innerHTML = `<div class="card"><h2>${t('statistics', this.lang)}</h2><div class="stat-grid">${rows}</div><button class="btn" id="stats-close">${t('back', this.lang)}</button></div>`;
    this.statsEl.querySelector('#stats-close')!.addEventListener('click', () => { this.statsEl.classList.add('hidden'); this.showMenu(); });
  }

  showCompletion(stats: Record<string, string | number>): void {
    this.completionEl.classList.remove('hidden');
    const rows = Object.entries(stats).map(([k, v]) => `<div><b>${k}</b><br>${v}</div>`).join('');
    this.completionEl.innerHTML = `<div class="card" style="text-align:center">
      <h1>${t('oneMillionCans', this.lang)}</h1>
      <div style="font-size:22px;margin:8px 0">1,000,000 / 1,000,000 · 100% ${t('complete', this.lang)}</div>
      <div style="font-size:28px;font-weight:800;color:#d4af37">${t('youDidIt', this.lang)}</div>
      <div class="sub">${t('everyCanCounts', this.lang)} Studio Javid · javiiid.ir</div>
      <div class="stat-grid" style="text-align:left">${rows}</div>
      <button class="btn primary" id="comp-close">${t('continueBtn', this.lang)}</button></div>`;
    this.completionEl.querySelector('#comp-close')!.addEventListener('click', () => this.completionEl.classList.add('hidden'));
  }

  private confirmRestart(): void {
    const ok = window.confirm(t('restartConfirm', this.lang));
    if (ok) this.handlers.onRestart();
  }

  /** Mobile touch controls: joystick + look drag + buttons. */
  buildTouchControls(onMove: (x: number, y: number) => void, onLook: (dx: number, dy: number) => void, onBtn: (id: string, down: boolean) => void, size: number, opacity: number): void {
    this.touchEl.classList.remove('hidden');
    this.touchEl.innerHTML = `<div class="joy" style="transform:scale(${size});opacity:${opacity}"><div class="joy-knob"></div></div>
      <button class="tbtn" data-b="collect" style="right:24px;bottom:150px;transform:scale(${size});opacity:${opacity}">COLLECT</button>
      <button class="tbtn" data-b="operate" style="right:96px;bottom:90px;transform:scale(${size});opacity:${opacity}">USE</button>
      <button class="tbtn" data-b="jump" style="right:24px;bottom:230px;transform:scale(${size});opacity:${opacity}">JUMP</button>
      <button class="tbtn" data-b="run" style="right:170px;bottom:150px;transform:scale(${size});opacity:${opacity}">RUN</button>
      <button class="tbtn" data-b="interact" style="right:96px;bottom:170px;transform:scale(${size});opacity:${opacity}">E</button>
      <button class="tbtn" data-b="vacuum" style="right:170px;bottom:230px;transform:scale(${size});opacity:${opacity}">VAC</button>
      <button class="tbtn" data-b="pause" style="right:24px;top:70px;bottom:auto;transform:scale(${size});opacity:${opacity}">II</button>`;
    const joy = this.touchEl.querySelector('.joy') as HTMLElement;
    const knob = this.touchEl.querySelector('.joy-knob') as HTMLElement;
    let joyId = -1;
    joy.addEventListener('touchstart', (e) => { joyId = e.changedTouches[0].identifier; e.preventDefault(); }, { passive: false });
    joy.addEventListener('touchmove', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier !== joyId) continue;
        const r = joy.getBoundingClientRect();
        const dx = (t.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (t.clientY - (r.top + r.height / 2)) / (r.height / 2);
        knob.style.left = `${31 + dx * 28}px`; knob.style.top = `${31 + dy * 28}px`;
        onMove(dx, dy);
      }
      e.preventDefault();
    }, { passive: false });
    const endJoy = () => { joyId = -1; knob.style.left = '31px'; knob.style.top = '31px'; onMove(0, 0); };
    joy.addEventListener('touchend', endJoy); joy.addEventListener('touchcancel', endJoy);
    // look drag on right half
    let lookId = -1, lx = 0, ly = 0;
    this.touchEl.addEventListener('touchstart', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.clientX > window.innerWidth * 0.4 && lookId === -1) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; }
      }
    }, { passive: true });
    this.touchEl.addEventListener('touchmove', (e) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier !== lookId) continue;
        onLook((t.clientX - lx) * 2.2, (t.clientY - ly) * 2.2);
        lx = t.clientX; ly = t.clientY;
      }
    }, { passive: true });
    const endLook = (e: TouchEvent) => { for (const t of Array.from(e.changedTouches)) if (t.identifier === lookId) lookId = -1; };
    this.touchEl.addEventListener('touchend', endLook); this.touchEl.addEventListener('touchcancel', endLook);
    this.touchEl.querySelectorAll('.tbtn').forEach((b) => {
      const id = (b as HTMLElement).dataset.b!;
      b.addEventListener('touchstart', (e) => { onBtn(id, true); e.preventDefault(); }, { passive: false });
      b.addEventListener('touchend', () => onBtn(id, false));
    });
  }
  hideTouch(): void { this.touchEl.classList.add('hidden'); }
}
