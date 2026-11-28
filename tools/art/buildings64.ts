/**
 * Retro 16-bit pixel-art buildings, seamless tiles and rooftop props matching
 * the attached foreground reference architecture.
 *
 * All tileable sprites wrap seamlessly modulo width/height before 2x nearest
 * neighbour scaling.
 */
import { PixelCanvas, hex, mix, makeRng, packSheet } from '../lib/pixel';

// Reference-matched warm foreground brick & sandstone palette
const BRICK_PAL = {
  light: hex('#e07b42'),
  mid: hex('#c85e2e'),
  dark: hex('#a84620'),
  deep: hex('#863315'),
  mortar: hex('#562010'),
  trimLight: hex('#f0b06e'),
  trimMid: hex('#cf8244'),
  trimDark: hex('#7a3418'),
  winBg: hex('#0b0910'),
  winGlint: hex('#1e2030'),
  mullion: hex('#422014'),
};

const TERRACOTTA_PAL = {
  light: hex('#c45834'),
  mid: hex('#aa4425'),
  dark: hex('#8c3219'),
  deep: hex('#6e2310'),
  mortar: hex('#46160a'),
  trimLight: hex('#e8c490'),
  trimMid: hex('#c49862'),
  trimDark: hex('#7c5634'),
  winBg: hex('#09080f'),
  winGlint: hex('#1c2032'),
  mullion: hex('#4e301e'),
};

const SANDSTONE_PAL = {
  light: hex('#f0ce96'),
  mid: hex('#dab074'),
  dark: hex('#be8e52'),
  deep: hex('#9e703c'),
  mortar: hex('#764f2a'),
  trimLight: hex('#ffebc0'),
  trimMid: hex('#e4bc80'),
  trimDark: hex('#8c6036'),
  winBg: hex('#0b0a12'),
  winGlint: hex('#222638'),
  mullion: hex('#563a24'),
};

const INDUSTRIAL_PAL = {
  light: hex('#a84830'),
  mid: hex('#8c3724'),
  dark: hex('#70291a'),
  deep: hex('#561e12'),
  mortar: hex('#38130c'),
  trimLight: hex('#a8b0bc'),
  trimMid: hex('#747e8c'),
  trimDark: hex('#424854'),
  rust: hex('#b85224'),
  winBg: hex('#0b0d14'),
  winGlint: hex('#283446'),
  mullion: hex('#383e48'),
};

type WallPalette = typeof BRICK_PAL;

/**
 * Paint seamless bricks on a PixelCanvas of logical dimensions (bw=8, bh=4 -> wraps on multiples of 8x8).
 */
function paintSeamlessBricks(pc: PixelCanvas, pal: WallPalette, seed: number, bw = 8, bh = 4) {
  const rng = makeRng(seed);
  pc.fill(pal.mortar);
  const courses = Math.ceil(pc.h / bh);
  const cols = Math.ceil(pc.w / bw);
  for (let row = 0; row < courses; row++) {
    const offset = row % 2 === 1 ? bw / 2 : 0;
    for (let col = 0; col < cols; col++) {
      const r = rng();
      const base = r < 0.2 ? pal.light : r < 0.72 ? pal.mid : r < 0.92 ? pal.dark : pal.deep;
      const y0 = row * bh;
      for (let dy = 0; dy < bh - 1; dy++) {
        const yy = (y0 + dy) % pc.h;
        for (let dx = 0; dx < bw - 1; dx++) {
          const xx = (col * bw + offset + dx) % pc.w;
          let c = base;
          if (dy === 0 && rng() < 0.65) c = mix(base, pal.light, 0.3);
          if (rng() < 0.06) c = pal.dark;
          pc.put(xx, yy, c);
        }
      }
    }
  }
}

