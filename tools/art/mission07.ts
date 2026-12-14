/**
 * Authentic 16-bit pixel-art asset generator for Mission 07: INDUSTRIAL DISTRICT.
 * Theme: Dangerous industrial complex with outdoor factories & indoor mechanical facilities.
 * Palette: charcoal steel, muted industrial green, rusted brown metal, yellow hazard markings,
 * warm orange machinery lighting.
 */
import { PixelCanvas, CLEAR, hex, mix, dither, packSheet } from '../lib/pixel';

const PAL = {
  outline: hex('#141618'),
  charcoal: hex('#282d32'),
  steelDark: hex('#383f46'),
  steelMid: hex('#5a646e'),
  steelLight: hex('#8a96a2'),

  indGreenDark: hex('#2e4038'),
  indGreenMid: hex('#465c52'),
  indGreenLight: hex('#647c70'),

  skyTop: hex('#64726a'),
  skyMid: hex('#829086'),
  skyLow: hex('#a2aea4'),

  rustDark: hex('#562818'),
  rustMid: hex('#844226'),
  rustLight: hex('#b05e36'),

  hazardYellow: hex('#f2c024'),
  hazardBright: hex('#ffe464'),
  machOrange: hex('#ff7c24'),
  machGlow: hex('#ffb854'),

  steamWhite: hex('#e8eef2'),
  steamMid: hex('#b4c2ca'),
  smokeDark: hex('#3e4248'),
  smokeMid: hex('#5c626a'),

  cyanSpark: hex('#58f4ff'),
  acidGreen: hex('#64e838'),
  acidGlow: hex('#b6ff70'),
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
    for (let x = 0; x < pc.w; x++) pc.set(x, y, dither(x, y, (y % 16) / 16) ? band : base);
  }
  return pc.scale(2); // 512x1024
}

function buildBgFar(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  // Smokestacks & cooling towers
  for (const sx of [24, 96, 178, 226]) {
    pc.rect(sx, 86, 14, 170, PAL.indGreenMid);
    hl(pc, sx - 2, 86, 18, PAL.indGreenDark);
  }
  for (const cx of [48, 134]) {
    pc.rect(cx, 126, 36, 130, PAL.indGreenMid);
    pc.rect(cx + 4, 108, 28, 18, PAL.indGreenLight);
  }
  return pc.scale(2); // 512x512
}

function buildBgMid(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const sheds = [
    { x: 0, w: 68, h: 140 },
    { x: 76, w: 72, h: 162 },
    { x: 158, w: 86, h: 148 },
  ];
  for (const s of sheds) {
    const y0 = pc.h - s.h;
    pc.rect(s.x, y0, s.w, s.h, PAL.indGreenDark);
    hl(pc, s.x, y0, s.w, PAL.steelMid);
    for (let wx = s.x + 8; wx < s.x + s.w - 10; wx += 14) {
      pc.rect(wx, y0 + 18, 8, 10, PAL.machOrange);
    }
  }
  hl(pc, 0, 152, 256, PAL.rustMid);
  return pc.scale(2); // 512x512
}

function buildBgNear(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  for (const bx of [0, 86, 172]) {
    pc.rect(bx, 136, 78, 120, PAL.charcoal);
    hl(pc, bx, 136, 78, PAL.steelMid);
    pc.rect(bx + 18, 114, 16, 22, PAL.rustMid);
  }
  return pc.scale(2); // 512x512
}

function buildInteriorBg(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, PAL.charcoal);
  for (let x = 0; x < 256; x += 32) {
    vl(pc, x, 0, 256, PAL.outline);
    pc.rect(x + 2, 0, 4, 256, PAL.steelDark);
  }
  for (let y = 0; y < 256; y += 64) {
    pc.rect(0, y, 256, 8, PAL.steelDark);
    hl(pc, 0, y, 256, PAL.steelMid);
    pc.rect(0, y + 28, 256, 4, PAL.rustDark);
  }
  for (let x = 14; x < 256; x += 64) {
    pc.rect(x, 20, 16, 10, PAL.machOrange);
    pc.rect(x + 2, 22, 12, 6, PAL.machGlow);
  }
  return pc.scale(2); // 512x512
}

function buildFactoryWallTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 8; i++) {
    const c = new PixelCanvas(32, 32, i % 2 === 0 ? PAL.steelDark : PAL.rustDark);
    for (let x = 0; x < 32; x += 4) vl(c, x, 0, 32, i % 2 === 0 ? PAL.charcoal : PAL.rustMid);
    if (i === 2 || i === 7) {
      c.rect(0, 0, 32, 5, PAL.steelMid);
      hl(c, 0, 0, 32, PAL.outline);
      for (let x = 2; x < 30; x += 6) c.rect(x, 2, 3, 2, PAL.hazardYellow);
    }
    if (i === 3) {
      c.rect(4, 4, 24, 24, PAL.steelMid);
      c.frame(4, 4, 24, 24, PAL.outline);
    }
    if (i === 5) c.rect(0, 0, 3, 32, PAL.outline);
    if (i === 6) c.rect(29, 0, 3, 32, PAL.outline);
    cells.push(c.scale(2));
  }
  return packRow(cells); // 512x64
}

function buildFactoryPlatformTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 4; i++) {
    const c = new PixelCanvas(32, 16, CLEAR);
    c.rect(0, 2, 32, 7, PAL.steelMid);
    c.frame(0, 2, 32, 7, PAL.outline);
    hl(c, 1, 3, 30, PAL.steelLight);
    if (i === 1) {
      for (let x = 2; x < 30; x += 6) c.rect(x, 4, 3, 3, PAL.hazardYellow);
    }
    if (i === 3) {
      c.line(4, 9, 12, 15, PAL.steelDark);
      c.line(28, 9, 20, 15, PAL.steelDark);
    }
    cells.push(c.scale(2));
  }
  return packRow(cells); // 256x32
}

function buildPipeTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 6; i++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    if (i === 0 || i === 3) {
      // Horizontal pipe (+ valve on 3)
      c.rect(0, 10, 32, 12, PAL.indGreenMid);
      c.frame(0, 10, 32, 12, PAL.outline);
      hl(c, 0, 12, 32, PAL.indGreenLight);
      if (i === 3) {
        c.disc(16, 8, 5, PAL.machOrange);
        c.frame(13, 5, 6, 6, PAL.outline);
      }
    } else if (i === 1) {
      // Vertical pipe
      c.rect(10, 0, 12, 32, PAL.indGreenMid);
      c.frame(10, 0, 12, 32, PAL.outline);
      vl(c, 12, 0, 32, PAL.indGreenLight);
    } else {
      // Elbow / T-junction / connector
      c.rect(10, 0, 12, 22, PAL.indGreenMid);
      c.rect(10, 10, 22, 12, PAL.indGreenMid);
      c.frame(9, 9, 14, 14, PAL.outline);
    }
    cells.push(c.scale(2));
  }
  return packRow(cells); // 384x64
}

function buildConveyorBelt(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(32, 16, CLEAR);
    c.rect(0, 3, 32, 10, PAL.steelDark);
    c.frame(0, 3, 32, 10, PAL.outline);
    hl(c, 1, 4, 30, PAL.steelMid);
    for (let x = f * 2; x < 30; x += 8) {
      c.rect(x, 4, 3, 2, PAL.hazardYellow);
    }
    c.disc(6, 9, 3, PAL.steelLight);
    c.disc(16, 9, 3, PAL.steelLight);
    c.disc(26, 9, 3, PAL.steelLight);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x32
}

function buildMechanicalPress(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Press housing base
  const b = new PixelCanvas(32, 48, CLEAR);
  b.rect(4, 2, 24, 14, PAL.steelMid);
  b.frame(4, 2, 24, 14, PAL.outline);
  b.rect(6, 12, 20, 4, PAL.hazardYellow);
  cells.push(b);
  // 1: Moving piston head
  const p = new PixelCanvas(32, 48, CLEAR);
  p.rect(12, 2, 8, 26, PAL.steelLight);
  p.rect(5, 26, 22, 12, PAL.rustMid);
  p.frame(5, 26, 22, 12, PAL.outline);
  hl(p, 6, 35, 20, PAL.hazardYellow);
  cells.push(p);
  return packRow(cells.map((c) => c.scale(2))); // 128x96
}

