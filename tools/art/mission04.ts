/**
 * Authentic 16-bit pixel-art asset generator for Mission 04: CONSTRUCTION ZONE.
 * Theme: Active construction district during golden-hour sunset.
 * Palette: warm peach skies, orange sunlight, construction yellow cranes,
 * rusted steel beams, unfinished concrete, and dark structural shadows.
 */
import { PixelCanvas, CLEAR, hex, mix, dither, makeRng, packSheet } from '../lib/pixel';

const PAL = {
  outline: hex('#1e1414'),
  shadow: hex('#342422'),
  skyTop: hex('#f08248'),
  skyMid: hex('#f8ae68'),
  skyLow: hex('#ffdbb0'),

  farSil: hex('#9e6850'),
  farLight: hex('#be8464'),
  midCrane: hex('#c47c34'),
  midConcrete: hex('#7e6058'),
  midDark: hex('#563e3a'),
  nearSteel: hex('#422c28'),
  nearHighlight: hex('#764e44'),

  yellowLight: hex('#ffe048'),
  yellowMid: hex('#f2b418'),
  yellowDark: hex('#b87c0c'),

  rustLight: hex('#c85a32'),
  rustMid: hex('#9e3e22'),
  rustDark: hex('#6c2614'),

  steelLight: hex('#8e96a2'),
  steelMid: hex('#5e6674'),
  steelDark: hex('#383e48'),

  concLight: hex('#c4c2be'),
  concMid: hex('#989692'),
  concDark: hex('#686664'),

  hazardOrange: hex('#ff6820'),
  white: hex('#f6f4ee'),
  dustLight: hex('#f2d8b4'),
  dustMid: hex('#c8a882'),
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

function buildBgFar(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const towers = [
    { x: 0, w: 34, h: 128 },
    { x: 34, w: 32, h: 162 },
    { x: 66, w: 40, h: 118 },
    { x: 106, w: 36, h: 184 },
    { x: 142, w: 38, h: 142 },
    { x: 180, w: 34, h: 170 },
    { x: 214, w: 42, h: 130 },
  ];
  for (const t of towers) {
    const y0 = pc.h - t.h;
    pc.rect(t.x, y0, t.w, t.h, PAL.farSil);
    pc.rect(t.x, y0, 3, t.h, PAL.farLight);
    // Unfinished rebar sticks at top
    for (let rx = t.x + 4; rx < t.x + t.w - 4; rx += 6) {
      vl(pc, rx, y0 - 8, 8, PAL.farSil);
    }
  }
  return pc.scale(2); // 512x512
}

function buildBgMid(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const towers = [
    { x: 4, w: 44, h: 164 },
    { x: 76, w: 50, h: 188 },
    { x: 160, w: 46, h: 152 },
    { x: 214, w: 38, h: 176 },
  ];
  for (const b of towers) {
    const y0 = pc.h - b.h;
    pc.rect(b.x, y0, b.w, b.h, PAL.midConcrete);
    pc.rect(b.x + b.w - 5, y0, 5, b.h, PAL.midDark);
    for (let wy = y0 + 12; wy < pc.h - 14; wy += 16) {
      pc.rect(b.x + 6, wy, b.w - 14, 8, PAL.skyMid);
    }
  }
  // Distant cranes
  for (const cx of [54, 146]) {
    vl(pc, cx, 36, 220, PAL.midCrane);
    vl(pc, cx + 4, 36, 220, PAL.midCrane);
    hl(pc, cx - 22, 46, 70, PAL.midCrane);
    pc.line(cx + 2, 36, cx + 38, 46, PAL.midCrane);
  }
  return pc.scale(2); // 512x512
}

function buildBgNear(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const blocks = [
    { x: 0, w: 68, h: 112 },
    { x: 68, w: 60, h: 92 },
    { x: 128, w: 64, h: 126 },
    { x: 192, w: 64, h: 102 },
  ];
  for (const b of blocks) {
    const y0 = pc.h - b.h;
    pc.rect(b.x, y0, b.w, b.h, PAL.nearSteel);
    hl(pc, b.x, y0, b.w, PAL.nearHighlight);
    for (let sy = y0 + 14; sy < pc.h - 10; sy += 20) {
      hl(pc, b.x + 6, sy, b.w - 12, PAL.nearHighlight);
      pc.line(b.x + 6, sy, b.x + b.w - 8, sy + 18, PAL.shadow);
    }
  }
  return pc.scale(2); // 512x512
}

function buildSteelTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  // 0: Horizontal girder beam
  const s0 = new PixelCanvas(32, 32, CLEAR);
  s0.rect(0, 6, 32, 4, PAL.rustLight);
  s0.rect(0, 10, 32, 12, PAL.rustDark);
  s0.rect(0, 22, 32, 4, PAL.rustMid);
  hl(s0, 0, 6, 32, PAL.outline);
  hl(s0, 0, 25, 32, PAL.outline);
  for (let x = 2; x < 32; x += 8) {
    s0.rect(x, 12, 3, 8, PAL.steelMid);
  }
  cells.push(s0);

  // 1: Vertical column
  const s1 = new PixelCanvas(32, 32, CLEAR);
  s1.rect(8, 0, 4, 32, PAL.rustLight);
  s1.rect(12, 0, 8, 32, PAL.rustDark);
  s1.rect(20, 0, 4, 32, PAL.rustMid);
  vl(s1, 8, 0, 32, PAL.outline);
  vl(s1, 23, 0, 32, PAL.outline);
  cells.push(s1);

  // 2: Diagonal cross-brace bay
  const s2 = new PixelCanvas(32, 32, CLEAR);
  s2.line(2, 2, 29, 29, PAL.rustMid);
  s2.line(3, 2, 30, 29, PAL.rustLight);
  s2.line(29, 2, 2, 29, PAL.rustMid);
  s2.frame(0, 0, 32, 32, PAL.rustDark);
  cells.push(s2);

  // 3: Steel joint hub
  const s3 = s0.clone();
  s3.rect(6, 0, 20, 32, PAL.rustMid);
  s3.frame(6, 0, 20, 32, PAL.outline);
  for (const [rx, ry] of [
    [9, 4],
    [20, 4],
    [9, 25],
    [20, 25],
  ]) {
    s3.rect(rx, ry, 3, 3, PAL.steelLight);
  }
  cells.push(s3);

  // 4: Top steel walkable beam (flat top at y=0)
  const s4 = new PixelCanvas(32, 32, CLEAR);
  s4.rect(0, 0, 32, 8, PAL.rustMid);
  hl(s4, 0, 0, 32, PAL.outline);
  hl(s4, 0, 1, 32, PAL.rustLight);
  hl(s4, 0, 7, 32, PAL.outline);
  s4.line(4, 8, 14, 31, PAL.rustDark);
  s4.line(28, 8, 18, 31, PAL.rustDark);
  cells.push(s4);

  // 5: Left support frame
  const s5 = s1.clone();
  hl(s5, 8, 0, 16, PAL.rustLight);
  cells.push(s5);

  // 6: Right support frame
  const s6 = s1.clone();
  hl(s6, 8, 31, 16, PAL.rustDark);
  cells.push(s6);

  // 7: Hazard-striped steel deck
  const s7 = s4.clone();
  for (let x = 2; x < 30; x += 6) s7.rect(x, 3, 3, 3, PAL.yellowMid);
  cells.push(s7);

  return packRow(cells.map((c) => c.scale(2))); // 512x64
}

function buildConcreteTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  const rng = makeRng(404);

  // 0: Seamless unfinished concrete wall
  const c0 = new PixelCanvas(32, 32, PAL.concMid);
  for (let i = 0; i < 40; i++) {
    c0.set(Math.floor(rng() * 32), Math.floor(rng() * 32), rng() < 0.5 ? PAL.concLight : PAL.concDark);
  }
  hl(c0, 0, 15, 32, PAL.concDark);
  cells.push(c0);

  // 1: Concrete floor slab (flat top at y=0)
  const c1 = new PixelCanvas(32, 32, CLEAR);
  c1.rect(0, 0, 32, 10, PAL.concMid);
  hl(c1, 0, 0, 32, PAL.outline);
  hl(c1, 0, 1, 32, PAL.concLight);
  hl(c1, 0, 9, 32, PAL.concDark);
  cells.push(c1);

  // 2: Exposed concrete edge with rebar
  const c2 = c0.clone();
  c2.rect(22, 0, 10, 32, CLEAR);
  for (let y = 4; y < 28; y += 8) {
    hl(c2, 20, y, 10, PAL.rustMid);
  }
  cells.push(c2);

  // 3: Partially built brick section over concrete
  const c3 = c0.clone();
  for (let y = 16; y < 32; y += 4) {
    for (let x = 0; x < 24; x += 8) {
      c3.rect(x + ((y / 4) & 1) * 3, y, 6, 3, PAL.rustMid);
    }
  }
  cells.push(c3);

  // 4: Concrete pillar
  const c4 = new PixelCanvas(32, 32, CLEAR);
  c4.rect(8, 0, 16, 32, PAL.concMid);
  c4.rect(8, 0, 3, 32, PAL.concLight);
  c4.rect(21, 0, 3, 32, PAL.concDark);
  vl(c4, 8, 0, 32, PAL.outline);
  vl(c4, 23, 0, 32, PAL.outline);
  cells.push(c4);

  // 5: Left concrete cap
  const c5 = c1.clone();
  vl(c5, 0, 0, 10, PAL.outline);
  cells.push(c5);

  // 6: Right concrete cap
  const c6 = c1.clone();
  vl(c6, 31, 0, 10, PAL.outline);
  cells.push(c6);

  // 7: Open window frame in concrete
  const c7 = c0.clone();
  c7.rect(6, 4, 20, 24, CLEAR);
  c7.frame(6, 4, 20, 24, PAL.outline);
  cells.push(c7);

  return packRow(cells.map((c) => c.scale(2))); // 512x64
}

function buildScaffoldTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 4; i++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    // Top walkway plank (y=0..4)
    c.rect(0, 0, 32, 4, PAL.yellowDark);
    hl(c, 0, 0, 32, PAL.outline);
    hl(c, 0, 1, 32, PAL.yellowLight);
    // Vertical scaffold poles
    vl(c, 2, 0, 32, PAL.steelMid);
    vl(c, 29, 0, 32, PAL.steelMid);
    if (i === 0 || i === 2) {
      c.line(2, 4, 29, 30, PAL.steelDark);
      c.line(29, 4, 2, 30, PAL.steelDark);
    }
    if (i === 1) {
      // Ladder rungs
      vl(c, 12, 0, 32, PAL.steelLight);
      vl(c, 20, 0, 32, PAL.steelLight);
      for (let ly = 5; ly < 30; ly += 6) hl(c, 12, ly, 8, PAL.steelMid);
    }
    if (i === 3) {
      hl(c, 0, 16, 32, PAL.steelLight);
    }
    cells.push(c.scale(2));
  }
  return packRow(cells); // 256x64
}

function buildCraneBase(): PixelCanvas {
  const pc = new PixelCanvas(32, 128, CLEAR);
  pc.rect(6, 0, 3, 128, PAL.yellowMid);
  pc.rect(23, 0, 3, 128, PAL.yellowDark);
  vl(pc, 6, 0, 128, PAL.outline);
  vl(pc, 25, 0, 128, PAL.outline);
  for (let y = 0; y < 128; y += 16) {
    hl(pc, 6, y, 20, PAL.yellowLight);
    pc.line(8, y + 1, 23, y + 15, PAL.yellowDark);
    pc.line(23, y + 1, 8, y + 15, PAL.yellowMid);
  }
  return pc.scale(2); // 64x256
}