/** Paint a narrow reference-style vertical window inside a 32x32 logical cell. */
function paintNarrowWindow(pc: PixelCanvas, ox: number, oy: number, w: number, h: number, pal: WallPalette) {
  // Top lintel & bottom sill
  pc.rect(ox - 1, oy - 2, w + 2, 2, pal.trimMid);
  pc.hline(ox - 1, ox + w, oy - 2, pal.trimLight);
  pc.rect(ox - 1, oy + h, w + 2, 2, pal.trimMid);
  pc.hline(ox - 1, ox + w, oy + h + 1, pal.trimDark);
  // Dark outer recess + deep black interior
  pc.rect(ox, oy, w, h, pal.trimDark);
  pc.rect(ox + 1, oy + 1, w - 2, h - 2, pal.winBg);
  // Subtle top reflection pixel
  pc.rect(ox + 2, oy + 2, Math.max(1, Math.floor((w - 4) / 2)), 2, pal.winGlint);
  // Central dark brown vertical divider + horizontal transom
  const mx = ox + Math.floor(w / 2);
  pc.vline(mx, oy + 1, oy + h - 2, pal.mullion);
  pc.hline(ox + 1, ox + w - 2, oy + Math.floor(h / 2), pal.mullion);
}

// ---------------------------------------------------------------------------
// 5 Building Tile Sheets (exact prompt dimensions)
// ---------------------------------------------------------------------------

/** 1. tile_brick_wall.png: 64x64 seamless H+V */
export function buildTileBrickWall(): PixelCanvas {
  const pc = new PixelCanvas(32, 32);
  paintSeamlessBricks(pc, BRICK_PAL, 101);
  return pc.scale(2);
}

/** 2. tile_brick_window.png: 64x64 seamless H+V matching tile_brick_wall brick rhythm */
export function buildTileBrickWindow(): PixelCanvas {
  const pc = new PixelCanvas(32, 32);
  paintSeamlessBricks(pc, BRICK_PAL, 101);
  // Narrow vertical window centered in 32x32 (12x22 logical -> 24x44 scaled)
  paintNarrowWindow(pc, 10, 5, 12, 22, BRICK_PAL);
  return pc.scale(2);
}

/**
 * 3. tile_rooftop_cornice.png: 192x32 (6 x 32x32 cells).
 * Tile 1: Left rooftop edge
 * Tile 2: Repeatable straight middle
 * Tile 3: Right rooftop edge
 * Tile 4: Decorative left cornice
 * Tile 5: Decorative middle cornice
 * Tile 6: Decorative right cornice
 */
export function buildTileRooftopCornice(): PixelCanvas {
  const makeCell = (kind: 'left' | 'mid' | 'right', deco: boolean): PixelCanvas => {
    const pc = new PixelCanvas(16, 16);
    const xStart = kind === 'left' ? 1 : 0;
    const xEnd = kind === 'right' ? 14 : 15;
    // Top cap (y=0..2) aligned cleanly across all 6 tiles
    pc.hline(xStart, xEnd, 0, BRICK_PAL.trimLight);
    pc.hline(xStart, xEnd, 1, BRICK_PAL.trimMid);
    pc.hline(xStart, xEnd, 2, BRICK_PAL.trimDark);
    if (deco) {
      // Protruding dentil frieze (y=3..7) + brick band underneath (y=8..13)
      pc.rect(xStart, 3, xEnd - xStart + 1, 3, BRICK_PAL.trimMid);
      for (let x = xStart; x <= xEnd; x++) {
        pc.put(x, 4, x % 2 === 0 ? BRICK_PAL.trimLight : BRICK_PAL.trimDark);
      }
      pc.hline(xStart, xEnd, 6, BRICK_PAL.mortar);
      const brickStart = kind === 'left' ? 2 : 0;
      const brickEnd = kind === 'right' ? 13 : 15;
      pc.rect(brickStart, 7, brickEnd - brickStart + 1, 5, BRICK_PAL.mid);
      for (let x = brickStart; x <= brickEnd; x += 4) pc.put(x, 8, BRICK_PAL.mortar);
      pc.hline(brickStart, brickEnd, 11, BRICK_PAL.mortar);
    } else {
      // Straight rooftop ledge (y=3..9)
      pc.rect(xStart, 3, xEnd - xStart + 1, 2, BRICK_PAL.mid);
      pc.hline(xStart, xEnd, 5, BRICK_PAL.trimDark);
      const brickStart = kind === 'left' ? 2 : 0;
      const brickEnd = kind === 'right' ? 13 : 15;
      pc.rect(brickStart, 6, brickEnd - brickStart + 1, 4, BRICK_PAL.dark);
      pc.hline(brickStart, brickEnd, 9, BRICK_PAL.mortar);
    }
    // Crisp dark edge outlines on left/right caps
    if (kind === 'left') pc.vline(0, 0, deco ? 11 : 9, BRICK_PAL.mortar);
    if (kind === 'right') pc.vline(15, 0, deco ? 11 : 9, BRICK_PAL.mortar);
    return pc.scale(2);
  };

  return packSheet(
    [
      makeCell('left', false),
      makeCell('mid', false),
      makeCell('right', false),
      makeCell('left', true),
      makeCell('mid', true),
      makeCell('right', true),
    ],
    6,
  );
}

