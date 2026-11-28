/**
 * Authentic 16-bit pixel-art asset generator for Mission 06: MIDNIGHT CITY.
 * Theme: Mysterious metropolitan city at midnight with restrained cyan & magenta neon.
 * Palette: deep navy skies, dark purple buildings, warm lit windows, cyan/magenta neon.
 */
import { PixelCanvas, CLEAR, hex, mix, dither, makeRng, packSheet } from '../lib/pixel';

const PAL = {
  outline: hex('#0b0b1a'),
  skyTop: hex('#0d122c'),
  skyMid: hex('#161c42'),
  skyLow: hex('#222658'),
  star: hex('#dce8ff'),

  moonLight: hex('#f6f8ff'),
  moonMid: hex('#cfdcf2'),
  moonDark: hex('#9cb0d4'),

  farNavy: hex('#151d3d'),
  midPurple: hex('#28224c'),
  midPurpleLight: hex('#3b326a'),
  nearDark: hex('#1d1738'),

  brickLight: hex('#4a386c'),
  brickMid: hex('#382856'),
  brickDark: hex('#261a3e'),
  brickMortar: hex('#181028'),

  glassDark: hex('#182442'),
  glassMid: hex('#243862'),
  winWarm: hex('#ffd464'),

  neonCyan: hex('#38f2ff'),
  neonPink: hex('#ff4cb8'),
  neonAmber: hex('#ffb838'),
  redAlert: hex('#ff384c'),

  metalLight: hex('#7a84a2'),
  metalMid: hex('#4e5672'),
  metalDark: hex('#2b3044'),
};

function hl(pc: PixelCanvas, x: number, y: number, w: number, c: number): void {
  if (w > 0) pc.hline(x, x + w - 1, y, c);
}

function vl(pc: PixelCanvas, x: number, y: number, h: number, c: number): void {
  if (h > 0) pc.vline(x, y, y + h - 1, c);
}

function packRow(frames: PixelCanvas[]): PixelCanvas {
  return packSheet(frames, frames.length);
}

function buildSky(): PixelCanvas {
  const pc = new PixelCanvas(256, 512);
  const rng = makeRng(606);
  for (let y = 0; y < pc.h; y++) {
    const t = y / (pc.h - 1);
    const base = t < 0.5 ? mix(PAL.skyTop, PAL.skyMid, t * 2) : mix(PAL.skyMid, PAL.skyLow, (t - 0.5) * 2);
    const band =
      t < 0.5
        ? mix(PAL.skyTop, PAL.skyMid, Math.min(1, t * 2 + 0.08))
        : mix(PAL.skyMid, PAL.skyLow, Math.min(1, (t - 0.5) * 2 + 0.08));
    for (let x = 0; x < pc.w; x++) {
      pc.set(x, y, dither(x, y, (y % 16) / 16) ? band : base);
    }
  }
  for (let i = 0; i < 64; i++) {
    pc.set(Math.floor(rng() * 256), Math.floor(rng() * 320), PAL.star);
  }
  return pc.scale(2); // 512x1024
}

function buildMoon(): PixelCanvas {
  const pc = new PixelCanvas(64, 64, CLEAR);
  pc.disc(32, 32, 24, PAL.moonMid);
  pc.disc(29, 29, 20, PAL.moonLight);
  pc.disc(38, 24, 5, PAL.moonDark);
  pc.disc(24, 38, 4, PAL.moonDark);
  pc.disc(35, 42, 3, PAL.moonDark);
  return pc.scale(2); // 128x128
}

function buildBgFar(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const towers = [
    { x: 0, w: 34, h: 132 },
    { x: 34, w: 30, h: 170 },
    { x: 64, w: 40, h: 144 },
    { x: 104, w: 36, h: 192 },
    { x: 140, w: 38, h: 152 },
    { x: 178, w: 36, h: 178 },
    { x: 214, w: 42, h: 140 },
  ];
  for (const t of towers) {
    pc.rect(t.x, pc.h - t.h, t.w, t.h, PAL.farNavy);
    hl(pc, t.x, pc.h - t.h, t.w, PAL.midPurpleLight);
  }
  return pc.scale(2); // 512x512
}

