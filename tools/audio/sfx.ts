/**
 * Deterministic 16-bit chiptune WAV generator for offline retro SFX and BGM.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SAMPLE_RATE = 22050;

function encodeWav(samples: Float32Array): Buffer {
  const numSamples = samples.length;
  const buf = Buffer.alloc(44 + numSamples * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + numSamples * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(numSamples * 2, 40);
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buf;
}

function synthTone(
  durSec: number,
  fn: (t: number, progress: number, rng: () => number) => number,
): Float32Array {
  const n = Math.floor(durSec * SAMPLE_RATE);
  const out = new Float32Array(n);
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    out[i] = fn(t, i / n, rng);
  }
  return out;
}

const sq = (phase: number, duty = 0.5) => ((phase % 1) + 1) % 1 < duty ? 1 : -1;
const tri = (phase: number) => 1 - 4 * Math.abs(Math.round(phase - 0.25) - (phase - 0.25));

function buildSfxMap(): Record<string, Float32Array> {
  let ph = 0;
  const sweep = (dur: number, f0: number, f1: number, vol = 0.35, duty = 0.5) => {
    ph = 0;
    return synthTone(dur, (_t, p) => {
      const f = f0 + (f1 - f0) * p;
      ph += f / SAMPLE_RATE;
      const env = Math.pow(1 - p, 1.3);
      return sq(ph, duty) * env * vol;
    });
  };

  return {
    jump: sweep(0.14, 240, 620, 0.28, 0.45),
    shoot: synthTone(0.12, (_t, p, rng) => {
      const env = Math.pow(1 - p, 1.6);
      const tone = sq(p * 18, 0.25) * 0.45;
      const noise = (rng() * 2 - 1) * 0.55;
      return (tone + noise) * env * 0.3;
    }),
    attach: synthTone(0.08, (t, p) => {
      const f = p < 0.4 ? 540 : 880;
      return sq(t * f, 0.35) * (1 - p) * 0.32;
    }),
    release: sweep(0.1, 480, 260, 0.24, 0.3),
    wind: synthTone(0.28, (_t, p, rng) => {
      const env = Math.sin(p * Math.PI);
      return (rng() * 2 - 1) * env * 0.14;
    }),
    land: synthTone(0.09, (t, p, rng) => {
      const env = Math.pow(1 - p, 2.0);
      return (tri(t * (140 - p * 80)) * 0.7 + (rng() * 2 - 1) * 0.3) * env * 0.34;
    }),
    coin: synthTone(0.16, (t, p) => {
      const f = p < 0.35 ? 987.77 : 1318.51;
      const env = p < 0.35 ? 1 : Math.pow(1 - (p - 0.35) / 0.65, 1.2);
      return sq(t * f, 0.4) * env * 0.28;
    }),
    hurt: sweep(0.22, 320, 95, 0.35, 0.25),
    win: synthTone(0.55, (t, p) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const idx = Math.min(3, Math.floor(p * 4));
      const local = p * 4 - idx;
      const env = Math.pow(1 - local, 0.9);
      return sq(t * notes[idx], 0.45) * env * 0.28;
    }),
    gameover: synthTone(0.65, (t, p) => {
      const notes = [392.0, 349.23, 311.13, 261.63];
      const idx = Math.min(3, Math.floor(p * 4));
      const local = p * 4 - idx;
      const env = Math.pow(1 - local, 0.8);
      return tri(t * notes[idx]) * env * 0.35;
    }),
    click: synthTone(0.045, (t, p) => sq(t * 720, 0.3) * (1 - p) * 0.25),
  };
}

/** 8-bar looping chiptune city theme (~8.7s seamless loop at 110 BPM). */
function buildCityBgm(): Float32Array {
  const bpm = 110;
  const stepSec = 60 / bpm / 2; // eighth notes (~0.2727s)
  const leadNotes = [
    659.25, 0, 783.99, 880.0, 783.99, 659.25, 587.33, 659.25,
    523.25, 0, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88,
    587.33, 0, 698.46, 783.99, 880.0, 783.99, 698.46, 659.25,
    783.99, 880.0, 987.77, 880.0, 783.99, 659.25, 587.33, 0,
  ];
  const bassNotes = [
    164.81, 164.81, 246.94, 164.81, 196.0, 196.0, 246.94, 196.0,
    130.81, 130.81, 196.0, 130.81, 146.83, 146.83, 196.0, 146.83,
    174.61, 174.61, 220.0, 174.61, 196.0, 196.0, 246.94, 196.0,
    196.0, 196.0, 246.94, 196.0, 146.83, 146.83, 196.0, 164.81,
  ];
  const steps = leadNotes.length;
  const totalSamples = Math.floor(steps * stepSec * SAMPLE_RATE);
  const out = new Float32Array(totalSamples);
  let seed = 9001;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const stepFloat = t / stepSec;
    const idx = Math.min(steps - 1, Math.floor(stepFloat));
    const local = stepFloat - idx;

    const lf = leadNotes[idx];
    const lead = lf > 0 ? sq(t * lf, 0.28) * Math.pow(1 - local, 0.9) * 0.14 : 0;

    const bf = bassNotes[idx];
    const bass = tri(t * bf) * (1 - local * 0.35) * 0.18;

    // Light chiptune hi-hat / snare tick
    const drumEnv = Math.max(0, 1 - local * 6);
    const drum = (idx % 2 === 1 ? (rng() * 2 - 1) * 0.08 : (rng() * 2 - 1) * 0.03) * drumEnv;

    out[i] = lead + bass + drum;
  }
  return out;
}

export function generateAllAudio(outDir: string): string[] {
  const created: string[] = [];
  const sfx = buildSfxMap();
  for (const [name, samples] of Object.entries(sfx)) {
    const p = `${outDir}/${name}.wav`;
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, encodeWav(samples));
    created.push(p);
  }
  const bgmPath = `${outDir}/bgm_city.wav`;
  mkdirSync(dirname(bgmPath), { recursive: true });
  writeFileSync(bgmPath, encodeWav(buildCityBgm()));
  created.push(bgmPath);
  return created;
}