function buildCraneArm(): PixelCanvas {
  const pc = new PixelCanvas(128, 32, CLEAR);
  hl(pc, 0, 6, 128, PAL.outline);
  pc.rect(0, 7, 128, 3, PAL.yellowLight);
  pc.rect(0, 20, 128, 3, PAL.yellowDark);
  hl(pc, 0, 23, 128, PAL.outline);
  for (let x = 0; x < 120; x += 12) {
    pc.line(x, 10, x + 11, 20, PAL.yellowMid);
    pc.line(x + 11, 10, x, 20, PAL.yellowDark);
  }
  // Counterweight on left
  pc.rect(4, 10, 18, 12, PAL.concDark);
  pc.frame(4, 10, 18, 12, PAL.outline);
  return pc.scale(2); // 256x64
}

function buildCraneHook(): PixelCanvas {
  const pc = new PixelCanvas(24, 32, CLEAR);
  // Trolley & pulley block
  pc.rect(5, 2, 14, 10, PAL.yellowMid);
  pc.frame(5, 2, 14, 10, PAL.outline);
  pc.disc(12, 7, 3, PAL.steelDark);
  // Mechanical hook
  pc.rect(10, 12, 4, 6, PAL.steelMid);
  pc.rect(7, 18, 10, 4, PAL.steelLight);
  pc.rect(6, 22, 4, 6, PAL.steelMid);
  pc.rect(10, 26, 7, 3, PAL.steelDark);
  return pc.scale(2); // 48x64
}

function buildSuspendedPlatform(): PixelCanvas {
  const pc = new PixelCanvas(64, 24, CLEAR);
  // Hanging metal cables/straps at edges
  vl(pc, 6, 0, 12, PAL.steelLight);
  vl(pc, 57, 0, 12, PAL.steelLight);
  // Flat platform deck
  pc.rect(2, 12, 60, 8, PAL.yellowMid);
  pc.frame(2, 12, 60, 8, PAL.outline);
  hl(pc, 3, 13, 58, PAL.yellowLight);
  for (let x = 6; x < 58; x += 10) pc.rect(x, 15, 5, 3, PAL.outline);
  return pc.scale(2); // 128x48
}

function buildConstructionLift(): PixelCanvas {
  const pc = new PixelCanvas(48, 48, CLEAR);
  // Elevator cage frame (flat top & bottom floor)
  pc.rect(4, 6, 40, 4, PAL.yellowMid);
  pc.frame(4, 6, 40, 4, PAL.outline);
  pc.rect(4, 38, 40, 6, PAL.steelMid);
  pc.frame(4, 38, 40, 6, PAL.outline);
  vl(pc, 5, 10, 28, PAL.steelLight);
  vl(pc, 42, 10, 28, PAL.steelLight);
  for (let x = 10; x < 40; x += 6) {
    vl(pc, x, 24, 14, PAL.steelDark);
  }
  hl(pc, 5, 24, 38, PAL.yellowMid);
  return pc.scale(2); // 96x96
}

function buildSteelLoad(): PixelCanvas {
  const pc = new PixelCanvas(64, 24, CLEAR);
  // Bundle of strapped steel I-beams
  for (let y = 5; y <= 15; y += 5) {
    pc.rect(4, y, 56, 4, PAL.rustMid);
    hl(pc, 4, y, 56, PAL.rustLight);
    hl(pc, 4, y + 3, 56, PAL.outline);
  }
  pc.rect(16, 3, 4, 18, PAL.yellowMid);
  pc.rect(44, 3, 4, 18, PAL.yellowMid);
  return pc.scale(2); // 128x48
}