function buildBgMid(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const specs = [
    { x: 0, w: 46, h: 184 },
    { x: 46, w: 44, h: 156 },
    { x: 90, w: 52, h: 204 },
    { x: 142, w: 42, h: 168 },
    { x: 184, w: 44, h: 190 },
    { x: 228, w: 28, h: 158 },
  ];
  for (const b of specs) {
    const y0 = pc.h - b.h;
    pc.rect(b.x, y0, b.w, b.h, PAL.midPurple);
    pc.rect(b.x, y0, 3, b.h, PAL.midPurpleLight);
    for (let wy = y0 + 10; wy < pc.h - 10; wy += 12) {
      for (let wx = b.x + 7; wx < b.x + b.w - 8; wx += 9) {
        if ((wx + wy) % 5 === 0) pc.rect(wx, wy, 4, 6, PAL.winWarm);
        else if ((wx + wy) % 7 === 0) pc.rect(wx, wy, 4, 6, PAL.neonCyan);
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildBgNear(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const blocks = [
    { x: 0, w: 66, h: 112 },
    { x: 66, w: 58, h: 130 },
    { x: 124, w: 68, h: 102 },
    { x: 192, w: 64, h: 122 },
  ];
  for (const b of blocks) {
    const y0 = pc.h - b.h;
    pc.rect(b.x, y0, b.w, b.h, PAL.nearDark);
    hl(pc, b.x, y0, b.w, PAL.neonCyan);
    pc.rect(b.x + 14, y0 - 12, 16, 12, PAL.metalDark);
    pc.rect(b.x + 18, y0 - 14, 4, 2, PAL.redAlert);
  }
  return pc.scale(2); // 512x512
}

function buildDarkBrickTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 8; i++) {
    const c = new PixelCanvas(32, 32, PAL.brickMortar);
    for (let row = 0; row < 8; row++) {
      const off = (row & 1) * 4;
      for (let col = 0; col < 5; col++) {
        c.rect((col * 8 + off) % 32, row * 4, 7, 3, (row + col) % 3 === 0 ? PAL.brickLight : PAL.brickMid);
      }
    }
    if (i === 1 || i === 4) {
      for (const wx of [4, 18]) {
        c.rect(wx, 4, 10, 11, PAL.outline);
        c.rect(wx + 1, 5, 8, 9, i === 1 ? PAL.winWarm : PAL.glassDark);
        c.rect(wx, 18, 10, 11, PAL.outline);
        c.rect(wx + 1, 19, 8, 9, PAL.glassDark);
      }
    }
    if (i === 2 || i === 7) {
      c.rect(0, 0, 32, 4, PAL.metalLight);
      hl(c, 0, 0, 32, PAL.outline);
      hl(c, 0, 3, 32, PAL.neonCyan);
    }
    if (i === 5) c.rect(0, 0, 3, 32, PAL.outline);
    if (i === 6) c.rect(29, 0, 3, 32, PAL.outline);
    cells.push(c.scale(2));
  }
  return packRow(cells); // 512x64
}

function buildNeonGlassTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 8; i++) {
    const c = new PixelCanvas(32, 32, PAL.glassDark);
    for (let y = 0; y < 32; y += 8) hl(c, 0, y, 32, PAL.outline);
    for (let x = 0; x < 32; x += 8) {
      vl(c, x, 0, 32, PAL.outline);
      c.rect(x + 2, 2, 4, 4, (i + x) % 3 === 0 ? PAL.neonCyan : PAL.glassMid);
    }
    if (i === 2) hl(c, 0, 0, 32, PAL.neonCyan);
    if (i === 3) hl(c, 0, 15, 32, PAL.neonPink);
    cells.push(c.scale(2));
  }
  return packRow(cells); // 512x64
}

