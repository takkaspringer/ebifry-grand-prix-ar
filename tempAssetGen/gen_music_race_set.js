const path = require('path');
const fs = require('fs');
const m = require('C:/Users/gan9g/.claude/plugins/cache/ls-extensions/ls-clad/1.1.0/skills/build-music/tools');
const PROJECT_ASSETS_SFX = 'E:/game/mirai undokai/Learn_AR_with_SPECS/Learn_AR_with_SPECS/Assets/GeneratedSFX';
fs.mkdirSync(PROJECT_ASSETS_SFX, { recursive: true });
const SR = m.SAMPLE_RATE;

// Fold render tail past loop point back onto the start -> seamless loop, then peak-normalize to target.
function finalize(out, loopSec, peakTarget) {
  let L = out.left, R = out.right;
  if (loopSec) {
    const n = Math.round(loopSec * SR);
    const l2 = new Float32Array(n), r2 = new Float32Array(n);
    for (let i = 0; i < L.length; i++) { const j = i % n; l2[j] += L[i]; r2[j] += R[i]; }
    L = l2; R = r2;
  }
  let pk = 0; for (let i = 0; i < L.length; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
  const s = peakTarget / pk;
  for (let i = 0; i < L.length; i++) { L[i] *= s; R[i] *= s; }
  return { left: L, right: R };
}
const off = (evs, beats) => evs.map(e => Object.assign({}, e, { time: e.time + beats }));
const tile = (evs, cycleBeats, n) => { let o = []; for (let k = 0; k < n; k++) o = o.concat(off(evs, k * cycleBeats)); return o; };
const inBars = (evs, from, to) => evs.filter(e => e.time >= from * 4 && e.time < to * 4);
const hats16 = (bars, vel) => { const o = []; for (let i = 0; i < bars * 16; i++) o.push({ time: i * 0.25, beats: 0.2, value: 42, velocity: i % 4 === 0 ? vel : (i % 2 ? vel - 35 : vel - 18) }); return o; };

// Shared harmony + motif (D major, I-V-vi-IV)
const { chords, meta } = m.composeChords({ genre: 'pop', key: 'D3', scale: 'major', progression: ['I', 'V', 'vi', 'IV'], voice: 'pluckSynth' });
const motif = m.composeMelody({ chords, bars: 4, notesPerBar: 8, octaveShift: 1, contour: 'arch', scale: 'major', scaleRoot: 'D4', restProbability: 0.3 })
  .map(e => Object.assign({}, e, { beats: Math.min(e.beats, 0.35) }));
console.log('harmony', JSON.stringify(meta));

// ---------- BackgroundMusic: 132 BPM, 16 bars ----------
{
  const bpm = 132, BARS = 16, loopSec = BARS * 4 * 60 / bpm;
  const comp = m.chordEvents(chords, { voice: 'pluckSynth', bars: BARS, velocity: 62, stagger: 0.05 });
  const lead = inBars(tile(motif, 16, 4), 4, 16);
  const bass = m.composeBass({ chords, genre: 'pop', style: 'offbeat-8ths', bars: BARS }).map(e => Object.assign({}, e, { beats: 0.3 }));
  const drums = m.composeDrums({ genre: 'pop', bars: BARS, energy: 0.6, fills: true });
  console.log('BG drums', JSON.stringify(drums.meta));
  const tracks = [
    m.track('comp', 'pluckSynth', comp, { fx: { hpf: 250, lpf: 4000, reverb: 'mediumRoom', gain: 0.32, width: 1.3 } }),
    m.track('lead', 'marimba', lead, { fx: { hpf: 450, lpf: 6000, reverb: 'smallRoom', gain: 0.42 } }),
    m.track('bass', 'synthBass', bass, { fx: { hpf: 50, lpf: 1000, gain: 0.55 } }),
    ...drums,
  ];
  const out = m.render(tracks, { bpm, duration: loopSec + 4, master: { normalize: 'peak', glue: true, width: 1.15 } });
  m.WavBuilder.write(finalize(out, loopSec, 0.5), path.join(PROJECT_ASSETS_SFX, 'BackgroundMusic.wav'));
  console.log('BackgroundMusic loopSec', loopSec.toFixed(3));
}

// ---------- FinalLapMusic: 148 BPM, 8 bars ----------
{
  const bpm = 148, BARS = 8, loopSec = BARS * 4 * 60 / bpm;
  const comp = m.chordEvents(chords, { voice: 'pluckSynth', bars: BARS, velocity: 70 });
  const lead = tile(motif, 16, 2);
  const leadHi = lead.map(e => Object.assign({}, e, { value: e.value + 12, velocity: Math.round(e.velocity * 0.75) }));
  const bass = m.composeBass({ chords, genre: 'pop', style: 'offbeat-8ths', bars: BARS }).map(e => Object.assign({}, e, { beats: 0.3 }));
  const drive = []; for (let bar = 0; bar < BARS; bar++) for (let b = 0; b < 4; b++) drive.push({ time: bar * 4 + b, beats: 0.4, value: chords[bar % 4].root - 12, velocity: 95 });
  const drums = m.composeDrums({ genre: 'pop', bars: BARS, energy: 0.85, fills: true }).filter(t => t.voice !== 'hat');
  console.log('FL drums', JSON.stringify(drums.meta));
  const tracks = [
    m.track('comp', 'pluckSynth', comp, { fx: { hpf: 250, lpf: 4500, reverb: 'mediumRoom', gain: 0.32, width: 1.3 } }),
    m.track('lead', 'marimba', lead, { fx: { hpf: 450, lpf: 6000, reverb: 'smallRoom', gain: 0.42 } }),
    m.track('leadHi', 'pluckSynth', leadHi, { fx: { hpf: 800, lpf: 7000, reverb: 'smallRoom', gain: 0.22 } }),
    m.track('bass', 'synthBass', bass, { fx: { hpf: 50, lpf: 1200, gain: 0.5 } }),
    m.track('drive', 'subBass', drive, { fx: { lpf: 140, gain: 0.5 } }),
    m.track('hats16', 'hat', hats16(BARS, 95), { fx: { hpf: 4000, gain: 0.35, pan: 0.15 } }),
    ...drums,
  ];
  const out = m.render(tracks, { bpm, duration: loopSec + 4, master: { normalize: 'peak', glue: true, width: 1.15 } });
  m.WavBuilder.write(finalize(out, loopSec, 0.6), path.join(PROJECT_ASSETS_SFX, 'FinalLapMusic.wav'));
  console.log('FinalLapMusic loopSec', loopSec.toFixed(3));
}

// ---------- VictoryFanfare: 120 BPM, ~3 s one-shot ----------
{
  const bpm = 120;
  const arp = [62, 66, 69, 74].map((v, i) => ({ time: i * 0.5, beats: 0.45, value: v, velocity: 90 + i * 8 }));
  const held = [62, 66, 69, 74, 78].map(v => ({ time: 2, beats: 2.6, value: v, velocity: 112 }));
  const roll = []; for (let i = 0; i < 16; i++) roll.push({ time: i * 0.125, beats: 0.1, value: 38, velocity: Math.round(40 + i * 5) });
  const tracks = [
    m.track('arp', 'analogBrass', arp, { fx: { hpf: 200, lpf: 7000, reverb: 'mediumRoom', gain: 0.5 } }),
    m.track('held', 'analogBrass', held, { fx: { hpf: 150, lpf: 7000, reverb: 'largeHall', gain: 0.4, width: 1.3 } }),
    m.track('bass', 'subBass', [{ time: 2, beats: 2.6, value: 38, velocity: 100 }], { fx: { lpf: 150, gain: 0.5 } }),
    m.track('roll', 'snare', roll, { fx: { hpf: 250, reverb: 'smallRoom', gain: 0.45 } }),
    m.track('hit', 'snare', [{ time: 2, beats: 0.3, value: 38, velocity: 120 }], { fx: { hpf: 200, gain: 0.55 } }),
    m.track('crash', 'crash', [{ time: 2, beats: 2, value: 49, velocity: 110 }], { fx: { hpf: 400, gain: 0.4 } }),
    m.track('kick', 'kick', [{ time: 2, beats: 0.5, value: 36, velocity: 115 }], { fx: { lpf: 6000, gain: 0.6 } }),
  ];
  const dur = 3.2;
  const out = m.render(tracks, { bpm, duration: dur, master: { normalize: 'peak', glue: true } });
  const f = finalize(out, 0, 0.8);
  const fadeN = Math.round(0.35 * SR);
  for (let i = 0; i < fadeN; i++) { const g = 1 - i / fadeN; const k = f.left.length - fadeN + i; f.left[k] *= g; f.right[k] *= g; }
  m.WavBuilder.write(f, path.join(PROJECT_ASSETS_SFX, 'VictoryFanfare.wav'));
}
