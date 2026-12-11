// Bruitages synthétisés (Web Audio) + petite musique de Noël chiptune.
const Sound = (() => {
  let ctx = null, master = null, sfxGain = null, musicGain = null;
  let sfxOn = true, musicOn = true;
  let noiseBuf = null;
  let musicTimer = null, musicStep = 0, nextNoteTime = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.42; musicGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function noise(dur, { type = 'lowpass', f0 = 1000, f1 = f0, q = 1, vol = 0.5, attack = 0.005, delay = 0 } = {}) {
    if (!ctx || !sfxOn) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const filt = ctx.createBiquadFilter(); filt.type = type; filt.Q.value = q;
    filt.frequency.setValueAtTime(f0, t); filt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt); filt.connect(g); g.connect(sfxGain);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }

  function tone(freq, dur, { type = 'sine', vol = 0.3, delay = 0, f1 = null, out = null } = {}) {
    if (!ctx) return;
    if (!out && !sfxOn) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out || sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  const sfx = {
    whoosh() { noise(0.35, { type: 'bandpass', f0: 400, f1: 2500, q: 2, vol: 0.35, attack: 0.15 }); },
    hit(p = 1) {
      tone(1800, 0.06, { type: 'triangle', vol: 0.5 * p });
      tone(180, 0.12, { type: 'sine', vol: 0.6 * p, f1: 70 });
      noise(0.05, { type: 'highpass', f0: 3000, vol: 0.4 * p });
    },
    putt() { tone(900, 0.05, { type: 'triangle', vol: 0.35 }); tone(300, 0.08, { vol: 0.3, f1: 150 }); },
    bounce(v = 1) { tone(140, 0.1, { vol: Math.min(0.5, 0.15 * v), f1: 60 }); },
    sand() { noise(0.35, { type: 'lowpass', f0: 1500, f1: 300, vol: 0.4 }); },
    leaves() { noise(0.4, { type: 'highpass', f0: 2500, f1: 4000, vol: 0.3, attack: 0.02 }); tone(220, 0.08, { vol: 0.2, f1: 120, delay: 0.02 }); },
    splash() {
      noise(0.9, { type: 'lowpass', f0: 3000, f1: 200, vol: 0.6, attack: 0.01 });
      for (let i = 0; i < 6; i++) tone(500 + Math.random() * 900, 0.08, { vol: 0.12, f1: 1500, delay: 0.1 + i * 0.07 });
    },
    wall() { tone(220, 0.08, { type: 'square', vol: 0.12, f1: 110 }); noise(0.05, { f0: 1200, vol: 0.2 }); },
    cup() {
      tone(1400, 0.08, { type: 'triangle', vol: 0.3 });
      tone(1100, 0.08, { type: 'triangle', vol: 0.3, delay: 0.09 });
      tone(900, 0.1, { type: 'triangle', vol: 0.3, delay: 0.17 });
      tone(160, 0.2, { vol: 0.5, f1: 60, delay: 0.25 });
    },
    applause(len = 2) {
      for (let i = 0; i < 40 * len; i++) noise(0.05, { type: 'bandpass', f0: 1500 + Math.random() * 1500, q: 1.5, vol: 0.12 + Math.random() * 0.12, delay: Math.random() * len });
      tone(2600, 0.25, { vol: 0.08, f1: 3200, delay: 0.2 }); // petit sifflet
    },
    sadTrombone() {
      const n = [[311, 0.45], [294, 0.45], [277, 0.45], [262, 1.2]];
      let d = 0;
      n.forEach(([f, l], i) => { tone(f, l, { type: 'sawtooth', vol: 0.12, delay: d, f1: i === 3 ? 240 : f * 0.98 }); d += l; });
    },
    fanfare() {
      [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]].forEach(([f, d]) => tone(f, d === 0.36 ? 0.6 : 0.14, { type: 'square', vol: 0.12, delay: d }));
    },
    pop() { tone(600, 0.08, { vol: 0.25, f1: 1200 }); },
    click() { tone(1000, 0.03, { type: 'square', vol: 0.08 }); },
    quack() { [0, 0.22].forEach(d => tone(520, 0.13, { type: 'sawtooth', vol: 0.1, f1: 330, delay: d })); },
    squeak() { [0, 0.09, 0.18].forEach(d => tone(1900, 0.06, { type: 'triangle', vol: 0.12, f1: 2600, delay: d })); },
  };

  // --- Musique : petit jazz "club-house" composé et synthétisé ici (aucun droit à payer) ---
  // Trio swing : walking bass, piano électrique (accords), vibraphone (mélodie), balais.
  const MUSIC_VOL = 0.42;
  const BPM = 112, SPB = 60 / BPM;
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [
    [64, 67, 71, 74], [60, 64, 67, 71], [65, 69, 72, 76], [65, 69, 71, 76],
    [66, 67, 71, 74], [67, 71, 73, 78], [65, 69, 72, 76], [64, 65, 69, 71],
  ];
  const BASS = [
    [48, 52, 55, 46], [45, 48, 52, 49], [50, 53, 57, 44], [43, 47, 50, 51],
    [52, 55, 59, 46], [45, 49, 52, 51], [50, 53, 57, 44], [43, 47, 50, 47],
  ];
  const MEL = [
    [[0, 76, 1], [1.667, 79, 0.33], [2, 81, 1], [3, 79, 1]],
    [[0.667, 76, 0.33], [1, 72, 1.5], [3, 74, 0.66], [3.667, 76, 0.33]],
    [[0, 77, 1], [1, 81, 0.66], [1.667, 77, 0.33], [2, 74, 2]],
    [[0.667, 71, 0.33], [1, 74, 0.66], [1.667, 77, 0.33], [2, 76, 0.66], [2.667, 74, 0.33], [3, 71, 1]],
    [[0, 71, 1.5], [2, 74, 0.66], [2.667, 78, 0.33], [3, 79, 1]],
    [[0, 76, 0.66], [0.667, 73, 0.33], [1, 76, 1], [2, 79, 2]],
    [[0, 77, 0.66], [0.667, 76, 0.33], [1, 74, 0.66], [1.667, 72, 0.33], [2, 69, 1], [3, 72, 1]],
    [[0, 71, 1], [1, 74, 0.66], [1.667, 71, 0.33], [2, 67, 2]],
  ];
  // séquence de 16 mesures : thème puis "solo" de piano plus calme
  const EVENTS = [];
  for (let bar = 0; bar < 16; bar++) {
    const i = bar % 8, t0 = bar * 4;
    BASS[i].forEach((m, k) => EVENTS.push([t0 + k, 'bass', m]));
    const comp = bar % 2 ? [1, 2.667] : [0, 1.667];
    comp.forEach((c, k) => EVENTS.push([t0 + c, 'keys', CHORDS[i], k ? 0.8 : 1.3]));
    if (bar < 8) MEL[i].forEach(([b, m, d]) => EVENTS.push([t0 + b, 'vib', m, d]));
    else if (bar % 2 === 0) MEL[i].slice(0, 2).forEach(([b, m, d]) => EVENTS.push([t0 + b, 'vib', m - 12, d]));
    [0, 1, 1.667, 2, 3, 3.667].forEach(b => EVENTS.push([t0 + b, 'ride', b % 1 ? 0.6 : 1]));
    [1, 3].forEach(b => EVENTS.push([t0 + b, 'brush']));
  }
  EVENTS.sort((x, y) => x[0] - y[0]);
  const LOOP_BEATS = 64;
  let loopStart = 0, evIdx = 0;

  function env(t, peak, attack, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(musicGain); return g;
  }
  function osc(f, type, t, dur, dest, detune = 0) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  function musicNoise(t, dur, type, freq, vol, q = 1) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = env(t, vol, 0.005, dur);
    src.connect(f); f.connect(g); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  function playEvent(ev, t) {
    const [, kind, a, b] = ev;
    if (kind === 'bass') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
      const g = env(t, 0.55, 0.012, SPB * 1.1); lp.connect(g);
      osc(mf(a), 'triangle', t, SPB * 1.2, lp); osc(mf(a), 'sine', t, SPB * 1.2, lp);
    } else if (kind === 'keys') {
      const dur = SPB * b * 1.6;
      a.forEach(m => {
        const g = env(t, 0.07, 0.015, dur);
        osc(mf(m), 'sine', t, dur, g, -4); osc(mf(m), 'sine', t, dur, g, 5);
        const g2 = env(t, 0.018, 0.005, dur * 0.4); osc(mf(m) * 2, 'sine', t, dur * 0.4, g2);
      });
    } else if (kind === 'vib') {
      const dur = Math.max(0.5, SPB * b * 1.8);
      const trem = ctx.createGain(); trem.gain.value = 1;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = 0.25;
      lfo.connect(lg); lg.connect(trem.gain); lfo.start(t); lfo.stop(t + dur + 0.05);
      const g = env(t, 0.14, 0.004, dur); trem.connect(g);
      osc(mf(a), 'sine', t, dur, trem);
      const g2 = env(t, 0.03, 0.002, 0.25); osc(mf(a) * 4, 'sine', t, 0.25, g2);
    } else if (kind === 'ride') {
      musicNoise(t, 0.16, 'highpass', 7000, 0.05 * a);
      const g = env(t, 0.012 * a, 0.002, 0.5); osc(5200, 'sine', t, 0.5, g); osc(7400, 'sine', t, 0.5, g);
    } else if (kind === 'brush') {
      musicNoise(t, 0.22, 'bandpass', 3000, 0.05, 0.7);
    }
  }
  function scheduleMusic() {
    if (!ctx) return;
    const ahead = ctx.currentTime + 0.35;
    while (loopStart + EVENTS[evIdx][0] * SPB < ahead) {
      playEvent(EVENTS[evIdx], loopStart + EVENTS[evIdx][0] * SPB);
      if (++evIdx >= EVENTS.length) { evIdx = 0; loopStart += LOOP_BEATS * SPB; }
    }
  }

  function startMusic() {
    if (!ctx || musicTimer || !musicOn) return;
    loopStart = ctx.currentTime + 0.1; evIdx = 0;
    musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.setValueAtTime(MUSIC_VOL, ctx.currentTime);
    musicTimer = setInterval(scheduleMusic, 100);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (musicGain && ctx) { musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.setValueAtTime(0, ctx.currentTime); }
  }

  return {
    init, sfx,
    startMusic, stopMusic,
    duck(on) { if (musicGain && ctx && musicOn) musicGain.gain.setTargetAtTime(on ? 0 : MUSIC_VOL, ctx.currentTime, 0.1); },
    toggleMusic() { musicOn = !musicOn; if (musicOn) startMusic(); else stopMusic(); return musicOn; },
    toggleSfx() { sfxOn = !sfxOn; return sfxOn; },
    get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; },
  };
})();
