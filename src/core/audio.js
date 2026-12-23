// ==========================================================================
// محرك الصوت — كل الموسيقى والمؤثرات تُولَّد برمجياً بـ WebAudio (بلا ملفات).
//   • موسيقى هادئة للاستكشاف (باد + نغمات بيانو/جرس خفيفة + صدى)
//   • موسيقى حماسية لمعركة الزعيم (3 مراحل: كيك + باص + قيثارة سريعة)
//   • مؤثرات ناعمة قصيرة
//   • تشغيل ملفات الصوت (VO) مع خفض الموسيقى أثناء الكلام
// يبدأ العمل بعد أول ضغطة من اللاعب (قيود المتصفحات).
// ==========================================================================

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------------------
// تعريف الأجواء الموسيقية
// ---------------------------------------------------------------------------
const P = (s) => s.split("").map((c) => (c === "x" || c === "X" ? 1 : 0)); // نمط 16 خطوة

const CALM_PLUCK_A = [76, 0, 0, 0, 0, 0, 72, 0, 0, 0, 69, 0, 0, 0, 0, 0];
const CALM_PLUCK_B = [0, 0, 74, 0, 0, 0, 0, 0, 79, 0, 0, 0, 0, 76, 0, 0];

const MOODS = {
  // استكشاف هادئ — لا إيقاع، باد دافئ ونغمات متفرقة
  terminal: {
    bpm: 62, chordBars: 2,
    chords: [
      { root: 33, notes: [57, 60, 64, 67] },
      { root: 29, notes: [53, 57, 60, 64] },
      { root: 36, notes: [48, 55, 60, 64] },
      { root: 31, notes: [55, 60, 62, 67] },
    ],
    pad: { gain: 0.05, wave: "sawtooth", cutoff: 760, attack: 1.4, release: 2.2 },
    drone: { gain: 0.05 },
    pluck: { gain: 0.05, wave: "triangle", patterns: [CALM_PLUCK_A, CALM_PLUCK_B] },
    sparkle: 0.05,
  },
  menu: {
    bpm: 66, chordBars: 2,
    chords: [
      { root: 33, notes: [57, 64, 67, 72] },
      { root: 31, notes: [55, 62, 67, 71] },
      { root: 29, notes: [53, 60, 64, 69] },
      { root: 31, notes: [55, 62, 65, 71] },
    ],
    pad: { gain: 0.055, wave: "sawtooth", cutoff: 900, attack: 1.6, release: 2.4 },
    drone: { gain: 0.045 },
    pluck: { gain: 0.05, wave: "triangle", patterns: [CALM_PLUCK_A, CALM_PLUCK_B] },
    sparkle: 0.07,
  },
  fields: {
    bpm: 76, chordBars: 2,
    chords: [
      { root: 38, notes: [62, 65, 69, 72] },
      { root: 43, notes: [59, 62, 67, 71] },
      { root: 36, notes: [60, 64, 67, 71] },
      { root: 31, notes: [55, 59, 62, 69] },
    ],
    pad: { gain: 0.045, wave: "triangle", cutoff: 1400, attack: 1.2, release: 2 },
    drone: { gain: 0.03 },
    arp: { gain: 0.04, wave: "sine", every: 2 },
    sparkle: 0.06,
  },
  pipes: {
    bpm: 84, chordBars: 2,
    chords: [
      { root: 33, notes: [57, 60, 64, 69] },
      { root: 36, notes: [60, 64, 67, 72] },
    ],
    pad: { gain: 0.04, wave: "triangle", cutoff: 700, attack: 1, release: 1.6 },
    tick: { gain: 0.03 },
    arp: { gain: 0.035, wave: "triangle", every: 4 },
    sparkle: 0.03,
  },
  bench: {
    bpm: 56, chordBars: 2,
    chords: [
      { root: 36, notes: [60, 64, 67, 71] },
      { root: 33, notes: [57, 60, 64, 71] },
    ],
    pad: { gain: 0.055, wave: "triangle", cutoff: 1000, attack: 1.8, release: 2.5 },
    sparkle: 0.1,
  },
  // هدوء مشدود قبل الزعيم
  tension: {
    bpm: 58, chordBars: 2,
    chords: [
      { root: 26, notes: [50, 53, 57, 61] },
      { root: 25, notes: [49, 53, 56, 60] },
    ],
    pad: { gain: 0.05, wave: "sawtooth", cutoff: 520, attack: 1.4, release: 2 },
    drone: { gain: 0.07 },
    heart: { gain: 0.1 },
    sparkle: 0.02,
  },
  victory: {
    bpm: 72, chordBars: 2,
    chords: [
      { root: 36, notes: [60, 64, 67, 72] },
      { root: 41, notes: [57, 60, 65, 69] },
      { root: 43, notes: [59, 62, 67, 71] },
      { root: 36, notes: [60, 64, 67, 76] },
    ],
    pad: { gain: 0.06, wave: "triangle", cutoff: 1500, attack: 0.8, release: 2.2 },
    arp: { gain: 0.05, wave: "triangle", every: 2 },
    sparkle: 0.12,
  },

  // ---- معركة الزعيم: حماسية — ثلاث درجات تصاعدية ----
  boss1: {
    level: 0.55,
    bpm: 146, chordBars: 1,
    chords: [
      { root: 33, notes: [57, 60, 64] },
      { root: 33, notes: [57, 60, 64] },
      { root: 29, notes: [53, 57, 60] },
      { root: 31, notes: [55, 59, 62] },
    ],
    pad: { gain: 0.05, wave: "sawtooth", cutoff: 1200, attack: 0.05, release: 0.5 },
    kick: P("x...x...x...x..."),
    snare: P("....x.......x..."),
    hat: P("..x...x...x...x."),
    bass: { gain: 0.16, wave: "sawtooth", pattern: P("x.xxx.x.x.xxx.x."), drive: 3, cutoff: 700 },
    lead: { gain: 0.045, wave: "sawtooth", cutoff: 2400 },
  },
  boss2: {
    level: 0.4,
    bpm: 158, chordBars: 1,
    chords: [
      { root: 33, notes: [57, 60, 64] },
      { root: 29, notes: [53, 57, 60] },
      { root: 31, notes: [55, 59, 62] },
      { root: 28, notes: [52, 56, 59] },
    ],
    pad: { gain: 0.055, wave: "sawtooth", cutoff: 1500, attack: 0.04, release: 0.4 },
    kick: P("x...x..xx...x..."),
    snare: P("....x.......x..x"),
    hat: P("x.x.x.x.x.x.x.x."),
    bass: { gain: 0.18, wave: "sawtooth", pattern: P("xxx.xxx.xxx.xxx."), drive: 5, cutoff: 900 },
    lead: { gain: 0.06, wave: "sawtooth", cutoff: 3000 },
  },
  boss3: {
    level: 0.28,
    bpm: 170, chordBars: 1,
    chords: [
      { root: 33, notes: [57, 60, 64] },
      { root: 33, notes: [57, 61, 64] },
      { root: 29, notes: [53, 57, 60] },
      { root: 28, notes: [52, 56, 59] },
    ],
    pad: { gain: 0.06, wave: "sawtooth", cutoff: 1800, attack: 0.03, release: 0.35 },
    kick: P("x..xx..xx..xx.x."),
    snare: P("....x...x...x.xx"),
    hat: P("xxxxxxxxxxxxxxxx"),
    bass: { gain: 0.2, wave: "sawtooth", pattern: P("xxxxxxxxxxxxxxxx"), drive: 8, cutoff: 1100 },
    lead: { gain: 0.07, wave: "square", cutoff: 3600 },
  },
};

