/**
 * Authentic 16-bit pixel-art asset generator for Mission 05: HIGH RISE.
 * Theme: Enormous luxury skyscraper extending above the clouds during a purple & pink sunset.
 * Palette: lavender skies, dusty pink clouds, dark violet stone/glass, deep navy windows,
 * warm golden window lighting. All facade textures wrap seamlessly vertically.
 */
import { PixelCanvas, CLEAR, hex, mix, dither, packSheet } from '../lib/pixel';

const PAL = {
  outline: hex('#161028'),
  deepNavy: hex('#1e1c42'),
  skyTop: hex('#9b82c8'),
  skyMid: hex('#cf92b8'),
  skyLow: hex('#f2b6c4'),

  cloudPink: hex('#f8d0da'),
  cloudShade: hex('#c892b4'),
  farSil: hex('#6c568c'),
  midWall: hex('#463868'),
  midWin: hex('#ffd468'),

  violetLight: hex('#72589e'),
  violetMid: hex('#543d7c'),
  violetDark: hex('#362658'),

  glassLight: hex('#56629c'),
  glassMid: hex('#343c70'),
  glassDark: hex('#22264e'),

  goldLight: hex('#ffe880'),
  goldMid: hex('#ffc438'),
  goldDark: hex('#b87818'),

  steelLight: hex('#a4aec4'),
  steelMid: hex('#6c768e'),
  steelDark: hex('#3e465c'),
  redWarn: hex('#ff4c58'),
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
  const cols = [
    { x: 0, w: 38, h: 256 },
    { x: 46, w: 42, h: 256 },
    { x: 100, w: 34, h: 256 },
    { x: 148, w: 48, h: 256 },
    { x: 206, w: 44, h: 256 },
  ];
  for (const c of cols) {
    pc.rect(c.x, 0, c.w, c.h, PAL.farSil);
    vl(pc, c.x, 0, 256, PAL.violetLight);
  }
  return pc.scale(2); // 512x512
}

