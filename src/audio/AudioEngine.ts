// Fully procedural Web Audio engine — no external audio assets, works offline.
import type { Settings } from '../save/SaveSystem';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private envGain: GainNode | null = null;
  private equipGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private rainSrc: AudioBufferSourceNode | null = null;
  private windSrc: AudioBufferSourceNode | null = null;
  private motorOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private lastClink = 0;

  init(): void {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.envGain = this.ctx.createGain(); this.envGain.connect(this.master);
    this.equipGain = this.ctx.createGain(); this.equipGain.connect(this.master);
    this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.master);
  }
  resume(): void { if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume(); }
  applySettings(s: Settings): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master?.gain.setTargetAtTime(s.masterVol, t, 0.05);
    this.envGain?.gain.setTargetAtTime(s.envVol, t, 0.05);
    this.equipGain?.gain.setTargetAtTime(s.equipVol, t, 0.05);
    this.musicGain?.gain.setTargetAtTime(s.musicVol * 0.35, t, 0.05);
  }

  private noiseBuffer(dur: number): AudioBuffer {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  private burst(dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = 'bandpass', dest?: AudioNode): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer(dur);
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(dest ?? this.equipGain!);
    src.start(); src.stop(ctx.currentTime + dur);
  }
  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', dest?: AudioNode): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g); g.connect(dest ?? this.equipGain!);
    o.start(); o.stop(ctx.currentTime + dur);
  }

  /** Metallic can clink with variation (throttled). */
  clink(vol = 1): void {
    const now = performance.now();
    if (now - this.lastClink < 35) return;
    this.lastClink = now;
    const f = 1800 + Math.random() * 2400;
    this.burst(0.06, f, 8, 0.12 * vol);
    this.tone(f * 1.5, 0.05, 0.05 * vol, 'triangle');
  }
  bagRustle(): void { this.burst(0.18, 900, 0.7, 0.08, 'highpass'); }
  crush(): void {
    this.burst(0.35, 300, 0.6, 0.5, 'lowpass');
    this.burst(0.12, 2500, 2, 0.25);
    this.tone(90, 0.3, 0.3, 'sine');
  }
  lever(): void { this.burst(0.1, 600, 1, 0.15); this.tone(220, 0.08, 0.1, 'square'); }
  coin(): void { this.tone(1568, 0.12, 0.12, 'sine'); this.tone(2093, 0.2, 0.1, 'sine'); }
  footstep(surface: 'grass' | 'concrete' | 'asphalt' | 'cans'): void {
    if (surface === 'cans') { this.clink(0.7); this.burst(0.08, 1200, 1, 0.08); return; }
    const f = surface === 'grass' ? 400 : surface === 'concrete' ? 800 : 600;
    this.burst(0.09, f, 0.8, 0.1, 'lowpass', this.envGain ?? undefined);
  }
  thunder(): void { this.burst(2.5, 120, 0.4, 0.6, 'lowpass', this.envGain ?? undefined); }
  bird(): void { if (!this.ctx) return; const f = 2400 + Math.random() * 1200; this.tone(f, 0.08, 0.03, 'sine', this.envGain ?? undefined); }

  setRain(on: boolean, heavy: boolean): void {
    if (!this.ctx) return;
    if (on && !this.rainSrc) {
      const ctx = this.ctx;
      this.rainSrc = ctx.createBufferSource(); this.rainSrc.buffer = this.noiseBuffer(2); this.rainSrc.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = heavy ? 4000 : 2500;
      const g = ctx.createGain(); g.gain.value = heavy ? 0.22 : 0.12;
      this.rainSrc.connect(f); f.connect(g); g.connect(this.envGain!);
      this.rainSrc.start();
    } else if (!on && this.rainSrc) { try { this.rainSrc.stop(); } catch { /* noop */ } this.rainSrc = null; }
  }
  setWind(on: boolean): void {
    if (!this.ctx) return;
    if (on && !this.windSrc) {
      const ctx = this.ctx;
      this.windSrc = ctx.createBufferSource(); this.windSrc.buffer = this.noiseBuffer(3); this.windSrc.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.4;
      const g = ctx.createGain(); g.gain.value = 0.07;
      this.windSrc.connect(f); f.connect(g); g.connect(this.envGain!);
      this.windSrc.start();
    } else if (!on && this.windSrc) { try { this.windSrc.stop(); } catch { /* noop */ } this.windSrc = null; }
  }
  setMotor(on: boolean, pitch = 120): void {
    if (!this.ctx) return;
    if (on && !this.motorOsc) {
      const ctx = this.ctx;
      this.motorOsc = ctx.createOscillator(); this.motorOsc.type = 'sawtooth'; this.motorOsc.frequency.value = pitch;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
      this.motorGain = ctx.createGain(); this.motorGain.gain.value = 0.05;
      this.motorOsc.connect(f); f.connect(this.motorGain); this.motorGain.connect(this.equipGain!);
      this.motorOsc.start();
    } else if (!on && this.motorOsc) { try { this.motorOsc.stop(); } catch { /* noop */ } this.motorOsc = null; }
  }
  /** Gentle ambient pad loop (optional music). */
  startMusic(): void {
    if (!this.ctx || this.musicTimer !== null) return;
    const chords = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [208, 262, 314]];
    let idx = 0;
    const play = () => {
      if (!this.ctx) return;
      for (const f of chords[idx % chords.length]) this.tone(f, 6, 0.035, 'sine', this.musicGain ?? undefined);
      idx++;
    };
    play();
    this.musicTimer = window.setInterval(play, 6000);
  }
  stopMusic(): void { if (this.musicTimer !== null) { clearInterval(this.musicTimer); this.musicTimer = null; } }
}