/**
 * 4. tile_building_edges.png: 128x32 (4 x 32x32 cells, seamless vertically).
 * Tile 1: Left vertical brick wall edge
 * Tile 2: Right vertical brick wall edge
 * Tile 3: Left decorative sandstone column
 * Tile 4: Right decorative sandstone column
 */
export function buildTileBuildingEdges(): PixelCanvas {
  const makeBrickEdge = (isLeft: boolean): PixelCanvas => {
    const pc = new PixelCanvas(16, 16);
    const bx0 = isLeft ? 4 : 0;
    const bw = 12;
    for (let y = 0; y < 16; y++) {
      const row = Math.floor(y / 4);
      for (let i = 0; i < bw; i++) {
        const x = bx0 + i;
        const isMortar = y % 4 === 3 || (i + (row % 2 ? 3 : 0)) % 6 === 5;
        let c = isMortar ? BRICK_PAL.mortar : BRICK_PAL.mid;
        if (!isMortar && y % 4 === 0) c = BRICK_PAL.light;
        if (isLeft && i === 0) c = BRICK_PAL.mortar;
        if (!isLeft && i === bw - 1) c = BRICK_PAL.mortar;
        if (isLeft && i === 1 && !isMortar) c = BRICK_PAL.trimMid;
        if (!isLeft && i === bw - 2 && !isMortar) c = BRICK_PAL.dark;
        pc.put(x, y, c);
      }
    }
    return pc.scale(2);
  };

  const makeColumn = (isLeft: boolean): PixelCanvas => {
    const pc = new PixelCanvas(16, 16);
    const x0 = isLeft ? 3 : 1;
    for (let y = 0; y < 16; y++) {
      const joint = y % 8 === 7;
      for (let i = 0; i < 12; i++) {
        const x = x0 + i;
        let c = SANDSTONE_PAL.mid;
        if (i === 0 || i === 11) c = SANDSTONE_PAL.mortar;
        else if (joint) c = SANDSTONE_PAL.trimDark;
        else if (i === 1 || i === 4 || i === 8) c = SANDSTONE_PAL.trimLight;
        else if (i === 5 || i === 9) c = SANDSTONE_PAL.dark;
        pc.put(x, y, c);
      }
    }
    return pc.scale(2);
  };

  return packSheet([makeBrickEdge(true), makeBrickEdge(false), makeColumn(true), makeColumn(false)], 4);
}

/**
 * 5. tile_platforms.png: 192x32 (6 x 32x32 cells).
 * 1..3: Metal construction platform (left, mid, right)
 * 4..6: Concrete rooftop platform (left, mid, right)
 */
