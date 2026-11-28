/**
 * Authentic 16-bit pixel-art asset generator for Mission 03: SKYLINE CHASE.
 * Theme: High-altitude futuristic city above the clouds.
 * Palette: ice blue skies, reflective blue glass skyscrapers, silver steel panels,
 * white cloud layers, cyan energy drones, and deep navy structural outlines.
 * Zero traditional orange brick buildings.
 */
import { PixelCanvas, CLEAR, hex, mix, dither, packSheet } from '../lib/pixel';

const PAL = {
  navyOutline: hex('#101d36'),
  deepNavy: hex('#1b3054'),
  skyTop: hex('#8ec8f8'),
  skyMid: hex('#bce2ff'),
  skyLow: hex('#e2f4ff'),

  cloudWhite: hex('#ffffff'),
  cloudCream: hex('#e6f2ff'),
  cloudShade: hex('#b8d6f0'),

  farBlue: hex('#7aaad6'),
  farLight: hex('#9cc4ea'),
  farShade: hex('#5b8ab8'),

  midGlass: hex('#437fb5'),
  midGlassLight: hex('#76b3e6'),
  midGlassDark: hex('#275482'),
  midSilver: hex('#90a6be'),

  nearSteel: hex('#2a4468'),
  nearSteelLight: hex('#4e7098'),
  nearCyan: hex('#68ecff'),

  glassLight: hex('#64b2ea'),
  glassMid: hex('#3b86c6'),
  glassDark: hex('#235c94'),
  glassShine: hex('#b8ecff'),

  silverLight: hex('#d2deea'),
  silverMid: hex('#9cb0c4'),
  silverDark: hex('#647890'),
  silverWin: hex('#1a304e'),

  cyanEnergy: hex('#4ef6ff'),
  cyanCore: hex('#d4ffff'),
  amberWarn: hex('#ffc438'),
  redSensor: hex('#ff4858'),
  helipadYellow: hex('#ffd02c'),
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
  return pc.scale(2); // 512x1024
}

function buildCloudFar(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const puffs = [
    { x: 12, y: 170, w: 72, h: 24 },
    { x: 76, y: 184, w: 88, h: 28 },
    { x: 158, y: 164, w: 80, h: 26 },
    { x: 224, y: 180, w: 60, h: 20 },
  ];
  for (const p of puffs) {
    for (let dx = 0; dx < p.w; dx++) {
      const nx = (dx / p.w) * 2 - 1;
      const dome = Math.round(p.h * (1 - nx * nx * 0.85));
      for (let dy = 0; dy < dome; dy++) {
        const px = (p.x + dx) % pc.w;
        pc.set(px, p.y - dy, dy < 4 ? PAL.cloudShade : dy < 9 ? PAL.cloudCream : PAL.cloudWhite);
      }
    }
  }
  pc.rect(0, 184, 256, 72, PAL.cloudCream);
  hl(pc, 0, 184, 256, PAL.cloudWhite);
  return pc.scale(2); // 512x512
}

function buildBgFar(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const towers = [
    { x: 0, w: 30, h: 145 },
    { x: 28, w: 34, h: 192 },
    { x: 60, w: 28, h: 158 },
    { x: 86, w: 40, h: 210 },
    { x: 124, w: 32, h: 166 },
    { x: 154, w: 36, h: 198 },
    { x: 188, w: 34, h: 152 },
    { x: 220, w: 36, h: 184 },
  ];
  for (const t of towers) {
    const y0 = pc.h - t.h;
    pc.rect(t.x, y0, t.w, t.h, PAL.farBlue);
    pc.rect(t.x, y0, 3, t.h, PAL.farLight);
    pc.rect(t.x + t.w - 4, y0, 4, t.h, PAL.farShade);
    hl(pc, t.x, y0, t.w, PAL.farLight);
    vl(pc, t.x + Math.floor(t.w / 2), y0 - 16, 16, PAL.farShade);
  }
  return pc.scale(2); // 512x512
}