function buildBgMid(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const towers = [
    { x: 14, w: 54 },
    { x: 92, w: 60 },
    { x: 178, w: 56 },
  ];
  for (const t of towers) {
    pc.rect(t.x, 0, t.w, 256, PAL.midWall);
    pc.rect(t.x, 0, 4, 256, PAL.violetLight);
    for (let y = 6; y < 256; y += 16) {
      for (let x = t.x + 8; x < t.x + t.w - 8; x += 12) {
        pc.rect(x, y, 7, 10, (x + y) % 5 === 0 ? PAL.midWin : PAL.deepNavy);
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildCloudLayer(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const bands = [
    { x: 12, y: 64, w: 96, h: 24 },
    { x: 136, y: 128, w: 108, h: 26 },
    { x: 36, y: 204, w: 118, h: 28 },
  ];
  for (const b of bands) {
    for (let dx = 0; dx < b.w; dx++) {
      const nx = (dx / b.w) * 2 - 1;
      const dome = Math.round(b.h * (1 - nx * nx * 0.85));
      for (let dy = 0; dy < dome; dy++) {
        pc.set((b.x + dx) % 256, b.y - dy, dy < 4 ? PAL.cloudShade : PAL.cloudPink);
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildTowerWall(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 8; i++) {
    const c = new PixelCanvas(32, 32, PAL.violetMid);
    // Vertically seamless stone seams
    vl(c, 0, 0, 32, PAL.violetDark);
    vl(c, 31, 0, 32, PAL.violetDark);
    hl(c, 0, 0, 32, PAL.violetLight);
    hl(c, 0, 16, 32, PAL.violetDark);
    if (i % 2 === 1) {
      // Illuminated golden luxury windows
      for (const wx of [5, 18]) {
        c.rect(wx, 4, 9, 10, PAL.deepNavy);
        c.rect(wx + 1, 5, 7, 8, i === 3 ? PAL.goldMid : PAL.deepNavy);
        c.rect(wx, 19, 9, 10, PAL.deepNavy);
        c.rect(wx + 1, 20, 7, 8, i === 5 ? PAL.goldLight : PAL.deepNavy);
      }
    }
    if (i >= 6) {
      c.rect(12, 0, 8, 32, PAL.violetLight);
    }
    cells.push(c.scale(2));
  }
  return packRow(cells); // 512x64
}

function buildTowerGlass(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 8; i++) {
    const c = new PixelCanvas(32, 32, PAL.glassMid);
    for (let y = 0; y < 32; y += 8) hl(c, 0, y, 32, PAL.deepNavy);
    for (let x = 0; x < 32; x += 8) {
      vl(c, x, 0, 32, PAL.deepNavy);
      c.line(x + 2, 2, x + 5, 5, PAL.glassLight);
      c.line(x + 2, 18, x + 5, 21, PAL.glassLight);
    }
    if (i % 3 === 1) {
      c.rect(9, 9, 6, 6, PAL.goldMid);
      c.rect(17, 17, 6, 6, PAL.goldLight);
    }
    cells.push(c.scale(2));
  }
  return packRow(cells); // 512x64
}

function buildTowerCorners(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  // 0: Left wall edge (climbable vertical surface on right face!)
  const e0 = new PixelCanvas(32, 32, PAL.violetMid);
  e0.rect(0, 0, 3, 32, PAL.outline);
  e0.rect(3, 0, 4, 32, PAL.violetLight);
  cells.push(e0);
  // 1: Right wall edge (climbable vertical surface on left/right!)
  const e1 = new PixelCanvas(32, 32, PAL.violetMid);
  e1.rect(25, 0, 4, 32, PAL.violetDark);
  e1.rect(29, 0, 3, 32, PAL.outline);
  cells.push(e1);
  // 2: Gold corner trim column
  const e2 = new PixelCanvas(32, 32, PAL.violetDark);
  e2.rect(12, 0, 8, 32, PAL.goldMid);
  vl(e2, 12, 0, 32, PAL.goldLight);
  cells.push(e2);
  // 3: Roof transition cap
  const e3 = new PixelCanvas(32, 32, CLEAR);
  e3.rect(0, 0, 32, 6, PAL.goldMid);
  hl(e3, 0, 0, 32, PAL.outline);
  hl(e3, 0, 1, 32, PAL.goldLight);
  e3.rect(0, 6, 32, 26, PAL.violetMid);
  cells.push(e3);
  return packRow(cells.map((c) => c.scale(2))); // 256x64
}

function buildClimbingLedges(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 4; i++) {
    const c = new PixelCanvas(32, 16, CLEAR);
    c.rect(0, 2, 32, 6, i === 1 ? PAL.goldMid : PAL.steelMid);
    c.frame(0, 2, 32, 6, PAL.outline);
    hl(c, 1, 3, 30, i === 1 ? PAL.goldLight : PAL.steelLight);
    c.line(4, 8, 12, 15, PAL.violetDark);
    c.line(28, 8, 20, 15, PAL.violetDark);
    cells.push(c.scale(2));
  }
  return packRow(cells); // 256x32
}

function buildWindowCleaner(): PixelCanvas {
  const pc = new PixelCanvas(64, 24, CLEAR);
  vl(pc, 8, 0, 12, PAL.steelLight);
  vl(pc, 55, 0, 12, PAL.steelLight);
  pc.rect(4, 12, 56, 8, PAL.steelMid);
  pc.frame(4, 12, 56, 8, PAL.outline);
  hl(pc, 5, 13, 54, PAL.steelLight);
  hl(pc, 4, 8, 56, PAL.goldMid);
  vl(pc, 4, 8, 4, PAL.goldMid);
  vl(pc, 59, 8, 4, PAL.goldMid);
  return pc.scale(2); // 128x48
}

function buildElevatorPlatform(): PixelCanvas {
  const pc = new PixelCanvas(48, 32, CLEAR);
  pc.rect(4, 4, 40, 24, PAL.deepNavy);
  pc.frame(4, 4, 40, 24, PAL.outline);
  pc.rect(6, 22, 36, 6, PAL.goldMid);
  hl(pc, 6, 22, 36, PAL.goldLight);
  pc.rect(10, 8, 28, 12, PAL.glassLight);
  return pc.scale(2); // 96x64
}

function buildRetractablePlatform(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 16, CLEAR);
    const widths = [30, 28, 20, 8, 20, 28];
    const w = widths[f];
    c.rect(0, 4, w, 6, PAL.steelMid);
    c.frame(0, 4, w, 6, PAL.outline);
    hl(c, 1, 5, w - 2, f === 2 ? PAL.redWarn : PAL.goldLight);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x32
}

function buildCrackedLedge(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 16, CLEAR);
    const drop = f < 3 ? 0 : (f - 2) * 3;
    if (f < 5) {
      c.rect(1, 3 + drop, 30, 7, f >= 2 ? PAL.redWarn : PAL.violetLight);
      c.frame(1, 3 + drop, 30, 7, PAL.outline);
      if (f >= 1) c.line(15, 3 + drop, 13, 9 + drop, PAL.outline);
      if (f >= 2) c.line(8, 3 + drop, 10, 9 + drop, PAL.outline);
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x32
}

function buildFallingPanel(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 4; i++) {
    const c = new PixelCanvas(16, 16, CLEAR);
    c.rect(2, 2, 12, 12, i % 2 === 0 ? PAL.glassLight : PAL.steelMid);
    c.frame(2, 2, 12, 12, PAL.outline);
    c.line(4, 4, 9, 9, PAL.goldLight);
    cells.push(c.scale(2));
  }
  return packRow(cells); // 128x32
}

function buildVentilationPack(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 4; i++) {
    const c = new PixelCanvas(24, 24, CLEAR);
    c.rect(3, 5, 18, 14, PAL.steelMid);
    c.frame(3, 5, 18, 14, PAL.outline);
    c.disc(12, 12, 5, PAL.deepNavy);
    c.line(8, 12, 16, 12, PAL.steelLight);
    c.line(12, 8, 12, 16, PAL.steelLight);
    cells.push(c.scale(2));
  }
  return packRow(cells); // 192x48
}

function buildTowerCrown(): PixelCanvas {
  const pc = new PixelCanvas(128, 64, CLEAR);
  // Grand golden & violet luxury rooftop landing crown
  pc.rect(8, 36, 112, 28, PAL.violetMid);
  pc.frame(8, 36, 112, 28, PAL.outline);
  pc.rect(4, 30, 120, 7, PAL.goldMid);
  pc.frame(4, 30, 120, 7, PAL.outline);
  hl(pc, 5, 31, 118, PAL.goldLight);
  vl(pc, 64, 4, 26, PAL.steelLight);
  pc.disc(64, 4, 3, PAL.goldLight);
  return pc.scale(2); // 256x128
}

function buildFinishBeacon(): PixelCanvas {
  const pc = new PixelCanvas(32, 32, CLEAR);
  pc.rect(11, 20, 10, 10, PAL.steelDark);
  pc.frame(11, 20, 10, 10, PAL.outline);
  pc.disc(16, 12, 8, PAL.goldMid);
  pc.disc(16, 12, 5, PAL.goldLight);
  return pc.scale(2); // 64x64
}

function buildConceptPortrait(): PixelCanvas {
  const pc = new PixelCanvas(270, 480);
  const sky = buildSky();
  for (let y = 0; y < 480; y++) {
    for (let x = 0; x < 270; x++) pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 2)));
  }
  pc.rect(140, 110, 44, 340, PAL.farSil);
  // Giant luxury skyscraper wall on left side
  pc.rect(0, 0, 92, 480, PAL.violetMid);
  for (let y = 18; y < 460; y += 28) {
    pc.rect(18, y, 22, 16, y % 56 === 18 ? PAL.goldMid : PAL.deepNavy);
    pc.rect(52, y, 22, 16, PAL.deepNavy);
    pc.rect(92, y + 40, 48, 8, PAL.goldMid);
  }
  // Suspended window cleaner
  pc.rect(146, 200, 64, 12, PAL.steelMid);
  vl(pc, 152, 0, 200, PAL.steelLight);
  vl(pc, 204, 0, 200, PAL.steelLight);
  // Hero climbing
  pc.rect(90, 250, 8, 8, hex('#e22d2d'));
  pc.rect(90, 258, 7, 7, hex('#244ed0'));
  return pc.scale(4); // 1080x1920
}