export function buildTilePlatforms(): PixelCanvas {
  const makeMetal = (kind: 'left' | 'mid' | 'right'): PixelCanvas => {
    const pc = new PixelCanvas(16, 16);
    const xs = kind === 'left' ? 1 : 0;
    const xe = kind === 'right' ? 14 : 15;
    pc.hline(xs, xe, 0, hex('#c4ccd6'));
    pc.rect(xs, 1, xe - xs + 1, 3, hex('#7a8494'));
    pc.hline(xs, xe, 4, hex('#3a404c'));
    // Open truss bracing underneath
    for (let x = xs; x <= xe; x++) {
      if ((x + 1) % 4 === 0) pc.put(x, 2, hex('#3a404c'));
      if (x % 8 === 0 || x % 8 === 7) pc.put(x, 5, hex('#58606e'));
      if (x % 8 === 1 || x % 8 === 6) pc.put(x, 6, hex('#58606e'));
      if (x % 8 === 2 || x % 8 === 5) pc.put(x, 7, hex('#58606e'));
    }
    pc.hline(xs, xe, 8, hex('#4a505e'));
    if (kind === 'left') pc.vline(0, 0, 8, hex('#20242c'));
    if (kind === 'right') pc.vline(15, 0, 8, hex('#20242c'));
    return pc.scale(2);
  };

  const makeConcrete = (kind: 'left' | 'mid' | 'right'): PixelCanvas => {
    const pc = new PixelCanvas(16, 16);
    const xs = kind === 'left' ? 1 : 0;
    const xe = kind === 'right' ? 14 : 15;
    pc.hline(xs, xe, 0, hex('#e6dcc8'));
    pc.rect(xs, 1, xe - xs + 1, 4, hex('#b6ac98'));
    pc.rect(xs, 5, xe - xs + 1, 3, hex('#847a6a'));
    pc.hline(xs, xe, 8, hex('#4c4238'));
    for (let x = xs + 2; x <= xe - 2; x += 5) {
      pc.put(x, 2, hex('#968c7a'));
      pc.put(x + 1, 6, hex('#685e50'));
    }
    if (kind === 'left') pc.vline(0, 0, 8, hex('#302822'));
    if (kind === 'right') pc.vline(15, 0, 8, hex('#302822'));
    return pc.scale(2);
  };

  return packSheet(
    [makeMetal('left'), makeMetal('mid'), makeMetal('right'), makeConcrete('left'), makeConcrete('mid'), makeConcrete('right')],
    6,
  );
}

// ---------------------------------------------------------------------------
// 6 Complete Standalone Buildings (front-facing orthographic, transparent bg)
// ---------------------------------------------------------------------------

function addRoofCornice(pc: PixelCanvas, w: number, pal: WallPalette, height = 8) {
  pc.hline(0, w - 1, 0, pal.trimLight);
  pc.rect(0, 1, w, 2, pal.trimMid);
  pc.hline(0, w - 1, 3, pal.trimDark);
  pc.rect(1, 4, w - 2, height - 4, pal.trimMid);
  for (let x = 2; x < w - 2; x += 4) {
    pc.rect(x, 4, 2, 3, pal.trimLight);
    pc.rect(x + 2, 4, 2, 3, pal.trimDark);
  }
  pc.hline(1, w - 2, height, pal.mortar);
  // Crisp outer cornice outlines
  pc.vline(0, 0, 3, pal.mortar);
  pc.vline(w - 1, 0, 3, pal.mortar);
}

/** 1. building_apartment.png: 256x512 (~10 floors, 4 window columns) */
export function buildApartment(): PixelCanvas {
  const W = 128;
  const H = 256;
  const pc = new PixelCanvas(W, H);
  // Main brick body inset by 2px so top cornice protrudes cleanly
  const body = new PixelCanvas(W - 4, H - 8);
  paintSeamlessBricks(body, BRICK_PAL, 202);
  pc.blit(body, 2, 8);
  // Side outlines
  pc.vline(1, 8, H - 1, BRICK_PAL.mortar);
  pc.vline(W - 2, 8, H - 1, BRICK_PAL.mortar);

  // 10 floors x 4 window columns
  const floors = 10;
  const floorH = 24;
  for (let f = 0; f < floors; f++) {
    const fy = 12 + f * floorH;
    // Horizontal floor string course
    pc.hline(2, W - 3, fy - 2, BRICK_PAL.trimMid);
    pc.hline(2, W - 3, fy - 1, BRICK_PAL.mortar);
    for (let col = 0; col < 4; col++) {
      const wx = 12 + col * 28;
      paintNarrowWindow(pc, wx, fy + 3, 14, 15, BRICK_PAL);
    }
  }
  addRoofCornice(pc, W, BRICK_PAL, 8);
  return pc.scale(2);
}