function buildRotatingFan(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    c.disc(16, 16, 13, PAL.steelDark);
    c.disc(16, 16, 11, PAL.charcoal);
    const ang = (f * Math.PI) / 3;
    const dx = Math.round(Math.cos(ang) * 9);
    const dy = Math.round(Math.sin(ang) * 9);
    c.line(16 - dx, 16 - dy, 16 + dx, 16 + dy, PAL.steelLight);
    c.line(16 + dy, 16 - dx, 16 - dy, 16 + dx, PAL.steelMid);
    c.disc(16, 16, 3, PAL.hazardYellow);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildSteamVent(): PixelCanvas {
  const pc = new PixelCanvas(24, 24, CLEAR);
  pc.rect(5, 10, 14, 12, PAL.steelMid);
  pc.frame(5, 10, 14, 12, PAL.outline);
  pc.rect(7, 6, 10, 4, PAL.hazardYellow);
  return pc.scale(2); // 48x48
}

function buildSteamBurst(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    const r = f < 4 ? 3 + f * 2 : Math.max(1, 11 - f);
    const y = 26 - f * 3;
    c.disc(16, y, r, PAL.steamMid);
    c.disc(15, y - 1, Math.max(1, r - 2), PAL.steamWhite);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 512x64
}

function drawRobotFrame(c: PixelCanvas, bob: number, legOff: number): void {
  c.rect(10, 7 + bob, 12, 8, PAL.steelMid);
  c.frame(10, 7 + bob, 12, 8, PAL.outline);
  c.rect(11, 10 + bob, 5, 3, PAL.machOrange);
  c.rect(9, 15 + bob, 14, 9, PAL.rustMid);
  c.frame(9, 15 + bob, 14, 9, PAL.outline);
  c.rect(11, 17 + bob, 8, 3, PAL.hazardYellow);
  c.rect(11 + legOff, 24, 4, 6, PAL.steelDark);
  c.rect(17 - legOff, 24, 4, 6, PAL.steelDark);
}

function buildIndustrialRobot(): PixelCanvas {
  const c = new PixelCanvas(32, 32, CLEAR);
  drawRobotFrame(c, 0, 0);
  return c.scale(2); // 64x64
}

function buildRobotWalk(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    drawRobotFrame(c, f % 2, f < 3 ? -2 : 2);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildElectricSpark(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(24, 24, CLEAR);
    const mid = 12 + ((f % 3) - 1) * 3;
    c.line(4, 12, mid, 6 + (f % 2) * 8, PAL.cyanSpark);
    c.line(mid, 6 + (f % 2) * 8, 20, 12, PAL.steamWhite);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 288x48
}

function buildHazardLiquid(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(32, 16, PAL.acidGreen);
    hl(c, 0, 0, 32, PAL.acidGlow);
    for (let x = f * 4; x < 32; x += 8) c.rect(x, 2, 4, 2, PAL.steamWhite);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x32
}

function buildFactoryDoor(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Closed
  const d0 = new PixelCanvas(32, 48, CLEAR);
  d0.rect(4, 2, 24, 46, PAL.steelDark);
  d0.frame(4, 2, 24, 46, PAL.outline);
  vl(d0, 16, 4, 42, PAL.outline);
  d0.rect(6, 20, 20, 4, PAL.hazardYellow);
  cells.push(d0);
  // 1: Open
  const d1 = new PixelCanvas(32, 48, CLEAR);
  d1.rect(4, 2, 24, 6, PAL.steelMid);
  vl(d1, 4, 2, 46, PAL.outline);
  vl(d1, 27, 2, 46, PAL.outline);
  d1.rect(12, 4, 8, 2, PAL.acidGlow);
  cells.push(d1);
  return packRow(cells.map((c) => c.scale(2))); // 128x96
}

function buildIndustrialProps(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 6; i++) {
    const c = new PixelCanvas(24, 24, CLEAR);
    if (i === 0) {
      c.disc(12, 12, 6, PAL.machOrange);
      c.frame(8, 8, 8, 8, PAL.outline);
    } else if (i === 1) {
      c.rect(9, 10, 6, 12, PAL.steelDark);
      c.disc(12, 8, 4, PAL.hazardYellow);
    } else if (i === 2) {
      c.rect(5, 6, 14, 16, PAL.steelMid);
      c.frame(5, 6, 14, 16, PAL.outline);
      c.rect(9, 10, 6, 6, PAL.hazardYellow);
    } else if (i === 3) {
      c.rect(6, 8, 12, 15, PAL.rustMid);
      c.frame(6, 8, 12, 15, PAL.outline);
      hl(c, 6, 14, 12, PAL.hazardYellow);
    } else if (i === 4) {
      c.rect(4, 9, 16, 14, PAL.steelDark);
      c.rect(6, 11, 5, 4, PAL.acidGlow);
      c.rect(13, 11, 5, 4, PAL.machOrange);
    } else {
      c.rect(5, 10, 14, 13, PAL.steelMid);
      c.frame(5, 10, 14, 13, PAL.outline);
      c.line(5, 10, 18, 22, PAL.steelDark);
    }
    cells.push(c.scale(2));
  }
  return packRow(cells); // 288x48
}

function buildSmoke(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const c = new PixelCanvas(16, 16, CLEAR);
    const r = f < 4 ? 2 + f : Math.max(1, 7 - f);
    c.disc(8, 13 - f, r, f % 2 === 0 ? PAL.smokeDark : PAL.smokeMid);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x32
}

function buildConceptExterior(): PixelCanvas {
  const pc = new PixelCanvas(270, 480);
  const sky = buildSky();
  for (let y = 0; y < 480; y++) {
    for (let x = 0; x < 270; x++) pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 2)));
  }
  pc.rect(50, 160, 40, 290, PAL.indGreenMid);
  pc.rect(150, 140, 48, 310, PAL.indGreenDark);
  pc.rect(0, 260, 110, 220, PAL.charcoal);
  hl(pc, 0, 260, 110, PAL.hazardYellow);
  pc.rect(164, 240, 106, 240, PAL.rustDark);
  hl(pc, 164, 240, 106, PAL.steelLight);
  return pc.scale(4);
}