function buildDebrisPack(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Concrete chunk
  const d0 = new PixelCanvas(16, 16, CLEAR);
  d0.rect(3, 4, 10, 8, PAL.concMid);
  d0.frame(3, 4, 10, 8, PAL.outline);
  d0.rect(4, 5, 4, 3, PAL.concLight);
  cells.push(d0);
  // 1: Brick cluster
  const d1 = new PixelCanvas(16, 16, CLEAR);
  d1.rect(2, 6, 7, 4, PAL.rustMid);
  d1.rect(7, 4, 7, 4, PAL.rustLight);
  d1.rect(5, 9, 7, 4, PAL.rustDark);
  cells.push(d1);
  // 2: Metal fragment
  const d2 = new PixelCanvas(16, 16, CLEAR);
  d2.line(2, 12, 13, 3, PAL.steelLight);
  d2.line(3, 13, 14, 4, PAL.steelDark);
  cells.push(d2);
  // 3: Small pebble burst
  const d3 = new PixelCanvas(16, 16, CLEAR);
  d3.rect(3, 3, 4, 4, PAL.concDark);
  d3.rect(9, 6, 4, 4, PAL.concMid);
  d3.rect(5, 10, 4, 4, PAL.concLight);
  cells.push(d3);
  return packRow(cells.map((c) => c.scale(2))); // 128x32
}

