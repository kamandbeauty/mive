/** Procedural Zayanderud: a low rush plus a brighter ripple band. No external files. */
export function createRiverAudio() {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  let target = 0.22;

  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const rate = ctx.sampleRate;
    const len = rate * 4;
    const brown = ctx.createBuffer(1, len, rate);
    const bd = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      bd[i] = last * 3.2;
    }
    const rush = ctx.createBufferSource();
    rush.buffer = brown; rush.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass'; low.frequency.value = 380; low.Q.value = 0.4;
    const g1 = ctx.createGain(); g1.gain.value = 0;
    rush.connect(low); low.connect(g1); g1.connect(master); rush.start();

    const white = ctx.createBuffer(1, len, rate);
    const wd = white.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    const splash = ctx.createBufferSource();
    splash.buffer = white; splash.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 1600; band.Q.value = 0.55;
    const g2 = ctx.createGain(); g2.gain.value = 0.16;
    splash.connect(band); band.connect(g2); g2.connect(master); splash.start();

    // Slow swell so the river never sounds like flat static
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.18;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.08;
    const base = ctx.createConstantSource(); base.offset.value = 0.62;
    lfo.connect(lfoGain); lfoGain.connect(g1.gain); base.connect(g1.gain);
    lfo.start(); base.start();
  }

  return {
    resume() {
      ensure();
      ctx?.resume();
    },
    setLevel(v: number) {
      target = v;
      if (!ctx || !master || muted) return;
      master.gain.setTargetAtTime(Math.max(0, v), ctx.currentTime, 0.25);
    },
    toggleMute() {
      const fresh = !ctx;
      this.resume();
      if (fresh) return false;
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : target, ctx!.currentTime, 0.12);
      return muted;
    },
    get muted() { return muted; },
    dispose() {
      master?.disconnect();
      if (ctx && ctx.state !== 'closed') void ctx.close();
      ctx = null;
      master = null;
    },
  };
}