function buildNeonSigns(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  const colors = [PAL.neonCyan, PAL.neonPink, PAL.neonAmber, PAL.neonCyan];
  for (let i = 0; i < 4; i++) {
    const c = new PixelCanvas(32, 24, CLEAR);
    c.rect(2, 3, 28, 18, PAL.metalDark);
    c.frame(2, 3, 28, 18, colors[i]);
    c.rect(6, 7, 10, 4, colors[(i + 1) % 4]);
    c.rect(6, 13, 20, 3, colors[i]);
    c.disc(22, 9, 3, colors[i]);
    cells.push(c.scale(2));
  }
  return packRow(cells); // 256x48
}

function buildSecurityCamera(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Wall mount base
  const b = new PixelCanvas(32, 24, CLEAR);
  b.rect(4, 6, 8, 12, PAL.metalMid);
  b.frame(4, 6, 8, 12, PAL.outline);
  b.rect(12, 10, 6, 4, PAL.metalLight);
  cells.push(b);
  // 1: Rotating camera head
  const h = new PixelCanvas(32, 24, CLEAR);
  h.rect(8, 8, 16, 8, PAL.metalLight);
  h.frame(8, 8, 16, 8, PAL.outline);
  h.rect(22, 10, 3, 4, PAL.redAlert);
  cells.push(h);
  return packRow(cells.map((c) => c.scale(2))); // 128x48
}

function buildSearchlight(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Base
  const b = new PixelCanvas(32, 32, CLEAR);
  b.rect(8, 20, 16, 12, PAL.metalDark);
  b.frame(8, 20, 16, 12, PAL.outline);
  b.rect(13, 14, 6, 6, PAL.metalMid);
  cells.push(b);
  // 1: Head
  const h = new PixelCanvas(32, 32, CLEAR);
  h.rect(10, 8, 12, 12, PAL.metalLight);
  h.frame(10, 8, 12, 12, PAL.outline);
  h.rect(12, 6, 8, 3, PAL.neonCyan);
  cells.push(h);
  return packRow(cells.map((c) => c.scale(2))); // 128x64
}

function buildLaserEmitter(): PixelCanvas {
  const pc = new PixelCanvas(32, 24, CLEAR);
  pc.rect(4, 6, 12, 12, PAL.metalMid);
  pc.frame(4, 6, 12, 12, PAL.outline);
  pc.rect(16, 9, 6, 6, PAL.metalDark);
  pc.rect(20, 10, 4, 4, PAL.redAlert);
  return pc.scale(2); // 64x48
}

function buildAlarmUnit(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(16, 16, CLEAR);
    c.rect(4, 8, 8, 8, PAL.metalDark);
    c.disc(8, 6, 4, f % 2 === 0 ? PAL.redAlert : PAL.neonAmber);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 128x32
}

function buildPatrolDrone(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  const offs = [0, -1, -2, -1, 0, 1];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    const y = offs[f];
    c.rect(7, 11 + y, 18, 10, PAL.midPurpleLight);
    c.frame(7, 11 + y, 18, 10, PAL.outline);
    c.rect(10, 15 + y, 10, 4, PAL.outline);
    c.rect(11, 16 + y, 4, 2, PAL.redAlert);
    c.rect(3, 13 + y, 4, 6, PAL.metalDark);
    c.rect(25, 13 + y, 4, 6, PAL.metalDark);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildSecurityGate(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Closed laser/bar gate
  const g0 = new PixelCanvas(32, 48, CLEAR);
  g0.rect(4, 0, 24, 6, PAL.metalDark);
  vl(g0, 6, 6, 42, PAL.metalMid);
  vl(g0, 25, 6, 42, PAL.metalMid);
  for (let y = 10; y < 44; y += 8) hl(g0, 8, y, 16, PAL.redAlert);
  cells.push(g0);
  // 1: Open gate
  const g1 = new PixelCanvas(32, 48, CLEAR);
  g1.rect(4, 0, 24, 6, PAL.metalDark);
  vl(g1, 6, 6, 42, PAL.metalMid);
  vl(g1, 25, 6, 42, PAL.metalMid);
  g1.rect(12, 2, 8, 2, PAL.neonCyan);
  cells.push(g1);
  return packRow(cells.map((c) => c.scale(2))); // 128x96
}

function buildStealthProps(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 6; i++) {
    const c = new PixelCanvas(24, 24, CLEAR);
    if (i < 2) {
      // Vent / hiding crate
      c.rect(3, 10, 18, 14, PAL.metalMid);
      c.frame(3, 10, 18, 14, PAL.outline);
      hl(c, 5, 13, 14, PAL.metalLight);
    } else if (i < 4) {
      // Antenna
      vl(c, 12, 3, 21, PAL.metalLight);
      c.rect(10, 2, 4, 3, PAL.neonCyan);
    } else {
      // Maintenance ledge
      c.rect(2, 6, 20, 5, PAL.metalMid);
      c.frame(2, 6, 20, 5, PAL.outline);
      hl(c, 3, 7, 18, PAL.neonCyan);
    }
    cells.push(c.scale(2));
  }
  return packRow(cells); // 288x48
}

