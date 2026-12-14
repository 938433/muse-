"use strict";
/* Reel Legends — every sound is synthesized with WebAudio; no audio files. */
const SoundEngine = {
  enabled: true,
  ctx: null,
  ensure(){
    if (!this.ctx){ try{ this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){} }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur, type, vol, slideTo, delay){
    if (!this.enabled) return;
    const ac = this.ensure(); if (!ac) return;
    const t = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol || 0.15, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  },
  noiseBurst(dur, vol, cutoff){
    if (!this.enabled) return;
    const ac = this.ensure(); if (!ac) return;
    const n = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i=0;i<n;i++) d[i] = (Math.random()*2 - 1) * (1 - i/n);
    const src = ac.createBufferSource(); src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = cutoff || 900;
    const gain = ac.createGain(); gain.gain.value = vol || 0.2;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  },
};

const sfx = {
  cast(){ SoundEngine.noiseBurst(0.35, 0.10, 1400); SoundEngine.tone(600, 0.3, "sine", 0.05, 1400); },
  splash(big){ SoundEngine.noiseBurst(big ? 0.5 : 0.3, big ? 0.3 : 0.16, big ? 700 : 1000); },
  plip(){ SoundEngine.tone(880, 0.12, "sine", 0.08, 520); },
  bite(){ SoundEngine.tone(1320, 0.1, "square", 0.07); SoundEngine.tone(1760, 0.14, "square", 0.07, null, 0.09); },
  hook(){ SoundEngine.tone(300, 0.15, "triangle", 0.16, 720); SoundEngine.noiseBurst(0.2, 0.18, 800); },
  snap(){ SoundEngine.tone(1400, 0.08, "sawtooth", 0.12, 200); SoundEngine.noiseBurst(0.15, 0.2, 2000); },
  buy(){ SoundEngine.tone(988, 0.12, "triangle", 0.12); SoundEngine.tone(1319, 0.2, "triangle", 0.12, null, 0.09); },
  denied(){ SoundEngine.tone(220, 0.16, "square", 0.06, 180); },
  tick(){ SoundEngine.tone(1100, 0.06, "square", 0.05); },
  catchJingle(rarity){
    const notes = rarity === "Legendary" ? [523,659,784,1047,1319,1568]
                : rarity === "Epic"      ? [523,659,784,1047]
                : rarity === "Rare"      ? [523,659,784]
                : [523,659];
    notes.forEach((f,i) => SoundEngine.tone(f, 0.32, "triangle", 0.14, null, i * 0.11));
  },
};