/** 2. building_skyscraper.png: 192x768 (~18 floors, 3 narrow window columns) */
export function buildSkyscraper(): PixelCanvas {
  const W = 96;
  const H = 384;
  const pc = new PixelCanvas(W, H);
  const body = new PixelCanvas(W - 4, H - 7);
  paintSeamlessBricks(body, BRICK_PAL, 303);
  pc.blit(body, 2, 7);
  pc.vline(1, 7, H - 1, BRICK_PAL.mortar);
  pc.vline(W - 2, 7, H - 1, BRICK_PAL.mortar);
  // Subtle vertical brick pilasters between columns
  for (const px of [4, 33, 61, W - 6]) {
    pc.vline(px, 8, H - 1, BRICK_PAL.dark);
    pc.vline(px + 1, 8, H - 1, BRICK_PAL.deep);
  }
  // 18 floors x 3 window columns
  for (let f = 0; f < 18; f++) {
    const fy = 11 + f * 20;
    pc.hline(2, W - 3, fy - 1, BRICK_PAL.trimDark);
    for (let col = 0; col < 3; col++) {
      paintNarrowWindow(pc, 11 + col * 28, fy + 2, 12, 13, BRICK_PAL);
    }
  }
  addRoofCornice(pc, W, BRICK_PAL, 7);
  return pc.scale(2);
}

/** 3. building_commercial.png: 384x384 (wide 7-floor dark terracotta + sandstone trim) */
export function buildCommercial(): PixelCanvas {
  const W = 192;
  const H = 192;
  const pc = new PixelCanvas(W, H);
  const body = new PixelCanvas(W - 4, H - 9);
  paintSeamlessBricks(body, TERRACOTTA_PAL, 404);
  pc.blit(body, 2, 9);
  pc.vline(1, 9, H - 1, TERRACOTTA_PAL.mortar);
  pc.vline(W - 2, 9, H - 1, TERRACOTTA_PAL.mortar);

  // 7 floors x 5 wide rectangular commercial windows
  for (let f = 0; f < 7; f++) {
    const fy = 14 + f * 25;
    pc.hline(2, W - 3, fy - 2, TERRACOTTA_PAL.trimMid);
    pc.hline(2, W - 3, fy - 1, TERRACOTTA_PAL.mortar);
    for (let col = 0; col < 5; col++) {
      const wx = 12 + col * 35;
      paintNarrowWindow(pc, wx, fy + 2, 22, 15, TERRACOTTA_PAL);
      // Extra central vertical pane bar for wide commercial windows
      pc.vline(wx + 7, fy + 3, fy + 15, TERRACOTTA_PAL.mullion);
      pc.vline(wx + 14, fy + 3, fy + 15, TERRACOTTA_PAL.mullion);
    }
  }
  addRoofCornice(pc, W, TERRACOTTA_PAL, 9);
  return pc.scale(2);
}

/** 4. building_sandstone.png: 256x640 (tall warm beige/golden-orange sandstone) */
export function buildSandstone(): PixelCanvas {
  const W = 128;
  const H = 320;
  const pc = new PixelCanvas(W, H);
  const body = new PixelCanvas(W - 4, H - 10);
  paintSeamlessBricks(body, SANDSTONE_PAL, 505, 16, 8);
  pc.blit(body, 2, 10);
  pc.vline(1, 10, H - 1, SANDSTONE_PAL.mortar);
  pc.vline(W - 2, 10, H - 1, SANDSTONE_PAL.mortar);

  // Vertical architectural sandstone pilasters
  for (const px of [4, 42, 82, W - 8]) {
    pc.rect(px, 10, 4, H - 10, SANDSTONE_PAL.trimMid);
    pc.vline(px, 10, H - 1, SANDSTONE_PAL.trimLight);
    pc.vline(px + 3, 10, H - 1, SANDSTONE_PAL.trimDark);
  }
  // 12 floors x 3 recessed window bays
  for (let f = 0; f < 12; f++) {
    const fy = 16 + f * 25;
    pc.hline(2, W - 3, fy - 2, SANDSTONE_PAL.trimLight);
    pc.hline(2, W - 3, fy - 1, SANDSTONE_PAL.trimDark);
    for (let col = 0; col < 3; col++) {
      paintNarrowWindow(pc, 15 + col * 39, fy + 2, 18, 16, SANDSTONE_PAL);
    }
  }
  addRoofCornice(pc, W, SANDSTONE_PAL, 10);
  return pc.scale(2);
}

