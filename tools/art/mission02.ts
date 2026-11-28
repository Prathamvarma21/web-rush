/**
 * Authentic 16-bit pixel-art asset generator for Mission 02: DOWNTOWN ESCAPE.
 * Palette: golden cream skies, burnt orange/sandstone/dark red brick buildings,
 * dark brown architectural outlines, muted teal glass windows, and bright yellow taxis.
 *
 * Every asset is authored on an integer logical PixelCanvas and upscaled with
 * nearest-neighbour PixelCanvas.scale() so individual pixels stay razor-sharp.
 */
import { PixelCanvas, CLEAR, hex, mix, dither, makeRng, packSheet } from '../lib/pixel';

const PAL = {
  outline: hex('#2a1510'),
  darkBrown: hex('#4e2618'),
  skyTop: hex('#f6d89c'),
  skyMid: hex('#fce7b8'),
  skyLow: hex('#fff4d4'),
  cloudLight: hex('#fffaf0'),
  cloudShade: hex('#ecd4a6'),

  farLight: hex('#c4a482'),
  farMid: hex('#ab8a6a'),
  farDark: hex('#8e6e52'),

  midTeal: hex('#3b747a'),
  midTealLight: hex('#56959a'),
  midBrown: hex('#8c5a3e'),
  midBrownDark: hex('#6c422c'),
  midWin: hex('#d8f0ec'),

  nearSilhouette: hex('#482d24'),
  nearMid: hex('#643c2c'),
  nearWin: hex('#f2b85c'),

  sandLight: hex('#efc98c'),
  sandMid: hex('#d6a868'),
  sandDark: hex('#b5844a'),
  sandMortar: hex('#7b542e'),

  redLight: hex('#b6422c'),
  redMid: hex('#983220'),
  redDark: hex('#762216'),
  redMortar: hex('#48140d'),

  tealGlass: hex('#3f7f84'),
  tealGlassLight: hex('#6db4b6'),
  tealGlassDark: hex('#244e54'),
  storeAwningA: hex('#d44d2a'),
  storeAwningB: hex('#f5e5c0'),

  asphalt: hex('#363842'),
  asphaltDark: hex('#272932'),
  asphaltLine: hex('#f4c430'),
  sidewalk: hex('#9ea2a8'),
  sidewalkDark: hex('#727680'),

  taxiYellow: hex('#f8c41c'),
  taxiShade: hex('#d49810'),
  taxiHighlight: hex('#ffe670'),

  busBlue: hex('#2d6da8'),
  busBlueDark: hex('#1e4a76'),
  busCream: hex('#f6ecd2'),

  truckWhite: hex('#e8ecf2'),
  truckShade: hex('#b6c0ce'),
  truckCab: hex('#c8442a'),

  metalLight: hex('#8c96a4'),
  metalMid: hex('#5c6674'),
  metalDark: hex('#343c48'),

  amberLight: hex('#ffae22'),
  amberGlow: hex('#ffe67a'),
  greyArmor: hex('#4c5462'),
  greyArmorLight: hex('#768092'),
  greyArmorDark: hex('#2c323c'),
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

function paintBricks(
  pc: PixelCanvas,
  x0: number,
  y0: number,
  w: number,
  h: number,
  light: number,
  mid: number,
  dark: number,
  mortar: number,
  seed: number,
): void {
  const rng = makeRng(seed);
  pc.rect(x0, y0, w, h, mortar);
  for (let row = 0; row < Math.ceil(h / 4); row++) {
    const off = (row & 1) * 4;
    for (let col = 0; col < Math.ceil(w / 8) + 1; col++) {
      const bx = x0 + ((col * 8 + off) % w);
      const by = y0 + row * 4;
      const r = rng();
      const c = r < 0.25 ? light : r < 0.72 ? mid : dark;
      for (let dy = 0; dy < 3 && by + dy < y0 + h; dy++) {
        for (let dx = 0; dx < 7; dx++) {
          const px = x0 + ((bx - x0 + dx) % w);
          pc.set(px, by + dy, dy === 0 && rng() < 0.35 ? light : c);
        }
      }
    }
  }
}

function drawWindow(pc: PixelCanvas, x: number, y: number, w: number, h: number, frameColor: number): void {
  pc.rect(x, y, w, h, frameColor);
  pc.rect(x + 1, y + 1, w - 2, h - 2, PAL.tealGlassDark);
  pc.rect(x + 1, y + 1, w - 3, h - 4, PAL.tealGlass);
  pc.line(x + 2, y + 2, x + 2, y + h - 4, PAL.tealGlassLight);
  pc.set(x + 3, y + 2, PAL.tealGlassLight);
  hl(pc, x + 1, y + Math.floor(h / 2), w - 2, frameColor);
}

function buildSky(): PixelCanvas {
  const pc = new PixelCanvas(256, 512);
  for (let y = 0; y < pc.h; y++) {
    const t = y / (pc.h - 1);
    const base = t < 0.55 ? mix(PAL.skyTop, PAL.skyMid, t / 0.55) : mix(PAL.skyMid, PAL.skyLow, (t - 0.55) / 0.45);
    const band =
      t < 0.55
        ? mix(PAL.skyTop, PAL.skyMid, Math.min(1, t / 0.55 + 0.08))
        : mix(PAL.skyMid, PAL.skyLow, Math.min(1, (t - 0.55) / 0.45 + 0.08));
    for (let x = 0; x < pc.w; x++) {
      pc.set(x, y, dither(x, y, (y % 16) / 16) ? band : base);
    }
  }
  const clouds = [
    { x: 24, y: 74, w: 68, h: 16 },
    { x: 148, y: 118, w: 84, h: 18 },
    { x: 214, y: 58, w: 58, h: 14 },
  ];
  for (const cl of clouds) {
    for (let dx = 0; dx < cl.w; dx++) {
      const nx = (dx / cl.w) * 2 - 1;
      const dome = Math.round(cl.h * (1 - nx * nx * 0.85));
      for (let dy = 0; dy < dome; dy++) {
        const px = (cl.x + dx) % pc.w;
        const py = cl.y - dy;
        pc.set(px, py, dy < 3 ? PAL.cloudShade : PAL.cloudLight);
      }
    }
  }
  return pc.scale(2); // 512x1024
}

function buildBgFar(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const towers = [
    { x: 0, w: 34, h: 120 },
    { x: 32, w: 28, h: 168 },
    { x: 58, w: 42, h: 138 },
    { x: 98, w: 30, h: 190 },
    { x: 126, w: 38, h: 145 },
    { x: 162, w: 34, h: 176 },
    { x: 194, w: 36, h: 132 },
    { x: 228, w: 28, h: 156 },
  ];
  for (const t of towers) {
    const y0 = pc.h - t.h;
    pc.rect(t.x, y0, t.w, t.h, PAL.farMid);
    pc.rect(t.x, y0, 3, t.h, PAL.farLight);
    pc.rect(t.x + t.w - 4, y0, 4, t.h, PAL.farDark);
    hl(pc, t.x, y0, t.w, PAL.farLight);
    if (t.h > 165) {
      vl(pc, t.x + Math.floor(t.w / 2), y0 - 14, 14, PAL.farDark);
    }
  }
  return pc.scale(2); // 512x512
}

function buildBgMid(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const specs = [
    { x: 0, w: 44, h: 170, teal: true },
    { x: 42, w: 48, h: 142, teal: false },
    { x: 88, w: 50, h: 196, teal: true },
    { x: 136, w: 42, h: 158, teal: false },
    { x: 176, w: 44, h: 184, teal: true },
    { x: 218, w: 38, h: 150, teal: false },
  ];
  for (const b of specs) {
    const y0 = pc.h - b.h;
    const wall = b.teal ? PAL.midTeal : PAL.midBrown;
    const edge = b.teal ? PAL.midTealLight : PAL.farLight;
    const shadeCol = b.teal ? PAL.tealGlassDark : PAL.midBrownDark;
    pc.rect(b.x, y0, b.w, b.h, wall);
    pc.rect(b.x, y0, 3, b.h, edge);
    pc.rect(b.x + b.w - 4, y0, 4, b.h, shadeCol);
    hl(pc, b.x, y0, b.w, edge);
    for (let wy = y0 + 8; wy < pc.h - 10; wy += 10) {
      for (let wx = b.x + 6; wx < b.x + b.w - 8; wx += 8) {
        pc.rect(wx, wy, 4, 6, (wx + wy) % 3 === 0 ? PAL.midWin : shadeCol);
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildBgNear(): PixelCanvas {
  const pc = new PixelCanvas(256, 256, CLEAR);
  const blocks = [
    { x: 0, w: 64, h: 108, tank: true },
    { x: 64, w: 58, h: 128, tank: false },
    { x: 122, w: 72, h: 96, tank: true },
    { x: 194, w: 62, h: 120, tank: false },
  ];
  for (const b of blocks) {
    const y0 = pc.h - b.h;
    pc.rect(b.x, y0, b.w, b.h, PAL.nearSilhouette);
    pc.rect(b.x, y0, b.w, 4, PAL.nearMid);
    if (b.tank) {
      const tx = b.x + 14;
      vl(pc, tx + 3, y0 - 10, 10, PAL.nearSilhouette);
      vl(pc, tx + 15, y0 - 10, 10, PAL.nearSilhouette);
      pc.rect(tx, y0 - 22, 18, 12, PAL.nearMid);
      hl(pc, tx + 2, y0 - 23, 14, PAL.nearSilhouette);
    }
    for (let fy = y0 + 16; fy < pc.h - 16; fy += 18) {
      hl(pc, b.x + b.w - 14, fy, 14, PAL.darkBrown);
      pc.line(b.x + b.w - 12, fy, b.x + b.w - 3, fy + 16, PAL.darkBrown);
    }
    for (let wy = y0 + 12; wy < pc.h - 14; wy += 16) {
      for (let wx = b.x + 8; wx < b.x + b.w - 20; wx += 14) {
        if ((wx + wy) % 5 !== 0) {
          pc.rect(wx, wy, 7, 9, PAL.nearWin);
        }
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildCommercialTileset(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  const c0 = new PixelCanvas(32, 32);
  paintBricks(c0, 0, 0, 32, 32, PAL.sandLight, PAL.sandMid, PAL.sandDark, PAL.sandMortar, 201);
  cells.push(c0);

  const c1 = c0.clone();
  drawWindow(c1, 4, 4, 10, 11, PAL.darkBrown);
  drawWindow(c1, 18, 4, 10, 11, PAL.darkBrown);
  drawWindow(c1, 4, 18, 10, 11, PAL.darkBrown);
  drawWindow(c1, 18, 18, 10, 11, PAL.darkBrown);
  cells.push(c1);

  const c2 = c0.clone();
  c2.rect(0, 0, 32, 8, PAL.sandMid);
  for (let ax = 0; ax < 32; ax += 4) {
    c2.rect(ax, 8, 2, 6, PAL.storeAwningA);
    c2.rect(ax + 2, 8, 2, 6, PAL.storeAwningB);
  }
  hl(c2, 0, 14, 32, PAL.outline);
  drawWindow(c2, 3, 16, 26, 14, PAL.darkBrown);
  cells.push(c2);

  const c3 = new PixelCanvas(32, 32, CLEAR);
  c3.rect(0, 0, 32, 3, PAL.sandLight);
  hl(c3, 0, 0, 32, PAL.outline);
  c3.rect(0, 3, 32, 4, PAL.darkBrown);
  paintBricks(c3, 0, 7, 32, 25, PAL.sandLight, PAL.sandMid, PAL.sandDark, PAL.sandMortar, 204);
  for (let x = 2; x < 32; x += 6) {
    c3.rect(x, 4, 3, 3, PAL.sandLight);
  }
  cells.push(c3);

  const c4 = c0.clone();
  c4.rect(0, 0, 32, 32, PAL.midBrown);
  drawWindow(c4, 3, 3, 11, 26, PAL.sandLight);
  drawWindow(c4, 18, 3, 11, 26, PAL.sandLight);
  hl(c4, 0, 0, 32, PAL.sandLight);
  hl(c4, 0, 31, 32, PAL.darkBrown);
  cells.push(c4);

  const c5 = c0.clone();
  c5.rect(0, 0, 2, 32, PAL.outline);
  c5.rect(2, 0, 3, 32, PAL.sandLight);
  cells.push(c5);

  const c6 = c0.clone();
  c6.rect(27, 0, 3, 32, PAL.sandDark);
  c6.rect(30, 0, 2, 32, PAL.outline);
  cells.push(c6);

  const c7 = new PixelCanvas(32, 32, CLEAR);
  c7.rect(0, 0, 32, 4, PAL.sandLight);
  hl(c7, 0, 0, 32, PAL.outline);
  c7.rect(0, 4, 32, 28, PAL.midBrown);
  hl(c7, 0, 7, 32, PAL.darkBrown);
  cells.push(c7);

  return packRow(cells.map((c) => c.scale(2))); // 512x64
}

function buildApartmentTileset(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  const c0 = new PixelCanvas(32, 32);
  paintBricks(c0, 0, 0, 32, 32, PAL.redLight, PAL.redMid, PAL.redDark, PAL.redMortar, 301);
  cells.push(c0);

  const c1 = c0.clone();
  drawWindow(c1, 4, 3, 9, 12, PAL.outline);
  drawWindow(c1, 19, 3, 9, 12, PAL.outline);
  drawWindow(c1, 4, 17, 9, 12, PAL.outline);
  drawWindow(c1, 19, 17, 9, 12, PAL.outline);
  cells.push(c1);

  const c2 = c1.clone();
  c2.rect(2, 13, 28, 3, PAL.metalDark);
  hl(c2, 2, 11, 28, PAL.metalLight);
  for (let bx = 4; bx <= 28; bx += 4) {
    vl(c2, bx, 11, 4, PAL.metalMid);
  }
  cells.push(c2);

  const c3 = new PixelCanvas(32, 32, CLEAR);
  c3.rect(0, 0, 32, 3, PAL.sandMid);
  hl(c3, 0, 0, 32, PAL.outline);
  c3.rect(0, 3, 32, 3, PAL.darkBrown);
  paintBricks(c3, 0, 6, 32, 26, PAL.redLight, PAL.redMid, PAL.redDark, PAL.redMortar, 304);
  cells.push(c3);

  const c4 = c1.clone();
  c4.rect(0, 8, 5, 4, PAL.metalLight);
  c4.rect(27, 8, 5, 4, PAL.metalLight);
  c4.rect(0, 22, 5, 4, PAL.metalLight);
  c4.rect(27, 22, 5, 4, PAL.metalLight);
  cells.push(c4);

  const c5 = c0.clone();
  c5.rect(0, 0, 2, 32, PAL.outline);
  c5.rect(2, 0, 2, 32, PAL.redLight);
  cells.push(c5);

  const c6 = c0.clone();
  c6.rect(28, 0, 2, 32, PAL.redDark);
  c6.rect(30, 0, 2, 32, PAL.outline);
  cells.push(c6);

  const c7 = c0.clone();
  c7.rect(8, 8, 16, 24, PAL.darkBrown);
  c7.rect(10, 10, 12, 22, PAL.tealGlassDark);
  vl(c7, 16, 10, 22, PAL.sandLight);
  cells.push(c7);

  return packRow(cells.map((c) => c.scale(2))); // 512x64
}

function buildStreetTiles(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  const r0 = new PixelCanvas(16, 16, PAL.asphalt);
  for (let y = 0; y < 16; y += 2) {
    for (let x = y & 2; x < 16; x += 4) r0.set(x, y, PAL.asphaltDark);
  }
  hl(r0, 0, 0, 16, PAL.outline);
  r0.rect(2, 7, 8, 2, PAL.asphaltLine);
  cells.push(r0);

  const r1 = new PixelCanvas(16, 16, PAL.sidewalk);
  hl(r1, 0, 0, 16, PAL.outline);
  hl(r1, 0, 1, 16, hex('#c4c8ce'));
  vl(r1, 8, 1, 15, PAL.sidewalkDark);
  r1.rect(0, 12, 16, 4, PAL.sidewalkDark);
  cells.push(r1);

  const r2 = r0.clone();
  r2.rect(2, 3, 12, 3, PAL.cloudLight);
  r2.rect(2, 10, 12, 3, PAL.cloudLight);
  cells.push(r2);

  const r3 = r1.clone();
  r3.rect(4, 2, 8, 4, PAL.metalDark);
  for (let gx = 5; gx < 12; gx += 2) vl(r3, gx, 2, 4, PAL.metalLight);
  cells.push(r3);

  const r4 = r1.clone();
  r4.rect(0, 0, 2, 16, PAL.outline);
  cells.push(r4);

  const r5 = r1.clone();
  r5.rect(14, 0, 2, 16, PAL.outline);
  cells.push(r5);

  return packRow(cells.map((c) => c.scale(2))); // 192x32
}

function buildTaxi(): PixelCanvas {
  const pc = new PixelCanvas(64, 32, CLEAR);
  pc.rect(26, 4, 10, 3, PAL.amberGlow);
  pc.frame(26, 4, 10, 3, PAL.outline);
  pc.rect(15, 7, 30, 9, PAL.taxiYellow);
  hl(pc, 15, 7, 30, PAL.outline);
  hl(pc, 16, 8, 28, PAL.taxiHighlight);
  pc.rect(17, 9, 11, 6, PAL.tealGlassDark);
  pc.rect(30, 9, 12, 6, PAL.tealGlassDark);
  pc.line(18, 10, 20, 13, PAL.tealGlassLight);
  pc.line(31, 10, 33, 13, PAL.tealGlassLight);
  pc.rect(4, 16, 56, 10, PAL.taxiYellow);
  pc.frame(4, 15, 56, 11, PAL.outline);
  pc.rect(5, 22, 54, 3, PAL.taxiShade);
  for (let cx = 14; cx < 46; cx += 4) {
    pc.rect(cx, 19, 2, 2, PAL.outline);
    pc.rect(cx + 2, 21, 2, 2, PAL.outline);
  }
  pc.rect(57, 17, 3, 3, PAL.amberGlow);
  pc.rect(4, 17, 2, 3, PAL.redLight);
  for (const wx of [14, 48]) {
    pc.disc(wx, 26, 5, PAL.outline);
    pc.disc(wx, 26, 3, PAL.greyArmorLight);
  }
  return pc.scale(2);
}

function buildBus(): PixelCanvas {
  const pc = new PixelCanvas(112, 40, CLEAR);
  pc.rect(4, 4, 104, 30, PAL.busCream);
  pc.frame(4, 4, 104, 30, PAL.outline);
  hl(pc, 5, 5, 102, PAL.cloudLight);
  pc.rect(5, 19, 102, 14, PAL.busBlue);
  pc.rect(5, 28, 102, 5, PAL.busBlueDark);
  for (let wx = 8; wx < 92; wx += 13) {
    pc.rect(wx, 8, 10, 9, PAL.tealGlassDark);
    pc.line(wx + 1, 9, wx + 3, 15, PAL.tealGlassLight);
  }
  pc.rect(96, 8, 10, 12, PAL.tealGlass);
  pc.rect(105, 24, 3, 4, PAL.amberGlow);
  for (const wx of [22, 86]) {
    pc.disc(wx, 34, 6, PAL.outline);
    pc.disc(wx, 34, 3, PAL.metalLight);
  }
  return pc.scale(2);
}

function buildTruck(): PixelCanvas {
  const pc = new PixelCanvas(88, 40, CLEAR);
  pc.rect(4, 5, 58, 26, PAL.truckWhite);
  pc.frame(4, 5, 58, 26, PAL.outline);
  pc.rect(5, 25, 56, 5, PAL.truckShade);
  hl(pc, 5, 6, 56, PAL.cloudLight);
  pc.rect(62, 12, 22, 19, PAL.truckCab);
  pc.frame(62, 12, 22, 19, PAL.outline);
  pc.rect(67, 14, 14, 8, PAL.tealGlassDark);
  pc.line(69, 15, 72, 20, PAL.tealGlassLight);
  pc.rect(81, 24, 3, 3, PAL.amberGlow);
  pc.rect(6, 30, 76, 3, PAL.metalDark);
  for (const wx of [18, 46, 73]) {
    pc.disc(wx, 34, 5, PAL.outline);
    pc.disc(wx, 34, 2, PAL.metalLight);
  }
  return pc.scale(2);
}

function buildFireEscape(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  for (let i = 0; i < 4; i++) {
    const c = new PixelCanvas(32, 24, CLEAR);
    c.rect(0, 18, 32, 4, PAL.metalDark);
    hl(c, 0, 18, 32, PAL.metalLight);
    hl(c, 0, 10, 32, PAL.metalMid);
    for (let px = 1; px < 32; px += 6) {
      vl(c, px, 10, 8, PAL.metalMid);
    }
    if (i === 1 || i === 2) {
      c.line(4, 2, 24, 18, PAL.metalLight);
      c.line(8, 2, 28, 18, PAL.metalDark);
      for (let s = 0; s < 4; s++) {
        hl(c, 6 + s * 5, 4 + s * 4, 6, PAL.metalLight);
      }
    }
    if (i === 3) {
      vl(c, 11, 0, 24, PAL.metalLight);
      vl(c, 20, 0, 24, PAL.metalLight);
      for (let ly = 2; ly < 24; ly += 4) hl(c, 11, ly, 9, PAL.metalMid);
    }
    cells.push(c.scale(2));
  }
  return packRow(cells); // 256x48
}

function buildBillboard(): PixelCanvas {
  const pc = new PixelCanvas(80, 48, CLEAR);
  pc.rect(14, 32, 4, 16, PAL.metalDark);
  pc.rect(62, 32, 4, 16, PAL.metalDark);
  pc.line(18, 33, 28, 46, PAL.metalMid);
  pc.line(62, 33, 52, 46, PAL.metalMid);
  pc.rect(4, 4, 72, 29, PAL.metalDark);
  pc.frame(4, 4, 72, 29, PAL.outline);
  pc.rect(7, 7, 66, 23, PAL.tealGlassDark);
  pc.disc(24, 18, 8, PAL.amberLight);
  pc.rect(36, 12, 32, 4, PAL.taxiYellow);
  pc.rect(36, 19, 24, 4, PAL.storeAwningA);
  pc.rect(7, 24, 66, 6, PAL.busBlue);
  pc.rect(16, 1, 5, 3, PAL.amberGlow);
  pc.rect(58, 1, 5, 3, PAL.amberGlow);
  return pc.scale(2);
}

function buildStreetProps(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  const p0 = new PixelCanvas(24, 32, CLEAR);
  p0.rect(10, 12, 4, 20, PAL.metalDark);
  p0.rect(8, 2, 8, 13, PAL.greyArmorDark);
  p0.frame(8, 2, 8, 13, PAL.outline);
  p0.rect(10, 4, 4, 2, PAL.redLight);
  p0.rect(10, 7, 4, 2, PAL.amberLight);
  p0.rect(10, 10, 4, 2, hex('#40d860'));
  cells.push(p0);

  const p1 = new PixelCanvas(24, 32, CLEAR);
  p1.rect(10, 6, 3, 26, PAL.metalDark);
  p1.rect(10, 4, 10, 3, PAL.metalMid);
  p1.rect(16, 7, 5, 3, PAL.amberGlow);
  cells.push(p1);

  const p2 = new PixelCanvas(24, 32, CLEAR);
  p2.rect(6, 18, 12, 14, PAL.midTeal);
  p2.frame(6, 18, 12, 14, PAL.outline);
  p2.rect(5, 16, 14, 3, PAL.metalLight);
  cells.push(p2);

  const p3 = new PixelCanvas(24, 32, CLEAR);
  p3.rect(2, 20, 20, 3, PAL.sandMid);
  p3.rect(2, 25, 20, 3, PAL.sandDark);
  p3.rect(4, 20, 2, 12, PAL.metalDark);
  p3.rect(18, 20, 2, 12, PAL.metalDark);
  cells.push(p3);

  const p4 = new PixelCanvas(24, 32, CLEAR);
  p4.rect(7, 17, 10, 15, PAL.busBlue);
  p4.frame(7, 17, 10, 15, PAL.outline);
  p4.rect(8, 15, 8, 3, PAL.busBlueDark);
  hl(p4, 9, 20, 6, PAL.cloudLight);
  cells.push(p4);

  const p5 = new PixelCanvas(24, 32, CLEAR);
  p5.rect(3, 14, 18, 18, PAL.metalMid);
  p5.frame(3, 14, 18, 18, PAL.outline);
  p5.rect(6, 17, 12, 11, PAL.metalDark);
  for (let y = 19; y <= 25; y += 3) hl(p5, 7, y, 10, PAL.metalLight);
  cells.push(p5);

  return packRow(cells.map((c) => c.scale(2))); // 288x64
}

function buildRooftopEnemy(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32, CLEAR);
    const bob = f % 2;
    const legA = f < 3 ? -2 : 2;
    const legB = -legA;
    c.rect(10, 7 + bob, 12, 8, PAL.greyArmor);
    c.frame(10, 7 + bob, 12, 8, PAL.outline);
    c.rect(11, 10 + bob, 6, 3, PAL.amberLight);
    c.rect(12, 11 + bob, 2, 1, PAL.amberGlow);
    c.rect(9, 15 + bob, 14, 9, PAL.greyArmorDark);
    c.frame(9, 15 + bob, 14, 9, PAL.outline);
    c.rect(11, 16 + bob, 10, 4, PAL.greyArmorLight);
    c.rect(13, 18 + bob, 3, 2, PAL.amberLight);
    vl(c, 19, 3 + bob, 4, PAL.metalLight);
    c.rect(18, 2 + bob, 3, 2, PAL.amberGlow);
    c.rect(11 + legA, 24, 4, 6, PAL.greyArmor);
    c.rect(17 + legB, 24, 4, 6, PAL.greyArmorDark);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function drawHeroScaleRef(pc: PixelCanvas, x: number, y: number, swingPose = false): void {
  const red = hex('#e22d2d');
  const blue = hex('#244ed0');
  if (swingPose) {
    pc.rect(x - 4, y - 8, 8, 7, red);
    pc.rect(x - 4, y - 1, 7, 7, blue);
    pc.rect(x - 2, y - 1, 4, 6, red);
    pc.set(x + 2, y - 6, PAL.cloudLight);
    pc.line(x + 3, y - 7, x + 28, y - 34, PAL.cloudLight);
  } else {
    pc.rect(x - 3, y - 14, 7, 6, red);
    pc.rect(x - 3, y - 8, 7, 6, blue);
    pc.rect(x - 1, y - 8, 3, 5, red);
    pc.rect(x - 3, y - 2, 3, 4, red);
    pc.rect(x + 1, y - 2, 3, 4, red);
    pc.set(x + 1, y - 12, PAL.cloudLight);
  }
}

function buildConceptPortrait(): PixelCanvas {
  const pc = new PixelCanvas(270, 480);
  const sky = buildSky();
  for (let y = 0; y < 480; y++) {
    for (let x = 0; x < 270; x++) {
      pc.set(x, y, sky.get((x * 2) % sky.w, Math.min(sky.h - 1, y * 2)));
    }
  }
  pc.rect(12, 210, 48, 220, PAL.farMid);
  pc.rect(72, 180, 56, 250, PAL.midTeal);
  pc.rect(142, 195, 52, 235, PAL.midBrown);
  pc.rect(204, 175, 54, 255, PAL.midTeal);
  paintBricks(pc, 0, 260, 96, 170, PAL.sandLight, PAL.sandMid, PAL.sandDark, PAL.sandMortar, 701);
  pc.rect(18, 226, 60, 24, PAL.metalDark);
  pc.rect(21, 229, 54, 18, PAL.tealGlassDark);
  pc.disc(34, 238, 6, PAL.amberLight);
  for (let fy = 286; fy < 410; fy += 26) {
    pc.rect(92, fy, 18, 3, PAL.metalDark);
    hl(pc, 92, fy - 5, 18, PAL.metalLight);
  }
  paintBricks(pc, 184, 290, 86, 140, PAL.redLight, PAL.redMid, PAL.redDark, PAL.redMortar, 702);
  drawWindow(pc, 196, 308, 16, 22, PAL.outline);
  drawWindow(pc, 226, 308, 16, 22, PAL.outline);
  pc.rect(0, 428, 270, 52, PAL.asphalt);
  hl(pc, 0, 428, 270, PAL.sidewalk);
  pc.rect(28, 434, 46, 16, PAL.taxiYellow);
  pc.rect(118, 430, 74, 20, PAL.busBlue);
  pc.rect(118, 422, 74, 8, PAL.busCream);
  drawHeroScaleRef(pc, 134, 290, true);
  return pc.scale(4); // 1080x1920
}

function buildPreview(): PixelCanvas {
  const pc = new PixelCanvas(320, 180);
  const sky = buildSky();
  for (let y = 0; y < 180; y++) {
    for (let x = 0; x < 320; x++) {
      pc.set(x, y, sky.get((x + 40) % sky.w, Math.min(sky.h - 1, y * 4)));
    }
  }
  pc.rect(72, 46, 44, 110, PAL.midTeal);
  pc.rect(128, 34, 52, 122, PAL.midBrown);
  pc.rect(192, 52, 46, 104, PAL.midTeal);
  paintBricks(pc, 0, 52, 68, 108, PAL.sandLight, PAL.sandMid, PAL.sandDark, PAL.sandMortar, 801);
  drawWindow(pc, 12, 68, 18, 22, PAL.darkBrown);
  drawWindow(pc, 38, 68, 18, 22, PAL.darkBrown);
  paintBricks(pc, 246, 38, 74, 122, PAL.redLight, PAL.redMid, PAL.redDark, PAL.redMortar, 802);
  drawWindow(pc, 260, 56, 18, 22, PAL.outline);
  drawWindow(pc, 288, 56, 18, 22, PAL.outline);
  pc.rect(0, 154, 320, 26, PAL.asphalt);
  hl(pc, 0, 154, 320, PAL.sidewalk);
  pc.rect(88, 146, 42, 14, PAL.taxiYellow);
  pc.rect(166, 140, 66, 20, PAL.busBlue);
  pc.rect(166, 134, 66, 6, PAL.busCream);
  drawHeroScaleRef(pc, 160, 92, true);
  return pc.scale(4); // 1280x720
}

export function buildMission02Assets(): Record<string, PixelCanvas> {
  return {
    concept_portrait: buildConceptPortrait(),
    preview: buildPreview(),
    sky: buildSky(),
    bg_far: buildBgFar(),
    bg_mid: buildBgMid(),
    bg_near: buildBgNear(),
    commercial_buildings: buildCommercialTileset(),
    apartment_buildings: buildApartmentTileset(),
    street_tiles: buildStreetTiles(),
    taxi: buildTaxi(),
    bus: buildBus(),
    truck: buildTruck(),
    fire_escape: buildFireEscape(),
    billboard: buildBillboard(),
    street_props: buildStreetProps(),
    rooftop_enemy: buildRooftopEnemy(),
  };
}
