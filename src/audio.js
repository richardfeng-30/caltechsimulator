// audio.js: every sound is synthesised. No files. A quiet generative piano carries the nostalgia.
export function createAudio() {
  let ctx,
    master,
    sfx,
    music,
    noiseBuf,
    jet,
    rain,
    wind,
    hum,
    vol = { sfx: 0.8, music: 0 };
  const api = { ready: false, vol };
  const env = (g, a, v, d, t = ctx.currentTime) => {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  };
  const noise = (type, f, q, dest, rate = 1) => {
    const s = ctx.createBufferSource(),
      b = ctx.createBiquadFilter(),
      g = ctx.createGain();
    s.buffer = noiseBuf;
    s.loop = true;
    s.playbackRate.value = rate;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    s.connect(b).connect(g).connect(dest);
    s.start(0, Math.random() * 1.5);
    return { s, b, g };
  };
  const burst = (type, f, q, a, v, d, f2) => {
    if (!api.ready) return;
    const n = noise(type, f, q, sfx);
    env(n.g, a, v, d);
    if (f2)
      n.b.frequency.exponentialRampToValueAtTime(f2, ctx.currentTime + a + d);
    n.s.stop(ctx.currentTime + a + d + 0.05);
  };
  const tone = (type, f, a, v, d, f2, dest = sfx, t = ctx.currentTime) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    o.connect(g).connect(dest);
    env(g, a, v, d, t);
    o.start(t);
    o.stop(t + a + d + 0.05);
  };
  const T =
    (f) =>
    (...a) => {
      if (api.ready) f(...a);
    };
  Object.assign(api, {
    start() {
      if (ctx) {
        ctx.resume();
        return;
      }
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ctx = new A();
      master = ctx.createDynamicsCompressor();
      master.connect(ctx.destination);
      sfx = ctx.createGain();
      music = ctx.createGain();
      sfx.connect(master);
      sfx.gain.value = vol.sfx;
      music.gain.value = vol.music;
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const dl = ctx.createDelay(1),
        fb = ctx.createGain(),
        lp = ctx.createBiquadFilter(),
        wet = ctx.createGain();
      dl.delayTime.value = 0.42;
      fb.gain.value = 0.42;
      lp.frequency.value = 1700;
      wet.gain.value = 0.5;
      music.connect(master);
      music.connect(dl);
      dl.connect(lp).connect(fb).connect(dl);
      lp.connect(wet).connect(master);
      jet = noise("bandpass", 420, 0.6, sfx);
      rain = noise("highpass", 2400, 0.3, sfx);
      wind = noise("bandpass", 330, 0.8, sfx, 0.6);
      hum = ctx.createGain();
      hum.gain.value = 0;
      hum.connect(sfx);
      for (const [f, v] of [
        [60, 0.5],
        [120, 0.3],
        [181, 0.12],
      ]) {
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.frequency.value = f;
        g.gain.value = v;
        o.connect(g).connect(hum);
        o.start();
      }
      for (const n of [jet, rain, wind]) n.g.gain.value = 0;
      api.ready = true;
      play();
    },
    set(k, v) {
      vol[k] = v;
      if (ctx)
        (k === "sfx" ? sfx : music).gain.setTargetAtTime(
          v,
          ctx.currentTime,
          0.1,
        );
    },
    suspend(x) {
      if (ctx) x ? ctx.suspend() : ctx.resume();
    },
    loops(o) {
      if (!api.ready) return;
      const t = ctx.currentTime,
        s = (p, v) => p.setTargetAtTime(v, t, 0.12);
      s(jet.g.gain, o.jet ? 0.16 + o.jet * 0.3 : 0);
      s(jet.b.frequency, 320 + (o.jet || 0) * 700);
      s(rain.g.gain, o.rain * 0.11);
      s(wind.g.gain, Math.min(0.4, o.wind * 0.035 + o.speed * 0.0065));
      s(wind.b.frequency, 260 + o.speed * 16 + Math.sin(t * 0.7) * 70);
      s(hum.gain, o.hum * 0.12);
    },
    step: T((m, soft) =>
      burst(
        "lowpass",
        soft ? 520 : 1100 + Math.random() * 300,
        0.8,
        0.004,
        m === "skip" ? 0.16 : 0.1,
        0.07,
      ),
    ),
    jump: T(() => tone("sine", 250, 0.01, 0.09, 0.14, 430)),
    land: T((h) => {
      burst("lowpass", 420, 0.7, 0.004, Math.min(0.5, 0.08 + h * 0.02), 0.14);
    }),
    // chute: the canopy filling with a thump, or its cloth settling
    ignite: T(() => {
      burst("bandpass", 260, 0.5, 0.02, 0.5, 0.5, 900);
      tone("sawtooth", 70, 0.02, 0.12, 0.4, 150);
    }),
    cut: T(() => burst("lowpass", 900, 0.5, 0.01, 0.2, 0.3, 120)),
    chute: T((open, how) => {
      if (open) {
        burst("lowpass", 1500, 0.5, 0.06, 0.4, 0.55, 200);
        tone("sine", 105, 0.03, 0.15, 0.32, 52, sfx, ctx.currentTime + 0.28);
      } else if (how !== "gone")
        burst(
          "highpass",
          1300,
          0.4,
          0.04,
          0.06,
          how === "land" ? 0.7 : 0.3,
          500,
        );
    }),
    bell: T(() => {
      for (const [f, v] of [
        [2093, 0.12],
        [2637, 0.07],
        [4186, 0.03],
      ]) {
        tone("sine", f, 0.002, v, 0.7);
        tone("sine", f, 0.002, v, 0.7, 0, sfx, ctx.currentTime + 0.16);
      }
    }),
    ui: T(() => tone("sine", 660, 0.004, 0.06, 0.09, 880)),
    good: T(() =>
      [523, 659, 784, 1047].forEach((f, i) =>
        tone(
          "triangle",
          f,
          0.008,
          0.1,
          0.5,
          0,
          sfx,
          ctx.currentTime + i * 0.085,
        ),
      ),
    ),
    throw_: T(() => burst("bandpass", 500, 1, 0.05, 0.16, 0.22, 1600)),
    smash: T((k) => {
      const v = 0.55 * k;
      burst("highpass", 2600, 0.6, 0.002, v, 0.35);
      burst("lowpass", 320, 0.8, 0.003, v * 1.2, 0.3, 60);
      for (let i = 0; i < 9; i++)
        tone(
          "sine",
          1900 + Math.random() * 3800,
          0.002,
          0.045 * k,
          0.16 + Math.random() * 0.3,
          0,
          sfx,
          ctx.currentTime + Math.random() * 0.3,
        );
    }),
    fuse: T(() => burst("highpass", 4200, 1, 0.1, 0.12, 1.7)),
    boom: T((k) => {
      burst("lowpass", 900, 0.6, 0.003, 1.3 * k, 1.5, 45);
      tone("sine", 92, 0.004, 1.1 * k, 1.1, 26);
      burst("highpass", 1500, 0.4, 0.002, 0.5 * k, 0.18);
      const n = noise("lowpass", 240, 0.7, sfx);
      env(n.g, 0.05, 0.35 * k, 2.8, ctx.currentTime + 0.42);
      n.s.stop(ctx.currentTime + 4);
    }),
    thunder: T(() => {
      const t = ctx.currentTime + 0.5 + Math.random() * 1.4,
        n = noise("lowpass", 170, 0.6, sfx);
      env(n.g, 0.08, 0.8, 3.6, t);
      n.s.stop(t + 4.5);
    }),
    chirp: T((v) => {
      const t = ctx.currentTime,
        f = 2300 + Math.random() * 1900;
      for (let i = 0, n = (2 + Math.random() * 4) | 0; i < n; i++)
        tone(
          "sine",
          f * (1 + Math.random() * 0.12),
          0.012,
          0.022 * v,
          0.07,
          f * (0.8 + Math.random() * 0.5),
          sfx,
          t + i * 0.12,
        );
    }),
    chitter: T((v) => {
      for (let i = 0; i < 5; i++)
        tone(
          "square",
          1500 + Math.random() * 500,
          0.003,
          0.018 * v,
          0.03,
          900,
          sfx,
          ctx.currentTime + i * 0.055,
        );
    }),
    plop: T((v) => tone("sine", 300, 0.005, 0.12 * v, 0.12, 90)),
    clank: T((v) => {
      for (const f of [311, 733, 1187])
        tone(
          "triangle",
          f * (0.96 + Math.random() * 0.08),
          0.002,
          0.05 * v,
          0.35,
        );
    }),
    munch: T(() => {
      for (let i = 0; i < 3; i++) {
        const n = noise("bandpass", 1500, 1.4, sfx);
        env(n.g, 0.004, 0.12, 0.05, ctx.currentTime + i * 0.13);
        n.s.stop(ctx.currentTime + 1);
      }
    }),
  });
  // slow seventh chords under a wandering pentatonic line, felt-piano soft
  const hz = (m) => 440 * 2 ** ((m - 69) / 12),
    CH = [
      [50, 57, 61, 66],
      [47, 54, 57, 62],
      [43, 50, 54, 59],
      [45, 52, 55, 61],
      [42, 49, 52, 57],
      [43, 50, 57, 59],
    ],
    PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81];
  let bar = 0,
    idx = 4;
  function note(m, t, v, d) {
    for (const [k, a] of [
      [1, 1],
      [2, 0.28],
      [3, 0.09],
    ]) {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = k === 1 ? "triangle" : "sine";
      o.frequency.value = hz(m) * k * (1 + (Math.random() - 0.5) * 0.0016);
      o.connect(g).connect(music);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v * a, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d / k);
      o.start(t);
      o.stop(t + d + 0.1);
    }
  }
  function play() {
    if (!api.ready) return;
    const t = ctx.currentTime + 0.1,
      B = 0.78,
      c = CH[bar % CH.length];
    if (vol.music > 0 && ctx.state === "running" && bar % 24 < 18) {
      c.forEach((m, i) => note(m, t + i * 0.07 + (i > 1 ? B : 0), 0.055, 4.6));
      for (let i = 0; i < 4; i++)
        if (Math.random() < 0.58) {
          idx = Math.max(
            0,
            Math.min(PENTA.length - 1, idx + ((Math.random() * 5) | 0) - 2),
          );
          note(
            PENTA[idx],
            t +
              (i + (Math.random() < 0.25 ? 0.5 : 0)) * B +
              Math.random() * 0.03,
            0.05 + Math.random() * 0.03,
            2.6,
          );
        }
    }
    bar++;
    setTimeout(play, B * 4000);
  }
  return api;
}