function buildDetectionEffect(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Amber warning '!'
  const d0 = new PixelCanvas(16, 16, CLEAR);
  d0.rect(6, 2, 4, 7, PAL.neonAmber);
  d0.rect(6, 11, 4, 3, PAL.neonAmber);
  cells.push(d0);
  // 1: Red alert '!'
  const d1 = new PixelCanvas(16, 16, CLEAR);
  d1.rect(6, 2, 4, 7, PAL.redAlert);
  d1.rect(6, 11, 4, 3, PAL.redAlert);
  cells.push(d1);
  return packRow(cells.map((c) => c.scale(2))); // 64x32
}

function buildConceptPortrait(): PixelCanvas {
  const pc = new PixelCanvas(270, 480);
  const sky = buildSky();
  for (let y = 0; y < 480; y++) {
    for (let x = 0; x < 270; x++) pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 2)));
  }
  pc.disc(205, 76, 26, PAL.moonLight);
  pc.rect(66, 190, 46, 290, PAL.farNavy);
  pc.rect(144, 160, 54, 320, PAL.midPurple);
  pc.rect(0, 260, 96, 220, PAL.brickMid);
  hl(pc, 0, 260, 96, PAL.neonCyan);
  pc.rect(180, 240, 90, 240, PAL.glassDark);
  hl(pc, 180, 240, 90, PAL.neonPink);
  pc.rect(40, 244, 8, 8, hex('#e22d2d'));
  pc.rect(40, 252, 7, 7, hex('#244ed0'));
  return pc.scale(4); // 1080x1920
}

function buildPreview(): PixelCanvas {
  const pc = new PixelCanvas(320, 180);
  const sky = buildSky();
  for (let y = 0; y < 180; y++) {
    for (let x = 0; x < 320; x++) pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 4)));
  }
  pc.disc(250, 40, 18, PAL.moonLight);
  pc.rect(72, 44, 48, 136, PAL.farNavy);
  pc.rect(146, 30, 56, 150, PAL.midPurple);
  pc.rect(0, 76, 90, 104, PAL.brickMid);
  hl(pc, 0, 76, 90, PAL.neonCyan);
  pc.rect(236, 56, 84, 124, PAL.glassDark);
  hl(pc, 236, 56, 84, PAL.neonPink);
  pc.rect(62, 62, 8, 8, hex('#e22d2d'));
  pc.rect(62, 70, 7, 7, hex('#244ed0'));
  return pc.scale(4); // 1280x720
}

export function buildMission06Assets(): Record<string, PixelCanvas> {
  return {
    concept_portrait: buildConceptPortrait(),
    preview: buildPreview(),
    sky: buildSky(),
    moon: buildMoon(),
    bg_far: buildBgFar(),
    bg_mid: buildBgMid(),
    bg_near: buildBgNear(),
    dark_brick_tiles: buildDarkBrickTiles(),
    neon_glass_tiles: buildNeonGlassTiles(),
    neon_signs: buildNeonSigns(),
    security_camera: buildSecurityCamera(),
    searchlight: buildSearchlight(),
    laser_emitter: buildLaserEmitter(),
    alarm_unit: buildAlarmUnit(),
    patrol_drone: buildPatrolDrone(),
    security_gate: buildSecurityGate(),
    stealth_props: buildStealthProps(),
    detection_effect: buildDetectionEffect(),
  };
}