export const MOOD_NAMES = Object.keys(MOODS);

// ---------------------------------------------------------------------------
export class AudioEngine {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.vol = { music: 0.7, sfx: 0.8, voice: 1, muted: false };
    this.mood = null;
    this.moodName = null;
    this._timer = null;
    this._voice = null;
    this._lastSfx = {};
    this._ducked = false;
    if (ctx) this._build();
  }

  /** يُستدعى من أي ضغطة للاعب */
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this._build();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return true;
  }

  get ready() { return Boolean(this.ctx) && this.ctx.state === "running"; }

  _build() {
    const c = this.ctx;
    this.master = c.createGain();
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -14;
    this.comp.ratio.value = 4;
    this.comp.attack.value = 0.01;
    this.comp.release.value = 0.2;
    this.master.connect(this.comp).connect(c.destination);

    this.musicBus = c.createGain();
    this.sfxBus = c.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);

    // صدى (Reverb) مولَّد من ضجيج متلاشٍ
    this.reverb = c.createConvolver();
    this.reverb.buffer = this._impulse(2.4);
    this.revIn = c.createGain();
    this.revIn.gain.value = 0.55;
    this.revIn.connect(this.reverb);
    const revOut = c.createGain();
    revOut.gain.value = 0.7;
    this.reverb.connect(revOut).connect(this.master);

    // تأخير (Delay) للنغمات
    this.delay = c.createDelay(2);
    this.delay.delayTime.value = 0.42;
    const fb = c.createGain();
    fb.gain.value = 0.34;
    const dlp = c.createBiquadFilter();
    dlp.type = "lowpass";
    dlp.frequency.value = 2200;
    this.delayIn = c.createGain();
    this.delayIn.gain.value = 0.5;
    this.delayIn.connect(this.delay);
    this.delay.connect(dlp).connect(fb).connect(this.delay);
    dlp.connect(this.revIn);
    dlp.connect(this.musicBus);

    // ضجيج مشترك
    const len = c.sampleRate * 2;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // منحنى تشويه للباص
    this.curves = {};
    this.applyVolumes();
  }

  _impulse(sec) {
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * sec);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  _curve(amount) {
    if (this.curves[amount]) return this.curves[amount];
    const n = 1024, arr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      arr[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
    }
    this.curves[amount] = arr;
    return arr;
  }

  setVolumes(v = {}) {
    Object.assign(this.vol, v);
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const m = this.vol.muted ? 0 : 1;
    this.master.gain.setTargetAtTime(0.9 * m, t, 0.05);
    const duck = this._ducked ? 0.42 : 1;
    this.musicBus.gain.setTargetAtTime(this.vol.music * 0.9 * duck, t, 0.15);
    this.sfxBus.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
    if (this._voice) this._voice.volume = this.vol.muted ? 0 : Math.min(1, this.vol.voice);
  }

  // ---------------------------------------------------------------------
  // أدوات التوليف
  // ---------------------------------------------------------------------
  tone(freq, t, dur, o = {}) {
    const c = this.ctx;
    const {
      type = "sine", gain = 0.1, attack = 0.006, release = 0.1, cutoff = 0,
      q = 0.8, dest = this.sfxBus, detune = 0, slideTo = 0, send = 0, delaySend = 0, drive = 0,
    } = o;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    if (detune) osc.detune.value = detune;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    let node = osc;
    node.connect(g);
    node = g;
    if (cutoff) {
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = cutoff;
      f.Q.value = q;
      node.connect(f);
      node = f;
    }
    if (drive) {
      const ws = c.createWaveShaper();
      ws.curve = this._curve(drive);
      node.connect(ws);
      node = ws;
    }
    node.connect(dest);
    if (send) { const s = c.createGain(); s.gain.value = send; node.connect(s).connect(this.revIn); }
    if (delaySend) { const s = c.createGain(); s.gain.value = delaySend; node.connect(s).connect(this.delayIn); }
    osc.start(t);
    osc.stop(t + dur + release + 0.05);
  }

  noise(t, dur, o = {}) {
    const c = this.ctx;
    const { type = "lowpass", freq = 800, slideTo = 0, q = 0.8, gain = 0.1, attack = 0.004, release = 0.06, dest = this.sfxBus, send = 0 } = o;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    src.connect(f).connect(g).connect(dest);
    if (send) { const s = c.createGain(); s.gain.value = send; g.connect(s).connect(this.revIn); }
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + release + 0.05);
  }

  // ---------------------------------------------------------------------
  // المؤثرات الصوتية (ناعمة وقصيرة)
  // ---------------------------------------------------------------------
  sfx(name, opts = {}) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const cd = { step: 0.2, hover: 0.05, wave: 0.15, pipeTurn: 0.04 }[name] ?? 0.02;
    if (now - (this._lastSfx[name] || -9) < cd) return;
    this._lastSfx[name] = now;
    const f = SFX[name];
    if (f) f(this, now, opts);
  }

  // ---------------------------------------------------------------------
  // الموسيقى
  // ---------------------------------------------------------------------
  playMusic(name, { fade = 1.2 } = {}) {
    if (!this.ctx) return;
    if (name === this.moodName) return;
    this.stopMusic(fade);
    const def = MOODS[name];
    if (!def) return;
    const c = this.ctx;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, c.currentTime);
    gain.gain.linearRampToValueAtTime(def.level ?? 1.9, c.currentTime + Math.max(0.05, fade));
    gain.connect(this.musicBus);
    this.mood = { name, def, gain, bar: 0, nextBar: c.currentTime + 0.08 };
    this.moodName = name;
    this._startTimer();
  }

  stopMusic(fade = 1) {
    if (!this.ctx) return;
    const m = this.mood;
    if (m) {
      const t = this.ctx.currentTime;
      m.gain.gain.cancelScheduledValues(t);
      m.gain.gain.setValueAtTime(Math.max(0.0001, m.gain.gain.value), t);
      m.gain.gain.linearRampToValueAtTime(0.0001, t + fade);
      setTimeout(() => { try { m.gain.disconnect(); } catch { /* ok */ } }, (fade + 3) * 1000);
    }
    this.mood = null;
    this.moodName = null;
  }

  _startTimer() {
    if (this._timer) return;
    this._timer = setInterval(() => this._tick(), 60);
  }

  _tick() {
    if (!this.ctx || !this.mood) return;
    this._scheduleThrough(this.ctx.currentTime + 0.45);
  }

  _scheduleThrough(untilT) {
    const m = this.mood;
    if (!m) return;
    const def = m.def;
    const spb = 60 / def.bpm;
    const barDur = spb * 4;
    let guard = 0;
    while (m.nextBar < untilT && guard++ < 8) {
      this._scheduleBar(m, m.bar, m.nextBar, barDur / 16);
      m.nextBar += barDur;
      m.bar++;
    }
  }

  _scheduleBar(m, barIdx, t0, sd) {
    const d = m.def;
    const dest = m.gain;
    const barDur = sd * 16;
    const chordIdx = Math.floor(barIdx / d.chordBars) % d.chords.length;
    const chord = d.chords[chordIdx];
    const firstOfChord = barIdx % d.chordBars === 0;

    // باد
    if (d.pad && firstOfChord) {
      const dur = barDur * d.chordBars;
      chord.notes.forEach((n, i) => {
        for (const det of [-7, 7]) {
          this.tone(hz(n), t0, dur, {
            type: d.pad.wave, gain: d.pad.gain / (chord.notes.length * 0.9), attack: d.pad.attack,
            release: d.pad.release, cutoff: d.pad.cutoff, q: 0.6, detune: det + i, dest, send: 0.5,
          });
        }
      });
    }
    // درون منخفض
    if (d.drone && firstOfChord) {
      const dur = barDur * d.chordBars;
      this.tone(hz(chord.root), t0, dur, { type: "sine", gain: d.drone.gain, attack: 1.5, release: 2, dest, send: 0.2 });
    }
    // نغمات متفرقة
    if (d.pluck) {
      const pat = d.pluck.patterns[barIdx % d.pluck.patterns.length];
      pat.forEach((n, i) => {
        if (n) this.tone(hz(n), t0 + i * sd, 0.18, { type: d.pluck.wave, gain: d.pluck.gain, attack: 0.004, release: 1.2, dest, send: 0.7, delaySend: 0.5, cutoff: 3200 });
      });
    }
    // ارتجال أركيجيو ناعم
    if (d.arp) {
      for (let i = 0; i < 16; i += d.arp.every) {
        if (Math.random() < 0.7) {
          const n = chord.notes[(i / d.arp.every + barIdx) % chord.notes.length | 0] + 12;
          this.tone(hz(n), t0 + i * sd, 0.12, { type: d.arp.wave, gain: d.arp.gain, release: 0.9, dest, send: 0.6, delaySend: 0.35, cutoff: 3000 });
        }
      }
    }
    // ومضات عشوائية (بنتاتونك)
    if (d.sparkle) {
      const pent = [0, 3, 5, 7, 10, 12, 15];
      for (let i = 0; i < 16; i += 2) {
        if (Math.random() < d.sparkle) {
          const n = chord.notes[0] + 12 + pent[(Math.random() * pent.length) | 0];
          this.tone(hz(n), t0 + i * sd, 0.1, { type: "sine", gain: 0.035, release: 1.6, dest, send: 0.9, delaySend: 0.6 });
        }
      }
    }
    if (d.tick) {
      for (let i = 0; i < 16; i += 4) this.noise(t0 + i * sd, 0.012, { type: "bandpass", freq: 3200, q: 4, gain: d.tick.gain, release: 0.02, dest });
    }
    if (d.heart) {
      for (const off of [0, 6]) {
        this.tone(55, t0 + off * sd * 1.3, 0.1, { type: "sine", gain: d.heart.gain, slideTo: 38, release: 0.15, dest });
        this.tone(55, t0 + (off * 1.3 + 1.6) * sd, 0.08, { type: "sine", gain: d.heart.gain * 0.7, slideTo: 38, release: 0.12, dest });
      }
    }

    // ---- طبقات القتال ----
    for (let i = 0; i < 16; i++) {
      const t = t0 + i * sd;
      if (d.kick && d.kick[i]) {
        this.tone(150, t, 0.1, { type: "sine", gain: 0.34, slideTo: 42, attack: 0.002, release: 0.08, dest });
        this.noise(t, 0.012, { type: "lowpass", freq: 900, gain: 0.08, dest });
      }
      if (d.snare && d.snare[i]) {
        this.noise(t, 0.1, { type: "bandpass", freq: 1900, q: 0.7, gain: 0.17, release: 0.09, dest, send: 0.15 });
        this.tone(190, t, 0.06, { type: "triangle", gain: 0.12, slideTo: 120, release: 0.05, dest });
      }
      if (d.hat && d.hat[i]) {
        this.noise(t, 0.018, { type: "highpass", freq: 7200, gain: i % 4 === 2 ? 0.075 : 0.05, release: 0.03, dest });
      }
      if (d.bass && d.bass.pattern[i]) {
        const oct = i % 8 === 6 ? 12 : 0;
        this.tone(hz(chord.root + oct), t, sd * 0.85, {
          type: d.bass.wave, gain: d.bass.gain, attack: 0.004, release: 0.05, cutoff: d.bass.cutoff, q: 2.2, drive: d.bass.drive, dest,
        });
      }
      if (d.lead) {
        // أركيجيو سداسي عشري فوق الوتر
        const idx = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 2, 1][i];
        if (i % 2 === 0 || m.name === "boss3") {
          this.tone(hz(chord.notes[idx % chord.notes.length] + 12), t, sd * 0.9, {
            type: d.lead.wave, gain: d.lead.gain, attack: 0.004, release: 0.07, cutoff: d.lead.cutoff, q: 1.6, dest, delaySend: 0.25, send: 0.1,
          });
        }
      }
    }
  }

  // ---------------------------------------------------------------------
  // الأصوات المسجّلة (VO)
  // ---------------------------------------------------------------------
  /** يشغّل ملفاً صوتياً. يرجع { done: Promise<boolean>, stop() } */
  playVoice(src) {
    this.stopVoice();
    const a = new Audio();
    a.preload = "auto";
    a.src = src;
    a.volume = this.vol.muted ? 0 : Math.min(1, this.vol.voice);
    this._voice = a;
    this._setDuck(true);
    const done = new Promise((resolve) => {
      let finished = false;
      const end = (ok) => {
        if (finished) return;
        finished = true;
        if (this._voice === a) { this._voice = null; this._setDuck(false); }
        resolve(ok);
      };
      a.addEventListener("ended", () => end(true));
      a.addEventListener("error", () => end(false));
      a._end = end;
      const pr = a.play();
      if (pr && pr.catch) pr.catch(() => end(false));
    });
    return { done, stop: () => { try { a.pause(); } catch { /* ok */ } a._end && a._end(false); } };
  }

  stopVoice() {
    if (this._voice) {
      const a = this._voice;
      try { a.pause(); } catch { /* ok */ }
      if (a._end) a._end(false);
      this._voice = null;
    }
    this._setDuck(false);
  }

  _setDuck(on) {
    this._ducked = on;
    this.applyVolumes();
  }
}