/** 5. building_warehouse.png: 384x320 (low wide industrial warehouse) */
export function buildWarehouse(): PixelCanvas {
  const W = 192;
  const H = 160;
  const pc = new PixelCanvas(W, H);
  const body = new PixelCanvas(W - 4, H - 7);
  paintSeamlessBricks(body, INDUSTRIAL_PAL, 606);
  // Subtle rust patches & metal girder bands
  const rng = makeRng(616);
  for (let i = 0; i < 65; i++) {
    const rx = 4 + Math.floor(rng() * (W - 10));
    const ry = 10 + Math.floor(rng() * (H - 14));
    pc.rect(rx, ry, 2, 2, INDUSTRIAL_PAL.rust);
  }
  pc.blit(body, 2, 7);
  pc.vline(1, 7, H - 1, INDUSTRIAL_PAL.mortar);
  pc.vline(W - 2, 7, H - 1, INDUSTRIAL_PAL.mortar);

  // Vertical steel support girders
  for (const gx of [4, 62, 124, W - 8]) {
    pc.rect(gx, 7, 4, H - 7, INDUSTRIAL_PAL.trimMid);
    pc.vline(gx, 7, H - 1, INDUSTRIAL_PAL.trimLight);
    pc.vline(gx + 3, 7, H - 1, INDUSTRIAL_PAL.trimDark);
  }
  // 3 tall industrial multi-pane factory window rows
  for (let f = 0; f < 3; f++) {
    const fy = 18 + f * 44;
    pc.rect(2, fy - 4, W - 4, 3, INDUSTRIAL_PAL.trimDark);
    pc.hline(2, W - 3, fy - 4, INDUSTRIAL_PAL.trimLight);
    for (let col = 0; col < 3; col++) {
      const wx = 14 + col * 60;
      paintNarrowWindow(pc, wx, fy + 2, 42, 28, INDUSTRIAL_PAL);
      for (let gx = wx + 10; gx < wx + 40; gx += 10) pc.vline(gx, fy + 3, fy + 28, INDUSTRIAL_PAL.mullion);
      pc.hline(wx + 1, wx + 40, fy + 11, INDUSTRIAL_PAL.mullion);
      pc.hline(wx + 1, wx + 40, fy + 20, INDUSTRIAL_PAL.mullion);
    }
  }
  // Reinforced metal rooftop cap
  pc.hline(0, W - 1, 0, INDUSTRIAL_PAL.trimLight);
  pc.rect(0, 1, W, 4, INDUSTRIAL_PAL.trimMid);
  pc.hline(0, W - 1, 5, INDUSTRIAL_PAL.trimDark);
  for (let x = 3; x < W - 3; x += 6) pc.put(x, 2, INDUSTRIAL_PAL.trimLight);
  pc.vline(0, 0, 5, INDUSTRIAL_PAL.mortar);
  pc.vline(W - 1, 0, 5, INDUSTRIAL_PAL.mortar);
  return pc.scale(2);
}