function buildConceptInterior(): PixelCanvas {
  const pc = new PixelCanvas(270, 480, PAL.charcoal);
  hl(pc, 0, 56, 270, PAL.indGreenLight);
  pc.rect(30, 320, 210, 20, PAL.steelDark);
  hl(pc, 30, 320, 210, PAL.hazardYellow);
  pc.rect(118, 56, 34, 120, PAL.rustMid);
  return pc.scale(4);
}

function buildPreview(): PixelCanvas {
  const pc = new PixelCanvas(320, 180);
  const sky = buildSky();
  for (let y = 0; y < 180; y++) {
    for (let x = 0; x < 320; x++) pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 4)));
  }
  pc.rect(64, 42, 48, 138, PAL.indGreenMid);
  pc.rect(0, 74, 96, 106, PAL.charcoal);
  hl(pc, 0, 74, 96, PAL.hazardYellow);
  pc.rect(200, 36, 120, 144, PAL.steelDark);
  pc.rect(210, 96, 38, 84, PAL.charcoal);
  pc.rect(134, 72, 8, 8, hex('#e22d2d'));
  pc.rect(134, 80, 7, 7, hex('#244ed0'));
  return pc.scale(4);
}

export function buildMission07Assets(): Record<string, PixelCanvas> {
  return {
    concept_exterior: buildConceptExterior(),
    concept_interior: buildConceptInterior(),
    preview: buildPreview(),
    sky: buildSky(),
    bg_far: buildBgFar(),
    bg_mid: buildBgMid(),
    bg_near: buildBgNear(),
    interior_bg: buildInteriorBg(),
    factory_wall_tiles: buildFactoryWallTiles(),
    factory_platform_tiles: buildFactoryPlatformTiles(),
    pipe_tiles: buildPipeTiles(),
    conveyor_belt: buildConveyorBelt(),
    mechanical_press: buildMechanicalPress(),
    rotating_fan: buildRotatingFan(),
    steam_vent: buildSteamVent(),
    steam_burst: buildSteamBurst(),
    industrial_robot: buildIndustrialRobot(),
    robot_walk: buildRobotWalk(),
    electric_spark: buildElectricSpark(),
    hazard_liquid: buildHazardLiquid(),
    factory_door: buildFactoryDoor(),
    industrial_props: buildIndustrialProps(),
    smoke: buildSmoke(),
  };
}