function buildPreview(): PixelCanvas {
  const pc = new PixelCanvas(320, 180);
  const sky = buildSky();
  for (let y = 0; y < 180; y++) {
    for (let x = 0; x < 320; x++) pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 4)));
  }
  pc.rect(180, 32, 44, 148, PAL.farSil);
  pc.rect(240, 18, 50, 162, PAL.midWall);
  pc.rect(0, 0, 108, 180, PAL.violetMid);
  for (let y = 14; y < 170; y += 24) {
    pc.rect(20, y, 24, 14, PAL.goldMid);
    pc.rect(56, y, 24, 14, PAL.deepNavy);
  }
  pc.rect(108, 92, 52, 8, PAL.goldMid);
  pc.rect(112, 76, 8, 8, hex('#e22d2d'));
  pc.rect(112, 84, 7, 7, hex('#244ed0'));
  return pc.scale(4); // 1280x720
}

export function buildMission05Assets(): Record<string, PixelCanvas> {
  return {
    concept_portrait: buildConceptPortrait(),
    preview: buildPreview(),
    sky: buildSky(),
    bg_far: buildBgFar(),
    bg_mid: buildBgMid(),
    cloud_layer: buildCloudLayer(),
    tower_wall: buildTowerWall(),
    tower_glass: buildTowerGlass(),
    tower_corners: buildTowerCorners(),
    climbing_ledges: buildClimbingLedges(),
    window_cleaner: buildWindowCleaner(),
    elevator_platform: buildElevatorPlatform(),
    retractable_platform: buildRetractablePlatform(),
    cracked_ledge: buildCrackedLedge(),
    falling_panel: buildFallingPanel(),
    ventilation_pack: buildVentilationPack(),
    tower_crown: buildTowerCrown(),
    finish_beacon: buildFinishBeacon(),
  };
}