/** 6. building_construction.png: 256x512 (unfinished skyscraper with genuine open transparent bays) */
export function buildConstruction(): PixelCanvas {
  const W = 128;
  const H = 256;
  const pc = new PixelCanvas(W, H); // transparent!
  const beam = hex('#c45828');
  const beamLight = hex('#eb8448');
  const beamDark = hex('#7a2e14');
  const conc = hex('#b6ae9a');
  const concLight = hex('#dfd8c4');
  const concDark = hex('#726a5c');
  const outline = hex('#24120c');

  // Vertical steel I-beams (left, mid-left, mid-right, right)
  for (const bx of [6, 44, 80, W - 10]) {
    pc.rect(bx, 0, 5, H, beam);
    pc.vline(bx, 0, H - 1, outline);
    pc.vline(bx + 1, 0, H - 1, beamLight);
    pc.vline(bx + 3, 0, H - 1, beamDark);
    pc.vline(bx + 4, 0, H - 1, outline);
  }

  // Partially completed brick lower core (bottom 2 floors)
  const lowerBrick = new PixelCanvas(68, 72);
  paintSeamlessBricks(lowerBrick, BRICK_PAL, 707);
  pc.blit(lowerBrick, 30, H - 72);
  pc.frame(30, H - 72, 68, 72, outline);

  // 4 horizontal concrete floor slabs (at y = 0, 64, 128, 192 -> scaled: y = 0, 128, 256, 384)
  for (const fy of [0, 64, 128, 192]) {
    pc.rect(2, fy, W - 4, 7, conc);
    pc.hline(2, W - 3, fy, concLight);
    pc.hline(2, W - 3, fy + 6, concDark);
    pc.hline(2, W - 3, fy + 7, outline);
    pc.vline(2, fy, fy + 6, outline);
    pc.vline(W - 3, fy, fy + 6, outline);
    // Steel cross-braces between bays above slab (leaving transparent open air!)
    if (fy > 0) {
      pc.line(11, fy - 56, 43, fy - 1, beamDark);
      pc.line(43, fy - 56, 11, fy - 1, beam);
      pc.line(85, fy - 56, W - 11, fy - 1, beamDark);
      pc.line(W - 11, fy - 56, 85, fy - 1, beam);
    }
  }
  // Safety railing on top platform edge
  pc.hline(3, W - 4, 0, concLight);
  return pc.scale(2);
}

// ---------------------------------------------------------------------------
// Rooftop Props Sheet: 512x256 (4x2 grid of 128x128 cells, authored at 64x64)
// ---------------------------------------------------------------------------

