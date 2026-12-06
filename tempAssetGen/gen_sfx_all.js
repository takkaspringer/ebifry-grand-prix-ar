const path = require('path'), fs = require('fs');
const audio = require('C:/Users/gan9g/.claude/plugins/cache/ls-extensions/ls-clad/1.1.0/skills/build-sfx/tools');
const PROJECT_ASSETS_SFX = 'E:/game/mirai undokai/Learn_AR_with_SPECS/Learn_AR_with_SPECS/Assets/GeneratedSFX';
fs.mkdirSync(PROJECT_ASSETS_SFX, { recursive: true });
const SR = audio.SAMPLE_RATE, P = audio.sfx_presets, fx = audio.mix_bus.applyFx;
const st = (b) => b.left ? b : audio.stereoFromMono(b);
function buf(d) { return new Float32Array(Math.floor(d * SR)); }
function addS(dst, src, offS, g) { // stereo add
  src = st(src); const o = Math.floor(offS * SR);
  for (let i = 0; i < src.left.length && i + o < dst.left.length; i++) { dst.left[i + o] += src.left[i] * g; dst.right[i + o] += src.right[i] * g; }
}
function sbuf(d) { return { left: buf(d), right: buf(d) }; }
function fit(b, d, fo) { // trim/pad to d seconds, fade tail
  const n = Math.floor(d * SR); fo = fo || Math.min(0.03, d * 0.25);
  const cut = (a) => { const o = new Float32Array(n); o.set(a.subarray(0, Math.min(n, a.length))); audio.fadeOut(o, fo); return o; };
  return b.left ? { left: cut(b.left), right: cut(b.right) } : cut(b);
}
const bell = (m, v) => audio.synth_voices.bell(m, 0.3, v || 100, 240);
const R = {
  CountdownBeep() { // clean mid beep, 0.15s
    const a = audio.sine(880, 0.15, 0.8), b = audio.triangle(1760, 0.15, 0.2);
    const m = audio.mix([a, b], [0.8, 0.25]); audio.adsrExp(m, 0.003, 0.03, 0.7, 0.08, 3);
    return fit(fx(m, { hpf: 150, lpf: 6000 }), 0.15, 0.01);
  },
  GoHorn() { // brighter beep with rising tail, 0.5s
    const head = audio.mix([audio.sine(1320, 0.5, 1), audio.triangle(1320, 0.5, 1), audio.sine(2640, 0.5, 1)], [0.6, 0.3, 0.12]);
    const tail = audio.sweep(1320, 1980, 0.5, 'triangle', 'exponential');
    const env = (b, s, e) => { for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] *= (t >= s && t < e) ? 1 : 0; } };
    env(head, 0, 0.28); env(tail, 0.0, 0.5);
    for (let i = 0; i < tail.length; i++) { const t = i / SR; tail[i] *= t < 0.25 ? 0 : Math.min(1, (t - 0.25) / 0.02) * Math.exp(-(t - 0.25) * 6); }
    for (let i = 0; i < head.length; i++) { const t = i / SR; head[i] *= Math.min(1, t / 0.004) * (t > 0.26 ? Math.max(0, 1 - (t - 0.26) / 0.02) : 1); }
    const m = audio.mix([head, tail], [0.8, 0.6]);
    const o = fx(m, { hpf: 200, lpf: 8000, reverb: { duration: 0.6, roomSize: 0.4, hfDamping: 0.5, wet: 0.15 } });
    return fit(o, 0.5, 0.04);
  },
  ItemPickup() { // sparkly rising chirp 0.3s
    const o = sbuf(0.3); addS(o, P.pickup({ retro: false }), 0, 0.7);
    addS(o, P.sparkle({ duration: 0.3 }), 0.03, 0.5);
    return fit(o, 0.3, 0.04);
  },
  BoostWhoosh() { // accelerating whoosh + oil sizzle 0.6s
    const o = sbuf(0.6); addS(o, P.whoosh({ duration: 0.6, size: 1, direction: 'up' }), 0, 0.85);
    const sz = audio.granular.grainCloud({ source: 'white', duration: 0.55, grainSizeMs: 4, density: 260, ampJitter: 0.8, panSpread: 0.6, filter: { type: 'hp', freq: 5000, Q: 0.7 } });
    for (let i = 0; i < sz.left.length; i++) { const t = i / sz.left.length; const e = Math.sin(Math.PI * t) * 0.9; sz.left[i] *= e; sz.right[i] *= e; }
    addS(o, sz, 0.03, 0.22);
    return fit(o, 0.6, 0.05);
  },
  BarrierShimmer() { // soft shield hum + crystal sparkle 0.6s
    const f = 330, hum = audio.mix([audio.sine(f, 0.6, 1), audio.sine(f * 1.007, 0.6, 1), audio.sine(f * 2, 0.6, 1)], [0.5, 0.4, 0.2]);
    audio.humanize.ampWobble(hum, 0.3, 0.25); audio.adsrExp(hum, 0.08, 0.1, 0.8, 0.25, 2);
    const o = st(fx(hum, { hpf: 120, chorus: { voices: 3, mix: 0.4 } }));
    addS(o, P.sparkle({ duration: 0.6 }), 0.02, 0.55);
    return fit(o, 0.6, 0.06);
  },
  LemonZap() { // zesty electric zap + fizz 0.4s
    const z = audio.sweep(2400, 500, 0.18, 'sawtooth', 'exponential'); audio.adsrExp(z, 0.001, 0.05, 0.5, 0.1, 3);
    const zz = fx(z, { distort: 2.5, lpf: 5000, hpf: 200, gain: 0.6 });
    const o = sbuf(0.4); addS(o, zz, 0, 0.8);
    const fz = audio.granular.grainCloud({ source: 'white', duration: 0.32, grainSizeMs: 3, density: 180, ampJitter: 0.9, panSpread: 0.7, filter: { type: 'bp', freq: 4200, Q: 1.2 }, envelope: (t) => Math.pow(1 - t, 1.5) });
    addS(o, fz, 0.06, 0.35);
    return fit(o, 0.4, 0.04);
  },
  TartarSplat() { // wet soft squish 0.3s
    const thump = audio.transient_designer.designImpact({
      attack: { kind: 'click', durationMs: 6, lpHz: 2500, hpHz: 200, gain: 0.35 },
      body: { kind: 'thump', freq: 140, decay: 0.12, lpHz: 900, gain: 0.7 } });
    const wet = audio.whiteNoise(0.25, 0.8); audio.lowPassSweep(wet, 2500, 500, 1.5); audio.adsrExp(wet, 0.002, 0.05, 0.3, 0.15, 3);
    const blob = audio.sweep(500, 180, 0.15, 'sine', 'exponential'); audio.adsrExp(blob, 0.002, 0.04, 0.4, 0.09, 3);
    const o = sbuf(0.3); addS(o, thump, 0, 0.8); addS(o, fx(wet, { hpf: 150, vowel: { vowel: 'o', mix: 0.6 } }), 0, 0.5); addS(o, blob, 0.01, 0.4);
    return fit(fx(o, { hpf: 80 }), 0.3, 0.04);
  },
  GiantBoing() { // deep bouncy boing swelling up 0.6s
    const n = Math.floor(0.6 * SR), b = new Float32Array(n); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / SR; const f = 90 * Math.pow(2.6, t / 0.6) * (1 + 0.12 * Math.sin(2 * Math.PI * 11 * t) * Math.exp(-t * 3)); ph += 2 * Math.PI * f / SR; b[i] = Math.sin(ph) + 0.3 * Math.sin(2 * ph); }
    audio.adsrExp(b, 0.005, 0.1, 0.75, 0.3, 2);
    const o = fx(b, { hpf: 60, lpf: 2500, reverb: 'smallRoom', gain: 0.8 });
    return fit(o, 0.6, 0.06);
  },
  FreezeCrackle() { // icy crackle + frost tinkle 0.5s
    const o = sbuf(0.5);
    const cr = audio.granular.grainCloud({ source: 'white', duration: 0.45, grainSizeMs: 5, density: 140, ampJitter: 0.9, pitchSpread: 8, panSpread: 0.8, filter: { type: 'hp', freq: 3500, Q: 0.7 }, envelope: (t) => Math.pow(1 - t, 1.2) });
    addS(o, cr, 0, 0.45);
    addS(o, P.impact({ material: 'glass', size: 0.4 }), 0, 0.35);
    [96, 101, 99].forEach((m, k) => addS(o, fx(bell(m, 70), { gain: 1 }), 0.04 + k * 0.07, 0.12));
    return fit(fx(o, { reverb: 'plate' }), 0.5, 0.06);
  },
  OvertakeBlip() { // two-tone up blip 0.15s
    const a = audio.triangle(1046, 0.06, 1); audio.adsrExp(a, 0.002, 0.02, 0.5, 0.03, 3);
    const b = audio.triangle(1568, 0.08, 1); audio.adsrExp(b, 0.002, 0.03, 0.4, 0.04, 3);
    const o = buf(0.15); audio.addInto(o, a, 0, 0.6); audio.addInto(o, b, Math.floor(0.06 * SR), 0.6);
    return fit(fx(o, { hpf: 200 }), 0.15, 0.01);
  },
  LeadChangeChime() { // bright 3-note bell 0.5s
    const o = buf(1.2); [79, 83, 86].forEach((m, k) => audio.addInto(o, bell(m, 105), Math.floor(k * 0.09 * SR), 0.5));
    return fit(fx(o, { hpf: 200, reverb: 'smallRoom' }), 0.5, 0.12);
  },
  FinalLapSting() { // rising synth sting + cymbal swell 1.2s
    const o = sbuf(1.2);
    const notes = [60, 64, 67, 72]; // C major up
    notes.forEach((m, k) => { const f = 440 * Math.pow(2, (m - 69) / 12); const d = k === 3 ? 0.8 : 0.15;
      const v = audio.mix([audio.osc_models ? audio.sweep(f, f, d, 'sawtooth') : audio.square(f, d), audio.sweep(f * 1.005, f * 1.005, d, 'sawtooth')], [0.5, 0.5]);
      audio.adsrExp(v, 0.005, 0.08, 0.6, k === 3 ? 0.5 : 0.06, 3);
      addS(o, fx(v, { lpf: 3500, hpf: 120, chorus: { voices: 2, mix: 0.3 } }), k * 0.12, 0.45); });
    const cym = audio.whiteNoise(1.0, 1); audio.lowPassSweep(cym, 3000, 12000, 0.8);
    for (let i = 0; i < cym.length; i++) { const t = i / cym.length; cym[i] *= t < 0.5 ? Math.pow(t / 0.5, 2) : Math.exp(-(t - 0.5) * 6); }
    addS(o, fx(cym, { hpf: 4000, reverb: 'plate' }), 0.0, 0.25);
    return fit(fx(o, { reverb: { duration: 1.0, roomSize: 0.6, hfDamping: 0.5, wet: 0.2 } }), 1.2, 0.1);
  },
  FinishWhistle() { // two short whistle toots 0.8s
    const toot = (d) => { const n = Math.floor(d * SR), b = new Float32Array(n); let ph = 0; const nz = audio.whiteNoise(d, 1);
      for (let i = 0; i < n; i++) { const t = i / SR; const f = 2800 * (1 + 0.035 * Math.sin(2 * Math.PI * 38 * t)); ph += 2 * Math.PI * f / SR; b[i] = Math.sin(ph) + 0.08 * nz[i]; }
      audio.adsrExp(b, 0.01, 0.03, 0.85, 0.05, 2); return fx(b, { bpf: { center: 2800, Q: 1.5 } }); };
    const o = buf(0.8); audio.addInto(o, toot(0.2), 0, 0.6); audio.addInto(o, toot(0.38), Math.floor(0.3 * SR), 0.6);
    return fit(fx(o, { hpf: 400, lpf: 6000, reverb: 'smallRoom' }), 0.8, 0.04);
  },
  UiClick() { return fit(P.uiClick({ character: 'soft' }), 0.05, 0.008); },
};
const report = [];
for (const [name, fn] of Object.entries(R)) {
  try {
    let b = fn(); audio.mix_bus.masterChain(b, { normalize: 'peak', peakCeiling: 0.89 });
    const file = path.join(PROJECT_ASSETS_SFX, name + '.wav'); audio.WavBuilder.write(b, file);
    const ch = b.left ? [b.left, b.right] : [b]; let pk = 0, nan = false;
    ch.forEach(c => c.forEach(x => { if (!isFinite(x)) nan = true; pk = Math.max(pk, Math.abs(x)); }));
    report.push({ name, path: 'Assets/GeneratedSFX/' + name + '.wav', duration_s: +(ch[0].length / SR).toFixed(3), peak_db: +(20 * Math.log10(pk || 1e-9)).toFixed(2), nan, bytes: fs.statSync(file).size });
  } catch (e) { report.push({ name, error: String(e.stack || e) }); }
}
console.log(JSON.stringify(report, null, 1));