// ---------------------------------------------------------------------------
// تعريف المؤثرات
// ---------------------------------------------------------------------------
const SFX = {
  click: (a, t) => a.tone(740, t, 0.04, { type: "triangle", gain: 0.07, release: 0.06, send: 0.1 }),
  hover: (a, t) => a.tone(540, t, 0.025, { type: "sine", gain: 0.03, release: 0.04 }),
  confirm: (a, t) => { a.tone(523, t, 0.06, { type: "triangle", gain: 0.08, send: 0.3 }); a.tone(784, t + 0.07, 0.1, { type: "triangle", gain: 0.08, send: 0.3, release: 0.2 }); },
  back: (a, t) => { a.tone(440, t, 0.05, { type: "triangle", gain: 0.07 }); a.tone(330, t + 0.06, 0.08, { type: "triangle", gain: 0.06, release: 0.15 }); },
  step: (a, t) => a.noise(t, 0.03, { type: "lowpass", freq: 380 + Math.random() * 260, gain: 0.045, release: 0.04 }),
  jump: (a, t) => a.tone(300, t, 0.1, { type: "sine", gain: 0.08, slideTo: 540, release: 0.08, send: 0.15 }),
  land: (a, t) => { a.noise(t, 0.05, { type: "lowpass", freq: 320, gain: 0.08 }); a.tone(95, t, 0.06, { type: "sine", gain: 0.1, slideTo: 60 }); },
  dash: (a, t) => a.noise(t, 0.16, { type: "bandpass", freq: 2200, slideTo: 600, q: 0.9, gain: 0.08, release: 0.08 }),
  attack: (a, t) => { a.noise(t, 0.1, { type: "highpass", freq: 3500, slideTo: 1200, gain: 0.07, release: 0.06 }); a.tone(880, t, 0.08, { type: "triangle", gain: 0.05, slideTo: 440, release: 0.06 }); },
  hit: (a, t) => { a.tone(190, t, 0.1, { type: "sine", gain: 0.22, slideTo: 80, release: 0.1 }); a.noise(t, 0.05, { type: "lowpass", freq: 1800, gain: 0.12 }); a.tone(1200, t, 0.04, { type: "triangle", gain: 0.05 }); },
  hurt: (a, t) => { a.tone(150, t, 0.25, { type: "sawtooth", gain: 0.12, slideTo: 62, cutoff: 600, release: 0.2 }); a.noise(t, 0.12, { type: "lowpass", freq: 700, gain: 0.1 }); },
  shieldUp: (a, t) => [440, 554, 659].forEach((f, i) => a.tone(f, t + i * 0.06, 0.1, { type: "triangle", gain: 0.06, send: 0.4, release: 0.3 })),
  shieldBreak: (a, t) => { a.noise(t, 0.22, { type: "bandpass", freq: 3000, slideTo: 800, q: 0.8, gain: 0.12 }); [880, 660, 440].forEach((f, i) => a.tone(f, t + i * 0.05, 0.12, { type: "triangle", gain: 0.07, send: 0.4, release: 0.3 })); },
  success: (a, t) => [523, 659, 784, 1046].forEach((f, i) => a.tone(f, t + i * 0.09, 0.14, { type: "triangle", gain: 0.08, send: 0.6, delaySend: 0.3, release: 0.5 })),
  fail: (a, t) => { a.tone(233, t, 0.14, { type: "triangle", gain: 0.08, release: 0.2 }); a.tone(185, t + 0.14, 0.22, { type: "triangle", gain: 0.08, release: 0.3 }); },
  lampOn: (a, t) => { a.tone(220, t, 0.8, { type: "sine", gain: 0.08, slideTo: 440, attack: 0.5, release: 0.5, send: 0.6 }); a.tone(880, t + 0.8, 0.2, { type: "triangle", gain: 0.07, send: 0.8, release: 1.2 }); a.tone(1318, t + 0.9, 0.2, { type: "sine", gain: 0.05, send: 0.8, release: 1.4 }); },
  gateOpen: (a, t) => { a.noise(t, 1.1, { type: "lowpass", freq: 160, slideTo: 90, gain: 0.16, attack: 0.2, release: 0.4 }); a.tone(55, t, 1, { type: "sine", gain: 0.12, slideTo: 90, attack: 0.3, release: 0.4 }); },
  telegraph: (a, t) => a.tone(210, t, 0.45, { type: "sawtooth", gain: 0.06, slideTo: 420, cutoff: 900, attack: 0.1, release: 0.12 }),
  slam: (a, t) => { a.tone(90, t, 0.3, { type: "sine", gain: 0.34, slideTo: 38, release: 0.2 }); a.noise(t, 0.25, { type: "lowpass", freq: 260, gain: 0.25, release: 0.2 }); },
  wave: (a, t) => a.noise(t, 0.22, { type: "bandpass", freq: 420, q: 1.2, gain: 0.09, release: 0.15 }),
  roar: (a, t) => { a.tone(78, t, 1.1, { type: "sawtooth", gain: 0.2, slideTo: 48, cutoff: 420, attack: 0.15, release: 0.5 }); a.noise(t, 1, { type: "lowpass", freq: 500, slideTo: 150, gain: 0.14, attack: 0.1, release: 0.4 }); },
  boom: (a, t) => { a.tone(70, t, 0.6, { type: "sine", gain: 0.38, slideTo: 28, release: 0.4 }); a.noise(t, 0.5, { type: "lowpass", freq: 500, slideTo: 90, gain: 0.2, release: 0.3 }); },
  pickup: (a, t) => { a.tone(1046, t, 0.08, { type: "sine", gain: 0.07, send: 0.7, release: 0.8 }); a.tone(1568, t + 0.07, 0.1, { type: "sine", gain: 0.06, send: 0.7, release: 1 }); },
  pipeTurn: (a, t) => { a.noise(t, 0.014, { type: "bandpass", freq: 1500, q: 3, gain: 0.08, release: 0.02 }); a.tone(320, t, 0.04, { type: "triangle", gain: 0.05 }); },
  pipeFlow: (a, t) => a.tone(200, t, 0.5, { type: "sine", gain: 0.07, slideTo: 640, attack: 0.1, release: 0.3, send: 0.5 }),
  flap: (a, t) => a.tone(330, t, 0.06, { type: "sine", gain: 0.06, slideTo: 460, release: 0.06 }),
  gatePass: (a, t) => { a.tone(660, t, 0.06, { type: "triangle", gain: 0.07, send: 0.4 }); a.tone(990, t + 0.07, 0.1, { type: "triangle", gain: 0.07, send: 0.4, release: 0.3 }); },
  correct: (a, t) => { a.tone(659, t, 0.07, { type: "triangle", gain: 0.08, send: 0.4 }); a.tone(988, t + 0.08, 0.14, { type: "triangle", gain: 0.08, send: 0.5, release: 0.4 }); },
  wrong: (a, t) => a.tone(196, t, 0.18, { type: "triangle", gain: 0.09, slideTo: 170, release: 0.2 }),
  bench: (a, t) => [48, 55, 64, 71, 76].forEach((n, i) => a.tone(hz(n + 12), t + i * 0.12, 0.5, { type: "triangle", gain: 0.06, attack: 0.1, release: 1.8, send: 0.9 })),
  flip: (a, t) => a.tone(600 + Math.random() * 200, t, 0.04, { type: "triangle", gain: 0.06, release: 0.08, send: 0.3 }),
  hint: (a, t) => { a.tone(988, t, 0.05, { type: "sine", gain: 0.06, send: 0.6, release: 0.5 }); },
  type: (a, t) => a.noise(t, 0.008, { type: "bandpass", freq: 2600, q: 3, gain: 0.04, release: 0.01 }),
  glitch: (a, t) => { a.noise(t, 0.2, { type: "bandpass", freq: 1200 + Math.random() * 2000, q: 6, gain: 0.08, release: 0.1 }); a.tone(90 + Math.random() * 60, t, 0.15, { type: "square", gain: 0.05, cutoff: 500 }); },
};