function buildBgMid(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const specs = [
    { x: 0, w: 46, h: 190, glass: true },
    { x: 44, w: 42, h: 164, glass: false },
    { x: 84, w: 50, h: 214, glass: true },
    { x: 132, w: 44, h: 176, glass: false },
    { x: 174, w: 48, h: 204, glass: true },
    { x: 220, w: 36, h: 168, glass: false },
  ];
  for (const b of specs) {
    const y0 = pc.h - b.h;
    const base = b.glass ? PAL.midGlass : PAL.midSilver;
    const light = b.glass ? PAL.midGlassLight : PAL.silverLight;
    const dark = b.glass ? PAL.midGlassDark : PAL.silverDark;
    pc.rect(b.x, y0, b.w, b.h, base);
    pc.rect(b.x, y0, 3, b.h, light);
    pc.rect(b.x + b.w - 4, y0, 4, b.h, dark);
    hl(pc, b.x, y0, b.w, light);
    for (let wy = y0 + 8; wy < pc.h - 10; wy += 10) {
      hl(pc, b.x + 5, wy, b.w - 10, dark);
      for (let wx = b.x + 6; wx < b.x + b.w - 7; wx += 8) {
        pc.rect(wx, wy + 2, 5, 6, (wx + wy) % 3 === 0 ? PAL.glassShine : light);
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildBgNear(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const blocks = [
    { x: 0, w: 62, h: 120 },
    { x: 62, w: 58, h: 148 },
    { x: 120, w: 70, h: 112 },
    { x: 190, w: 66, h: 136 },
  ];
  for (const b of blocks) {
    const y0 = pc.h - b.h;
    pc.rect(b.x, y0, b.w, b.h, PAL.nearSteel);
    pc.rect(b.x, y0, b.w, 4, PAL.nearSteelLight);
    vl(pc, b.x + Math.floor(b.w * 0.4), y0 - 20, 20, PAL.nearSteelLight);
    pc.rect(b.x + Math.floor(b.w * 0.4) - 1, y0 - 22, 3, 3, PAL.nearCyan);
    for (let wy = y0 + 12; wy < pc.h - 12; wy += 14) {
      for (let wx = b.x + 8; wx < b.x + b.w - 12; wx += 12) {
        pc.rect(wx, wy, 7, 8, (wx + wy) % 4 === 0 ? PAL.nearCyan : PAL.deepNavy);
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildGlassBuildings(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  // 0: Seamless reflective blue glass wall
  const c0 = new PixelCanvas(32, 32, PAL.glassMid);
  for (let y = 0; y < 32; y += 8) {
    hl(c0, 0, y, 32, PAL.deepNavy);
    hl(c0, 0, y + 1, 32, PAL.glassLight);
  }
  for (let x = 0; x < 32; x += 8) {
    vl(c0, x, 0, 32, PAL.deepNavy);
    c0.line(x + 2, 2, x + 5, 5, PAL.glassShine);
    c0.line(x + 2, 18, x + 5, 21, PAL.glassShine);
  }
  cells.push(c0);

  // 1: Glass curtain wall with bright cyan mullions
  const c1 = c0.clone();
  for (let x = 0; x < 32; x += 16) {
    c1.rect(x, 0, 2, 32, PAL.silverLight);
    c1.rect(x + 6, 3, 7, 10, PAL.glassDark);
    c1.line(x + 7, 4, x + 10, 7, PAL.glassShine);
    c1.rect(x + 6, 19, 7, 10, PAL.glassDark);
  }
  cells.push(c1);

  // 2: Glass roof cap (perfectly flat top)
  const c2 = c0.clone();
  c2.rect(0, 0, 32, 4, PAL.silverLight);
  hl(c2, 0, 0, 32, PAL.navyOutline);
  c2.rect(0, 4, 32, 3, PAL.deepNavy);
  hl(c2, 0, 5, 32, PAL.nearCyan);
  cells.push(c2);

  // 3: Steel-framed glass corner left
  const c3 = c0.clone();
  c3.rect(0, 0, 2, 32, PAL.navyOutline);
  c3.rect(2, 0, 4, 32, PAL.silverLight);
  vl(c3, 6, 0, 32, PAL.deepNavy);
  cells.push(c3);

  // 4: Steel-framed glass corner right
  const c4 = c0.clone();
  c4.rect(26, 0, 4, 32, PAL.silverDark);
  c4.rect(30, 0, 2, 32, PAL.navyOutline);
  vl(c4, 25, 0, 32, PAL.deepNavy);
  cells.push(c4);

  // 5: Glass roof parapet left
  const c5 = c2.clone();
  c5.rect(0, 0, 2, 32, PAL.navyOutline);
  c5.rect(2, 4, 4, 28, PAL.silverLight);
  cells.push(c5);

  // 6: Glass roof parapet right
  const c6 = c2.clone();
  c6.rect(26, 4, 4, 28, PAL.silverDark);
  c6.rect(30, 0, 2, 32, PAL.navyOutline);
  cells.push(c6);

  // 7: Horizontal skybridge / observation band
  const c7 = c0.clone();
  c7.rect(0, 6, 32, 20, PAL.glassDark);
  hl(c7, 0, 6, 32, PAL.silverLight);
  hl(c7, 0, 25, 32, PAL.silverDark);
  for (let x = 2; x < 30; x += 6) {
    c7.rect(x, 9, 4, 13, PAL.glassShine);
  }
  cells.push(c7);

  return packRow(cells.map((c) => c.scale(2))); // 512x64
}

function buildSilverBuildings(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  // 0: Seamless silver steel panel facade
  const c0 = new PixelCanvas(32, 32, PAL.silverMid);
  for (let y = 0; y < 32; y += 8) {
    hl(c0, 0, y, 32, PAL.silverDark);
    hl(c0, 0, y + 1, 32, PAL.silverLight);
  }
  for (let x = 0; x < 32; x += 16) {
    vl(c0, x, 0, 32, PAL.deepNavy);
    c0.set(x + 2, 3, PAL.silverLight);
    c0.set(x + 13, 3, PAL.silverDark);
  }
  cells.push(c0);

  // 1: Silver panels with dark recessed windows
  const c1 = c0.clone();
  for (let wy = 4; wy < 28; wy += 14) {
    for (let wx = 3; wx < 28; wx += 14) {
      c1.rect(wx, wy, 11, 9, PAL.silverWin);
      c1.frame(wx, wy, 11, 9, PAL.navyOutline);
      c1.line(wx + 2, wy + 2, wx + 4, wy + 6, PAL.glassLight);
    }
  }
  cells.push(c1);

  // 2: Silver rooftop cap (flat collision top!)
  const c2 = c0.clone();
  c2.rect(0, 0, 32, 4, PAL.silverLight);
  hl(c2, 0, 0, 32, PAL.navyOutline);
  c2.rect(0, 4, 32, 3, PAL.deepNavy);
  cells.push(c2);

  // 3: Left edge
  const c3 = c0.clone();
  c3.rect(0, 0, 2, 32, PAL.navyOutline);
  c3.rect(2, 0, 3, 32, PAL.silverLight);
  cells.push(c3);

  // 4: Right edge
  const c4 = c0.clone();
  c4.rect(27, 0, 3, 32, PAL.silverDark);
  c4.rect(30, 0, 2, 32, PAL.navyOutline);
  cells.push(c4);

  // 5: Vent / structural truss band
  const c5 = c0.clone();
  c5.rect(3, 8, 26, 16, PAL.deepNavy);
  for (let x = 4; x < 28; x += 6) {
    c5.line(x, 8, x + 5, 23, PAL.silverDark);
    c5.line(x + 5, 8, x, 23, PAL.silverMid);
  }
  cells.push(c5);

  // 6: Cyan beacon trim panel
  const c6 = c1.clone();
  hl(c6, 0, 15, 32, PAL.nearCyan);
  cells.push(c6);

  // 7: Top corner cap
  const c7 = c2.clone();
  c7.rect(0, 0, 2, 32, PAL.navyOutline);
  cells.push(c7);

  return packRow(cells.map((c) => c.scale(2))); // 512x64
}

function buildHelipad(): PixelCanvas {
  // 128x32 logical -> 256x64, flat top surface across y=8
  const pc = new PixelCanvas(128, 32, CLEAR);
  // Steel support struts underneath
  for (const sx of [16, 48, 80, 112]) {
    pc.rect(sx - 3, 16, 6, 16, PAL.silverDark);
    pc.line(sx, 16, sx + 10, 31, PAL.deepNavy);
  }
  // Main flat deck
  pc.rect(4, 8, 120, 8, PAL.silverMid);
  pc.frame(4, 8, 120, 8, PAL.navyOutline);
  hl(pc, 5, 9, 118, PAL.silverLight);
  // Yellow hazard markings & edge beacons
  for (let x = 14; x < 114; x += 16) {
    pc.rect(x, 11, 8, 3, PAL.helipadYellow);
  }
  pc.rect(6, 5, 4, 3, PAL.cyanEnergy);
  pc.rect(118, 5, 4, 3, PAL.cyanEnergy);
  return pc.scale(2);
}

function buildAntennaPack(): PixelCanvas {
  // 4 cells of 32x48 logical -> 4x 64x96 (256x96)
  const cells: PixelCanvas[] = [];

  // 0: Tall communication spire
  const a0 = new PixelCanvas(32, 48, CLEAR);
  a0.rect(12, 34, 8, 14, PAL.silverDark);
  a0.frame(12, 34, 8, 14, PAL.navyOutline);
  a0.rect(14, 12, 4, 22, PAL.silverMid);
  vl(a0, 15, 2, 10, PAL.silverLight);
  a0.rect(14, 1, 4, 3, PAL.cyanEnergy);
  hl(a0, 8, 18, 16, PAL.silverLight);
  hl(a0, 10, 26, 12, PAL.silverLight);
  cells.push(a0);

  // 1: Satellite dish
  const a1 = new PixelCanvas(32, 48, CLEAR);
  a1.rect(13, 30, 6, 18, PAL.silverDark);
  a1.disc(16, 18, 10, PAL.silverLight);
  a1.disc(18, 16, 8, PAL.silverMid);
  a1.line(16, 18, 26, 8, PAL.navyOutline);
  a1.rect(25, 7, 3, 3, PAL.cyanEnergy);
  cells.push(a1);

  // 2: Lightning rod tower
  const a2 = new PixelCanvas(32, 48, CLEAR);
  a2.line(10, 47, 15, 10, PAL.silverMid);
  a2.line(22, 47, 17, 10, PAL.silverDark);
  for (let y = 18; y < 44; y += 8) hl(a2, 11, y, 10, PAL.silverLight);
  vl(a2, 16, 1, 10, PAL.silverLight);
  a2.rect(15, 0, 3, 3, PAL.amberWarn);
  cells.push(a2);

  // 3: Narrow rooftop anchor pylon
  const a3 = new PixelCanvas(32, 48, CLEAR);
  a3.rect(10, 16, 12, 32, PAL.deepNavy);
  a3.frame(10, 16, 12, 32, PAL.navyOutline);
  a3.rect(12, 18, 8, 28, PAL.silverMid);
  a3.disc(16, 12, 5, PAL.silverLight);
  a3.disc(16, 12, 2, PAL.cyanEnergy);
  cells.push(a3);

  return packRow(cells.map((c) => c.scale(2))); // 256x96
}

function drawDroneBase(c: PixelCanvas, yOff: number, eyeCol: number, glowCol: number): void {
  // Compact futuristic hovering drone (32x32 logical)
  c.rect(7, 11 + yOff, 18, 10, PAL.silverMid);
  c.frame(7, 11 + yOff, 18, 10, PAL.navyOutline);
  c.rect(9, 12 + yOff, 14, 3, PAL.silverLight);
  // Side thrusters
  c.rect(3, 13 + yOff, 4, 6, PAL.deepNavy);
  c.rect(25, 13 + yOff, 4, 6, PAL.deepNavy);
  c.rect(4, 19 + yOff, 2, 2, glowCol);
  c.rect(26, 19 + yOff, 2, 2, glowCol);
  // Sensor visor
  c.rect(10, 15 + yOff, 10, 4, PAL.navyOutline);
  c.rect(11, 16 + yOff, 4, 2, eyeCol);
  // Top fin
  hl(c, 12, 9 + yOff, 8, PAL.silverDark);
}

function buildDroneIdle(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  const offsets = [0, -1, -2, -1, 0, 1];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    drawDroneBase(c, offsets[f], PAL.cyanEnergy, PAL.cyanCore);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildDroneAttack(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    const warn = f < 3 ? PAL.amberWarn : PAL.redSensor;
    drawDroneBase(c, f % 2 === 0 ? -1 : 0, warn, PAL.cyanEnergy);
    // Charging muzzle glow on front-left
    const r = f < 2 ? 2 : f < 4 ? 3 : 4;
    c.disc(6, 17, r, PAL.cyanEnergy);
    if (f >= 3) c.disc(6, 17, 2, PAL.cyanCore);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildDroneProjectile(): PixelCanvas {
  const pc = new PixelCanvas(16, 16, CLEAR);
  pc.disc(8, 8, 5, PAL.cyanEnergy);
  pc.disc(8, 8, 3, PAL.cyanCore);
  return pc.scale(2); // 32x32
}

function buildWindEffect(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(32, 16, CLEAR);
    const shift = f * 7;
    hl(c, (2 + shift) % 24, 4, 8, PAL.cloudWhite);
    hl(c, (10 + shift) % 22, 9, 10, PAL.cloudCream);
    hl(c, (5 + shift) % 25, 13, 6, PAL.cyanCore);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x32
}

function buildRooftopPlatforms(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  // 0: Narrow steel maintenance ledge
  const p0 = new PixelCanvas(32, 16, CLEAR);
  p0.rect(0, 4, 32, 5, PAL.silverMid);
  p0.frame(0, 4, 32, 5, PAL.navyOutline);
  hl(p0, 1, 5, 30, PAL.silverLight);
  p0.line(4, 9, 10, 15, PAL.deepNavy);
  p0.line(28, 9, 22, 15, PAL.deepNavy);
  cells.push(p0);

  // 1: Suspended glass skybridge
  const p1 = new PixelCanvas(32, 16, CLEAR);
  p1.rect(0, 5, 32, 5, PAL.glassLight);
  p1.frame(0, 5, 32, 5, PAL.navyOutline);
  hl(p1, 1, 6, 30, PAL.glassShine);
  hl(p1, 0, 2, 32, PAL.silverMid);
  for (let x = 2; x < 32; x += 8) vl(p1, x, 2, 3, PAL.silverDark);
  cells.push(p1);

  // 2: Hazard-trimmed narrow catwalk
  const p2 = p0.clone();
  for (let x = 2; x < 30; x += 6) p2.rect(x, 6, 3, 2, PAL.helipadYellow);
  cells.push(p2);

  // 3: Anchor beam platform
  const p3 = new PixelCanvas(32, 16, CLEAR);
  p3.rect(0, 4, 32, 6, PAL.deepNavy);
  hl(p3, 0, 4, 32, PAL.nearCyan);
  p3.rect(13, 10, 6, 6, PAL.silverDark);
  cells.push(p3);

  return packRow(cells.map((c) => c.scale(2))); // 256x32
}

function buildCloudNear(): PixelCanvas {
  const pc = new PixelCanvas(256, 128, CLEAR);
  const clusters = [
    { x: 20, y: 98, w: 96, h: 36 },
    { x: 130, y: 106, w: 110, h: 40 },
  ];
  for (const cl of clusters) {
    for (let dx = 0; dx < cl.w; dx++) {
      const nx = (dx / cl.w) * 2 - 1;
      const dome = Math.round(cl.h * (1 - nx * nx * 0.85));
      for (let dy = 0; dy < dome; dy++) {
        const px = (cl.x + dx) % pc.w;
        pc.set(px, cl.y - dy, dy < 5 ? PAL.cloudShade : dy < 12 ? PAL.cloudCream : PAL.cloudWhite);
      }
    }
  }
  return pc.scale(2); // 512x256
}

function drawHeroScaleRef(pc: PixelCanvas, x: number, y: number): void {
  const red = hex('#e22d2d');
  const blue = hex('#244ed0');
  pc.rect(x - 4, y - 8, 8, 7, red);
  pc.rect(x - 4, y - 1, 7, 7, blue);
  pc.rect(x - 2, y - 1, 4, 6, red);
  pc.set(x + 2, y - 6, PAL.cloudWhite);
  pc.line(x + 3, y - 7, x + 36, y - 42, PAL.cloudWhite);
}

function buildConceptPortrait(): PixelCanvas {
  const pc = new PixelCanvas(270, 480);
  const sky = buildSky();
  for (let y = 0; y < 480; y++) {
    for (let x = 0; x < 270; x++) {
      pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 2)));
    }
  }
  // Distant towers
  pc.rect(68, 140, 44, 280, PAL.farBlue);
  pc.rect(136, 110, 52, 310, PAL.midGlass);
  // Glass & silver foreground towers
  pc.rect(0, 175, 76, 290, PAL.glassMid);
  for (let y = 185; y < 450; y += 16) hl(pc, 4, y, 68, PAL.glassShine);
  pc.rect(198, 150, 72, 315, PAL.silverMid);
  for (let y = 165; y < 440; y += 20) pc.rect(208, y, 22, 12, PAL.silverWin);
  // Clouds below
  pc.rect(0, 420, 270, 60, PAL.cloudWhite);
  pc.disc(60, 420, 32, PAL.cloudWhite);
  pc.disc(160, 426, 36, PAL.cloudCream);
  pc.disc(230, 418, 28, PAL.cloudWhite);
  // Hero & flying drone
  drawHeroScaleRef(pc, 122, 236);
  pc.rect(162, 184, 16, 10, PAL.silverDark);
  pc.rect(164, 187, 5, 3, PAL.cyanEnergy);
  return pc.scale(4); // 1080x1920
}

function buildPreview(): PixelCanvas {
  const pc = new PixelCanvas(320, 180);
  const sky = buildSky();
  for (let y = 0; y < 180; y++) {
    for (let x = 0; x < 320; x++) {
      pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 4)));
    }
  }
  pc.rect(80, 40, 44, 120, PAL.farBlue);
  pc.rect(146, 26, 50, 134, PAL.midGlass);
  pc.rect(210, 48, 38, 112, PAL.midSilver);
  pc.rect(0, 34, 62, 146, PAL.glassMid);
  for (let y = 44; y < 168; y += 14) hl(pc, 4, y, 52, PAL.glassShine);
  pc.rect(254, 24, 66, 156, PAL.silverMid);
  for (let y = 36; y < 164; y += 18) pc.rect(264, y, 20, 10, PAL.silverWin);
  pc.rect(0, 150, 320, 30, PAL.cloudWhite);
  drawHeroScaleRef(pc, 156, 84);
  return pc.scale(4); // 1280x720
}

export function buildMission03Assets(): Record<string, PixelCanvas> {
  return {
    concept_portrait: buildConceptPortrait(),
    preview: buildPreview(),
    sky: buildSky(),
    cloud_far: buildCloudFar(),
    bg_far: buildBgFar(),
    bg_mid: buildBgMid(),
    bg_near: buildBgNear(),
    glass_buildings: buildGlassBuildings(),
    silver_buildings: buildSilverBuildings(),
    helipad: buildHelipad(),
    antenna_pack: buildAntennaPack(),
    drone_idle: buildDroneIdle(),
    drone_attack: buildDroneAttack(),
    drone_projectile: buildDroneProjectile(),
    wind_effect: buildWindEffect(),
    rooftop_platforms: buildRooftopPlatforms(),
    cloud_near: buildCloudNear(),
  };
}
