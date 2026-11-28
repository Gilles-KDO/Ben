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
    musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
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
  };

  // --- Musique : Jingle Bells (domaine public), version 8-bit ---
  const N = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A3: 220, G3: 196, F3: 175, C3: 131, E3: 165, D3: 147, B3: 247 };
  // [note, durée en croches]
  const melody = [
    ['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],['E5',1],['G5',1],['C5',1.5],['D5',0.5],['E5',4],
    ['F5',1],['F5',1],['F5',1.5],['F5',0.5],['F5',1],['E5',1],['E5',1],['E5',0.5],['E5',0.5],['E5',1],['D5',1],['D5',1],['E5',1],['D5',2],['G5',2],
    ['E5',1],['E5',1],['E5',2],['E5',1],['E5',1],['E5',2],['E5',1],['G5',1],['C5',1.5],['D5',0.5],['E5',4],
    ['F5',1],['F5',1],['F5',1.5],['F5',0.5],['F5',1],['E5',1],['E5',1],['E5',0.5],['E5',0.5],['G5',1],['G5',1],['F5',1],['D5',1],['C5',4],
  ];
  const bassLine = ['C3','G3','C3','G3','C3','G3','C3','G3','F3','C4','C3','G3','D3','A3','G3','D3','C3','G3','C3','G3','C3','G3','C3','G3','F3','C4','C3','G3','G3','D3','C3','C3'];
  const eighth = 60 / 150 / 2;
  let melTimes = [];
  (function buildTimes() { let t = 0; melTimes = melody.map(([n, d]) => { const r = [t, n, d]; t += d; return r; }); })();
  const loopLen = melody.reduce((a, [, d]) => a + d, 0); // en croches
  let melStart = 0, bassStart = 0, melIdx = 0, bassIdx = 0;

  function scheduleMusic() {
    if (!ctx) return;
    const ahead = ctx.currentTime + 0.3;
    while (melStart + melTimes[melIdx][0] * eighth < ahead) {
      const [t0, n, d] = melTimes[melIdx];
      playNote(N[n], d * eighth * 0.9, melStart + t0 * eighth, 'square', 0.22);
      if (++melIdx >= melTimes.length) { melIdx = 0; melStart += loopLen * eighth; }
    }
    while (bassStart + bassIdx * 2 * eighth < ahead) {
      const bt = bassStart + bassIdx * 2 * eighth;
      playNote(N[bassLine[bassIdx]], eighth * 1.6, bt, 'triangle', 0.5);
      playBell(bt);
      if (++bassIdx >= bassLine.length) { bassIdx = 0; bassStart += loopLen * eighth; }
    }
  }
  function playNote(f, dur, t, type, vol) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + dur + 0.02);
  }
  function playBell(t) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(f); f.connect(g); g.connect(musicGain); src.start(t, Math.random()); src.stop(t + 0.15);
  }

  function startMusic() {
    if (!ctx || musicTimer || !musicOn) return;
    melStart = bassStart = ctx.currentTime + 0.1; melIdx = 0; bassIdx = 0;
    musicGain.gain.setValueAtTime(0.16, ctx.currentTime);
    musicTimer = setInterval(scheduleMusic, 100);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (musicGain && ctx) { musicGain.gain.setValueAtTime(0, ctx.currentTime + 0.35); }
  }

  return {
    init, sfx,
    startMusic, stopMusic,
    duck(on) { if (musicGain && ctx) musicGain.gain.setTargetAtTime(on ? 0 : 0.16, ctx.currentTime, 0.1); },
    toggleMusic() { musicOn = !musicOn; if (musicOn) startMusic(); else stopMusic(); return musicOn; },
    toggleSfx() { sfxOn = !sfxOn; return sfxOn; },
    get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; },
  };
})();