export const SFX_NAMES = Object.keys(SFX);

// نسخة واحدة مشتركة لكل اللعبة
export const audio = new AudioEngine();

// ---------------------------------------------------------------------------
// أداة اختبار: تُصيّر موسيقى جواً داخل OfflineAudioContext وتُرجع إحصاءات
// ---------------------------------------------------------------------------
export async function renderMoodStats(name, seconds = 12, sr = 22050) {
  const off = new OfflineAudioContext(2, sr * seconds, sr);
  const eng = new AudioEngine(off);
  eng.vol = { music: 0.7, sfx: 0.8, voice: 1, muted: false };
  eng.mood = { name, def: MOODS[name], gain: off.createGain(), bar: 0, nextBar: 0.05 };
  eng.mood.gain.gain.value = MOODS[name].level ?? 1.9;
  eng.mood.gain.connect(eng.musicBus);
  eng.moodName = name;
  eng._scheduleThrough(seconds);
  const buf = await off.startRendering();
  return bufStats(buf);
}

export async function renderSfxStats(name, seconds = 2, sr = 22050) {
  const off = new OfflineAudioContext(2, sr * seconds, sr);
  const eng = new AudioEngine(off);
  SFX[name](eng, 0.02, {});
  const buf = await off.startRendering();
  return bufStats(buf);
}

function bufStats(buf) {
  let peak = 0, sum = 0, n = 0, nan = 0;
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < d.length; i++) {
      const v = d[i];
      if (Number.isNaN(v)) nan++;
      const a = Math.abs(v);
      if (a > peak) peak = a;
      sum += v * v;
      n++;
    }
  }
  return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / n).toFixed(4), nan };
}