export function buildRooftopProps(): PixelCanvas {
  const O = hex('#120e1c');
  const woodL = hex('#c97a46');
  const woodM = hex('#a0582c');
  const woodD = hex('#6e381a');
  const metalL = hex('#c4ccd6');
  const metalM = hex('#86909e');
  const metalD = hex('#4a5260');
  const roofCap = hex('#5c2e1c');

  // 1. Wooden rooftop water tank on legs
  const waterTank = new PixelCanvas(64, 64);
  // Legs
  for (const lx of [18, 28, 36, 44]) {
    waterTank.rect(lx, 44, 3, 18, metalD);
    waterTank.vline(lx, 44, 61, metalM);
  }
  waterTank.hline(19, 45, 50, metalD);
  waterTank.line(20, 45, 44, 59, metalD);
  waterTank.line(44, 45, 20, 59, metalD);
  // Barrel
  waterTank.rect(16, 18, 32, 26, woodM);
  for (let x = 18; x < 48; x += 4) waterTank.vline(x, 18, 43, x < 26 ? woodL : woodD);
  // Steel hoops
  waterTank.hline(16, 47, 23, metalD);
  waterTank.hline(16, 47, 32, metalD);
  waterTank.hline(16, 47, 40, metalD);
  // Conical roof
  waterTank.polygon([[14, 18], [32, 8], [50, 18]], roofCap);
  waterTank.line(15, 17, 32, 9, woodL);
  waterTank.outline(O);

  // 2. Metal AC unit
  const ac = new PixelCanvas(64, 64);
  ac.rect(12, 28, 40, 32, metalM);
  ac.hline(12, 51, 28, metalL);
  ac.rect(14, 32, 20, 22, metalD);
  ac.disc(24, 43, 8, hex('#242832'));
  for (let a = -6; a <= 6; a += 3) {
    ac.line(24 + a, 36, 24 - a, 50, metalM);
  }
  for (let y = 33; y <= 52; y += 3) ac.hline(37, 49, y, metalD);
  ac.rect(14, 60, 8, 2, metalD);
  ac.rect(42, 60, 8, 2, metalD);
  ac.outline(O);

  // 3. Red brick chimney
  const chimney = new PixelCanvas(64, 64);
  const cBody = new PixelCanvas(22, 42);
  paintSeamlessBricks(cBody, BRICK_PAL, 808);
  chimney.blit(cBody, 21, 20);
  chimney.rect(18, 15, 28, 5, BRICK_PAL.trimMid);
  chimney.hline(18, 45, 15, BRICK_PAL.trimLight);
  chimney.rect(23, 11, 6, 4, BRICK_PAL.trimDark);
  chimney.rect(35, 11, 6, 4, BRICK_PAL.trimDark);
  chimney.outline(O);

  // 4. Television antenna
  const antenna = new PixelCanvas(64, 64);
  antenna.rect(30, 12, 3, 50, metalM);
  antenna.vline(30, 12, 61, metalL);
  antenna.hline(26, 37, 60, metalD);
  antenna.hline(16, 47, 18, metalL);
  antenna.vline(16, 14, 22, metalM);
  antenna.vline(47, 14, 22, metalM);
  antenna.hline(20, 43, 28, metalM);
  antenna.vline(20, 25, 31, metalD);
  antenna.vline(43, 25, 31, metalD);
  antenna.hline(24, 39, 36, metalD);
  antenna.outline(O);

  // 5. Satellite dish
  const dish = new PixelCanvas(64, 64);
  dish.rect(28, 44, 6, 18, metalD);
  dish.rect(22, 58, 18, 4, metalM);
  dish.polygon([[14, 20], [34, 12], [44, 38], [22, 44]], metalL);
  dish.polygon([[18, 22], [32, 16], [40, 36], [24, 40]], metalM);
  dish.line(30, 28, 48, 22, metalD);
  dish.rect(47, 20, 4, 4, BRICK_PAL.light);
  dish.outline(O);

  // 6. Metal ventilation duct
  const vent = new PixelCanvas(64, 64);
  vent.rect(14, 36, 36, 26, metalM);
  vent.hline(14, 49, 36, metalL);
  vent.rect(18, 20, 22, 16, metalM);
  vent.rect(34, 14, 18, 18, metalL);
  vent.rect(48, 15, 5, 16, metalD);
  for (let y = 17; y <= 29; y += 3) vent.hline(49, 52, y, hex('#1a1e26'));
  vent.outline(O);

  // 7. Rooftop access door structure
  const bulkhead = new PixelCanvas(64, 64);
  const bWall = new PixelCanvas(38, 38);
  paintSeamlessBricks(bWall, BRICK_PAL, 909);
  bulkhead.blit(bWall, 13, 24);
  bulkhead.rect(10, 20, 44, 4, BRICK_PAL.trimMid);
  bulkhead.hline(10, 53, 20, BRICK_PAL.trimLight);
  bulkhead.rect(23, 30, 18, 32, metalD);
  bulkhead.rect(25, 32, 14, 28, metalM);
  bulkhead.rect(36, 45, 2, 3, BRICK_PAL.trimLight); // handle
  bulkhead.outline(O);

  // 8. Construction warning barrier
  const barrier = new PixelCanvas(64, 64);
  barrier.rect(12, 40, 4, 22, woodD);
  barrier.rect(48, 40, 4, 22, woodD);
  barrier.rect(8, 32, 48, 12, hex('#f07820'));
  for (let sx = 12; sx < 52; sx += 12) {
    barrier.polygon([[sx, 32], [sx + 6, 32], [sx + 2, 44], [sx - 4, 44]], hex('#f8f4e8'));
  }
  barrier.rect(13, 27, 4, 5, hex('#ffaa28'));
  barrier.rect(47, 27, 4, 5, hex('#ffaa28'));
  barrier.outline(O);

  return packSheet(
    [waterTank.scale(2), ac.scale(2), chimney.scale(2), antenna.scale(2), dish.scale(2), vent.scale(2), bulkhead.scale(2), barrier.scale(2)],
    4,
  );
}

export function buildAllBuildingsAndTiles(): Record<string, PixelCanvas> {
  return {
    building_apartment: buildApartment(),
    building_skyscraper: buildSkyscraper(),
    building_commercial: buildCommercial(),
    building_sandstone: buildSandstone(),
    building_warehouse: buildWarehouse(),
    building_construction: buildConstruction(),
    tile_brick_wall: buildTileBrickWall(),
    tile_brick_window: buildTileBrickWindow(),
    tile_rooftop_cornice: buildTileRooftopCornice(),
    tile_building_edges: buildTileBuildingEdges(),
    tile_platforms: buildTilePlatforms(),
    rooftop_props: buildRooftopProps(),
  };
}