function buildCollapsePlatform(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const c = new PixelCanvas(32, 24, CLEAR);
    const drop = f < 4 ? 0 : (f - 3) * 3;
    if (f < 7) {
      c.rect(1, 4 + drop, 30, 8, f >= 2 ? PAL.rustMid : PAL.concMid);
      c.frame(1, 4 + drop, 30, 8, PAL.outline);
      hl(c, 2, 5 + drop, 28, f >= 2 ? PAL.yellowMid : PAL.concLight);
      if (f >= 1) {
        c.line(15, 4 + drop, 13, 11 + drop, PAL.outline);
      }
      if (f >= 3) {
        c.line(8, 4 + drop, 11, 11 + drop, PAL.outline);
        c.line(22, 4 + drop, 20, 11 + drop, PAL.outline);
      }
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 512x48
}

function buildDustEffect(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const c = new PixelCanvas(16, 16, CLEAR);
    const r = f < 4 ? 2 + f : Math.max(1, 7 - f);
    const spread = f;
    c.disc(8 - Math.min(4, spread), 9, Math.max(1, r - 1), PAL.dustMid);
    c.disc(8 + Math.min(4, spread), 8, r, PAL.dustLight);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x32
}

function buildConstructionProps(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Warning barrier
  const p0 = new PixelCanvas(24, 24, CLEAR);
  p0.rect(2, 8, 20, 6, PAL.hazardOrange);
  p0.frame(2, 8, 20, 6, PAL.outline);
  p0.rect(6, 9, 4, 4, PAL.white);
  p0.rect(14, 9, 4, 4, PAL.white);
  vl(p0, 4, 14, 10, PAL.steelDark);
  vl(p0, 19, 14, 10, PAL.steelDark);
  cells.push(p0);
  // 1: Traffic cone
  const p1 = new PixelCanvas(24, 24, CLEAR);
  p1.rect(6, 20, 12, 3, PAL.outline);
  p1.rect(8, 14, 8, 6, PAL.hazardOrange);
  p1.rect(9, 11, 6, 3, PAL.white);
  p1.rect(10, 7, 4, 4, PAL.hazardOrange);
  cells.push(p1);
  // 2: Toolbox
  const p2 = new PixelCanvas(24, 24, CLEAR);
  p2.rect(5, 13, 14, 10, PAL.rustLight);
  p2.frame(5, 13, 14, 10, PAL.outline);
  hl(p2, 9, 10, 6, PAL.steelLight);
  cells.push(p2);
  // 3: Cement bags
  const p3 = new PixelCanvas(24, 24, CLEAR);
  p3.rect(4, 15, 15, 8, PAL.concMid);
  p3.frame(4, 15, 15, 8, PAL.outline);
  p3.rect(6, 10, 12, 6, PAL.concLight);
  p3.frame(6, 10, 12, 6, PAL.outline);
  cells.push(p3);
  // 4: Construction floodlight
  const p4 = new PixelCanvas(24, 24, CLEAR);
  vl(p4, 12, 9, 15, PAL.steelDark);
  p4.rect(7, 4, 10, 6, PAL.yellowMid);
  p4.rect(9, 5, 6, 4, PAL.yellowLight);
  cells.push(p4);
  // 5: Hazard-striped marker
  const p5 = new PixelCanvas(24, 24, CLEAR);
  p5.rect(8, 6, 8, 18, PAL.yellowMid);
  p5.frame(8, 6, 8, 18, PAL.outline);
  p5.rect(9, 9, 6, 3, PAL.outline);
  p5.rect(9, 15, 6, 3, PAL.outline);
  cells.push(p5);
  return packRow(cells.map((c) => c.scale(2))); // 288x48
}

function drawHeroScaleRef(pc: PixelCanvas, x: number, y: number): void {
  const red = hex('#e22d2d');
  const blue = hex('#244ed0');
  pc.rect(x - 4, y - 8, 8, 7, red);
  pc.rect(x - 4, y - 1, 7, 7, blue);
  pc.rect(x - 2, y - 1, 4, 6, red);
  pc.set(x + 2, y - 6, PAL.white);
  pc.line(x + 3, y - 7, x + 30, y - 38, PAL.white);
}

function buildConceptPortrait(): PixelCanvas {
  const pc = new PixelCanvas(270, 480);
  const sky = buildSky();
  for (let y = 0; y < 480; y++) {
    for (let x = 0; x < 270; x++) {
      pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 2)));
    }
  }
  pc.rect(64, 180, 46, 260, PAL.farSil);
  pc.rect(144, 150, 52, 290, PAL.midConcrete);
  // Crane
  pc.rect(176, 86, 10, 340, PAL.yellowMid);
  pc.rect(96, 94, 140, 10, PAL.yellowLight);
  // Unfinished buildings left & right
  pc.rect(0, 260, 88, 220, PAL.concMid);
  for (let y = 276; y < 450; y += 22) hl(pc, 4, y, 80, PAL.rustMid);
  pc.rect(192, 240, 78, 240, PAL.nearSteel);
  for (let y = 255; y < 450; y += 24) pc.line(196, y, 264, y + 20, PAL.rustLight);
  drawHeroScaleRef(pc, 134, 165);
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
  pc.rect(72, 48, 42, 120, PAL.farSil);
  pc.rect(134, 34, 52, 136, PAL.midConcrete);
  pc.rect(0, 54, 72, 126, PAL.concMid);
  pc.rect(244, 42, 76, 138, PAL.nearSteel);
  pc.rect(166, 14, 10, 150, PAL.yellowMid);
  pc.rect(86, 20, 148, 10, PAL.yellowLight);
  drawHeroScaleRef(pc, 150, 82);
  return pc.scale(4); // 1280x720
}

export function buildMission04Assets(): Record<string, PixelCanvas> {
  return {
    concept_portrait: buildConceptPortrait(),
    preview: buildPreview(),
    sky: buildSky(),
    bg_far: buildBgFar(),
    bg_mid: buildBgMid(),
    bg_near: buildBgNear(),
    steel_tiles: buildSteelTiles(),
    concrete_tiles: buildConcreteTiles(),
    scaffold_tiles: buildScaffoldTiles(),
    crane_base: buildCraneBase(),
    crane_arm: buildCraneArm(),
    crane_hook: buildCraneHook(),
    suspended_platform: buildSuspendedPlatform(),
    construction_lift: buildConstructionLift(),
    steel_load: buildSteelLoad(),
    debris_pack: buildDebrisPack(),
    collapse_platform: buildCollapsePlatform(),
    dust_effect: buildDustEffect(),
    construction_props: buildConstructionProps(),
  };
}
