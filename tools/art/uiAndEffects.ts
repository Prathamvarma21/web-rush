/**
 * Collectibles, VFX, HUD, Mobile Controls, Logo, App Icon and Bitmap Fonts.
 * Exact crop rects are exported so Phaser slices every UI/control texture
 * cleanly without magic offsets.
 */
import { PixelCanvas, hex, packSheet, Color, makeRng } from '../lib/pixel';
import { buildAllHeroSheets } from './hero64';
import { renderText } from './font';

const OUTLINE = hex('#120e1c');

// ---------------------------------------------------------------------------
// 1. Collectibles Sheet: 256x128 (8 cols x 4 rows of 32x32 cells)
// ---------------------------------------------------------------------------

export function buildCollectiblesSheet(): PixelCanvas {
  const cells: PixelCanvas[] = [];

  // Row 1: Golden coin (8-frame rotation)
  const widths = [6, 5, 3, 1, 3, 5, 6, 6];
  for (let i = 0; i < 8; i++) {
    const pc = new PixelCanvas(16, 16);
    const rx = widths[i];
    pc.ellipse(8, 8, rx, 6, hex('#f8b824'));
    if (rx >= 3) {
      pc.ellipse(8, 8, Math.max(1, rx - 1.5), 4.2, hex('#ffe866'));
      pc.vline(8, 5, 10, hex('#c47412'));
    }
    pc.outline(OUTLINE);
    cells.push(pc.scale(2));
  }

  // Row 2: Cyan web-energy capsule (8-frame rotation / glint)
  const capWidths = [4, 3, 2, 1, 2, 3, 4, 4];
  for (let i = 0; i < 8; i++) {
    const pc = new PixelCanvas(16, 16);
    const rx = capWidths[i];
    pc.rect(8 - rx, 3, rx * 2, 10, hex('#28c8e8'));
    pc.rect(8 - rx, 3, rx * 2, 3, hex('#b6f8ff'));
    if (rx >= 2) pc.vline(8 - rx + 1, 5, 11, hex('#ffffff'));
    pc.hline(8 - rx, 8 + rx - 1, 2, hex('#90a0b4'));
    pc.hline(8 - rx, 8 + rx - 1, 13, hex('#90a0b4'));
    pc.outline(OUTLINE);
    cells.push(pc.scale(2));
  }

  // Row 3: Pulsing red health heart (8 frames)
  const heartMap = [
    '..OO..OO..',
    '.ORROORRO.',
    'ORLLRRORRO',
    'ORLRRRRRRO',
    'ORRRRRRRRO',
    '.ORRRRRRO.',
    '..ORRRRO..',
    '...ORRO...',
    '....OO....',
  ];
  for (let i = 0; i < 8; i++) {
    const pc = new PixelCanvas(16, 16);
    const pulse = i === 1 || i === 2 || i === 5 ? 1 : 0;
    const ox = 3;
    const oy = 3 - pulse;
    for (let y = 0; y < heartMap.length; y++) {
      for (let x = 0; x < heartMap[y].length; x++) {
        const ch = heartMap[y][x];
        if (ch === '.') continue;
        pc.put(ox + x, oy + y, ch === 'O' ? OUTLINE : ch === 'L' ? hex('#ff9ea8') : hex('#e62438'));
      }
    }
    if (pulse) {
      pc.put(ox + 2, oy + 1, hex('#ff9ea8'));
      pc.put(ox + 7, oy + 1, hex('#e62438'));
    }
    cells.push(pc.scale(2));
  }

  // Row 4: Golden achievement star (8-frame rotation/glint)
  const starW = [1, 0.85, 0.55, 0.25, 0.55, 0.85, 1, 1];
  for (let i = 0; i < 8; i++) {
    const pc = new PixelCanvas(16, 16);
    const sx = starW[i];
    const pts: Array<[number, number]> = [
      [8, 2],
      [8 + 1.8 * sx, 6],
      [8 + 6 * sx, 6.2],
      [8 + 2.6 * sx, 9],
      [8 + 4 * sx, 13.5],
      [8, 10.8],
      [8 - 4 * sx, 13.5],
      [8 - 2.6 * sx, 9],
      [8 - 6 * sx, 6.2],
      [8 - 1.8 * sx, 6],
    ];
    pc.polygon(pts, hex('#ffd02c'));
    if (sx > 0.4) pc.rect(7, 5, 2, 3, hex('#fff6a8'));
    pc.outline(OUTLINE);
    cells.push(pc.scale(2));
  }

  return packSheet(cells, 8);
}

// ---------------------------------------------------------------------------
// 2. Movement VFX Sheet: 256x128 (8x4 of 32x32)
// ---------------------------------------------------------------------------

export function buildVfxMovement(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  const cream = hex('#fbf8ec');
  const grey = hex('#aeb4be');
  const white = hex('#ffffff');
  const cyan = hex('#9aeef8');

  // Row 1: Running dust (8 frames expand & fade)
  for (let i = 0; i < 8; i++) {
    const pc = new PixelCanvas(16, 16);
    if (i < 7) {
      const r = 1 + i * 0.65;
      const ox = 8 - i * 0.6;
      const oy = 11 - i * 0.5;
      const c = i < 4 ? cream : grey;
      pc.disc(ox, oy, Math.max(1, r - i * 0.35), c);
      if (i >= 2 && i < 6) pc.disc(ox + 3, oy + 1, 1.3, grey);
    }
    cells.push(pc.scale(2));
  }

  // Row 2: Landing dust burst (8 frames outward puff left & right)
  for (let i = 0; i < 8; i++) {
    const pc = new PixelCanvas(16, 16);
    if (i < 7) {
      const spread = 1.5 + i * 0.9;
      const rad = Math.max(0.8, 2.6 - i * 0.28);
      const col = i < 3 ? cream : grey;
      pc.disc(8 - spread, 12 - i * 0.4, rad, col);
      pc.disc(8 + spread, 12 - i * 0.4, rad, col);
      if (i < 4) pc.hline(6, 10, 12, white);
    }
    cells.push(pc.scale(2));
  }

  // Row 3: White wind streak (8 frames)
  for (let i = 0; i < 8; i++) {
    const pc = new PixelCanvas(16, 16);
    const x0 = Math.max(1, i * 2 - 2);
    const len = Math.max(2, 10 - i);
    if (i < 7) {
      pc.hline(x0, Math.min(14, x0 + len), 7, white);
      if (i < 5) pc.hline(Math.max(1, x0 - 1), Math.min(14, x0 + len - 2), 9, cyan);
    }
    cells.push(pc.scale(2));
  }

  // Row 4: Small web attachment impact (8 frames)
  for (let i = 0; i < 8; i++) {
    const pc = new PixelCanvas(16, 16);
    if (i < 7) {
      const rad = 1 + i * 0.85;
      if (i < 3) pc.disc(8, 8, Math.max(1, 3 - i), white);
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        const px = Math.round(8 + Math.cos(ang) * rad);
        const py = Math.round(8 + Math.sin(ang) * rad);
        pc.put(px, py, i % 2 === 0 ? white : cyan);
      }
    }
    cells.push(pc.scale(2));
  }

  return packSheet(cells, 8);
}

// ---------------------------------------------------------------------------
// 3. Arcade VFX Sheet: 256x128 (8x4 of 32x32)
// ---------------------------------------------------------------------------

export function buildVfxArcade(): PixelCanvas {
  const cells: PixelCanvas[] = [];
  const gold = hex('#ffd438');
  const white = hex('#ffffff');
  const red = hex('#ff3246');
  const orange = hex('#ff8a24');
  const cyan = hex('#4ae8ff');

  const drawSpark = (colA: Color, colB: Color) => {
    for (let i = 0; i < 8; i++) {
      const pc = new PixelCanvas(16, 16);
      if (i < 7) {
        const d = 1 + i * 0.9;
        if (i < 3) pc.disc(8, 8, 2.2 - i * 0.5, colB);
        pc.put(8 + d, 8, colA);
        pc.put(8 - d, 8, colA);
        pc.put(8, 8 + d, colA);
        pc.put(8, 8 - d, colA);
        if (i >= 1 && i < 6) {
          const dd = Math.round(d * 0.7);
          pc.put(8 + dd, 8 + dd, colB);
          pc.put(8 - dd, 8 + dd, colB);
          pc.put(8 + dd, 8 - dd, colB);
          pc.put(8 - dd, 8 - dd, colB);
        }
      }
      cells.push(pc.scale(2));
    }
  };

  drawSpark(gold, white);   // Row 1: coin sparkle
  drawSpark(white, gold);   // Row 2: white & yellow impact burst
  drawSpark(red, orange);   // Row 3: red damage flash
  drawSpark(cyan, white);   // Row 4: cyan checkpoint activation

  return packSheet(cells, 8);
}

// ---------------------------------------------------------------------------
// 4. HUD Sheet: 512x256 (clean manifest crop rects)
// ---------------------------------------------------------------------------

export const HUD_RECTS = {
  portrait: { x: 8, y: 8, w: 64, h: 64 },
  healthFrame: { x: 88, y: 16, w: 160, h: 28 },
  healthFill: { x: 88, y: 56, w: 152, h: 20 },
  healthBg: { x: 88, y: 88, w: 152, h: 20 },
  webEnergy: { x: 264, y: 16, w: 32, h: 32 },
  coinIcon: { x: 312, y: 16, w: 32, h: 32 },
  heartIcon: { x: 360, y: 16, w: 32, h: 32 },
  lifeIcon: { x: 408, y: 16, w: 32, h: 32 },
  pauseIcon: { x: 264, y: 64, w: 32, h: 32 },
  trophyIcon: { x: 312, y: 64, w: 32, h: 32 },
  checkpointIcon: { x: 360, y: 64, w: 32, h: 32 },
  timerIcon: { x: 408, y: 64, w: 32, h: 32 },
} as const;

export function buildUiHud(): PixelCanvas {
  const pc = new PixelCanvas(512, 256);

  // Square portrait (64x64) matching the reference top-left portrait frame
  const portrait = new PixelCanvas(32, 32);
  portrait.fill(hex('#96141e'));
  const heroHead = buildAllHeroSheets().hero_idle.crop(20, 12, 24, 24);
  portrait.blit(heroHead.resize(26, 26), 3, 3);
  portrait.frame(0, 0, 32, 32, OUTLINE);
  portrait.frame(1, 1, 30, 30, hex('#f0b048'));
  pc.blit(portrait.scale(2), HUD_RECTS.portrait.x, HUD_RECTS.portrait.y);

  // Health bar frame (160x28 -> 80x14 * 2)
  const hf = new PixelCanvas(80, 14);
  hf.frame(0, 0, 80, 14, OUTLINE);
  hf.frame(1, 1, 78, 12, hex('#f0e4c8'));
  pc.blit(hf.scale(2), HUD_RECTS.healthFrame.x, HUD_RECTS.healthFrame.y);

  // Health bar yellow fill (152x20)
  const hFill = new PixelCanvas(76, 10);
  hFill.fill(hex('#f8c824'));
  hFill.hline(0, 75, 0, hex('#fff280'));
  hFill.hline(0, 75, 9, hex('#c48414'));
  pc.blit(hFill.scale(2), HUD_RECTS.healthFill.x, HUD_RECTS.healthFill.y);

  // Health bar red background (152x20)
  const hBg = new PixelCanvas(76, 10);
  hBg.fill(hex('#d02030'));
  hBg.hline(0, 75, 0, hex('#ef4848'));
  hBg.hline(0, 75, 9, hex('#84121e'));
  pc.blit(hBg.scale(2), HUD_RECTS.healthBg.x, HUD_RECTS.healthBg.y);

  const colSheet = buildCollectiblesSheet();
  // Cyan web-energy icon (32x32)
  pc.blit(colSheet.crop(0, 32, 32, 32), HUD_RECTS.webEnergy.x, HUD_RECTS.webEnergy.y);
  // Coin icon (32x32)
  pc.blit(colSheet.crop(0, 0, 32, 32), HUD_RECTS.coinIcon.x, HUD_RECTS.coinIcon.y);
  // Heart icon (32x32)
  pc.blit(colSheet.crop(0, 64, 32, 32), HUD_RECTS.heartIcon.x, HUD_RECTS.heartIcon.y);

  // Small life icon (32x32 -> 16x16 * 2)
  const life = new PixelCanvas(16, 16);
  const heroMini = buildAllHeroSheets().hero_idle.crop(20, 12, 24, 24).resize(12, 12);
  life.blit(heroMini, 2, 2);
  life.outline(OUTLINE);
  pc.blit(life.scale(2), HUD_RECTS.lifeIcon.x, HUD_RECTS.lifeIcon.y);

  // Pause icon (32x32)
  const pause = new PixelCanvas(16, 16);
  pause.rect(4, 3, 3, 10, hex('#ffffff'));
  pause.rect(9, 3, 3, 10, hex('#ffffff'));
  pause.outline(OUTLINE);
  pc.blit(pause.scale(2), HUD_RECTS.pauseIcon.x, HUD_RECTS.pauseIcon.y);

  // Trophy icon (32x32)
  const trophy = new PixelCanvas(16, 16);
  trophy.rect(5, 3, 6, 5, hex('#ffd02c'));
  trophy.hline(4, 11, 3, hex('#fff280'));
  trophy.rect(3, 4, 2, 3, hex('#e8a018'));
  trophy.rect(11, 4, 2, 3, hex('#e8a018'));
  trophy.rect(7, 8, 2, 3, hex('#c47412'));
  trophy.rect(5, 11, 6, 2, hex('#ffd02c'));
  trophy.outline(OUTLINE);
  pc.blit(trophy.scale(2), HUD_RECTS.trophyIcon.x, HUD_RECTS.trophyIcon.y);

  // Checkpoint flag icon (32x32)
  const flag = new PixelCanvas(16, 16);
  flag.rect(4, 2, 2, 12, hex('#c4ccd6'));
  flag.polygon([[6, 2], [13, 5], [6, 8]], hex('#3ae8ff'));
  flag.outline(OUTLINE);
  pc.blit(flag.scale(2), HUD_RECTS.checkpointIcon.x, HUD_RECTS.checkpointIcon.y);

  // Timer icon (32x32)
  const timer = new PixelCanvas(16, 16);
  timer.rect(6, 2, 4, 2, hex('#a8b4c4'));
  timer.disc(8, 9, 5, hex('#e8eef4'));
  timer.disc(8, 9, 3.5, hex('#242c44'));
  timer.vline(8, 6, 9, hex('#ffd02c'));
  timer.hline(8, 10, 9, hex('#ff4848'));
  timer.outline(OUTLINE);
  pc.blit(timer.scale(2), HUD_RECTS.timerIcon.x, HUD_RECTS.timerIcon.y);

  return pc;
}

// ---------------------------------------------------------------------------
// 5. Mobile & Menu Controls Sheet: 512x256
// ---------------------------------------------------------------------------

export const CONTROL_RECTS = {
  btnLeft: { x: 8, y: 8, w: 48, h: 48 },
  btnRight: { x: 64, y: 8, w: 48, h: 48 },
  btnUp: { x: 120, y: 8, w: 48, h: 48 },
  btnJump: { x: 176, y: 8, w: 48, h: 48 },
  btnWeb: { x: 232, y: 8, w: 48, h: 48 },
  btnPause: { x: 288, y: 8, w: 48, h: 48 },
  btnPlay: { x: 344, y: 8, w: 48, h: 48 },
  btnRestart: { x: 400, y: 8, w: 48, h: 48 },
  btnHome: { x: 456, y: 8, w: 48, h: 48 },
  btnSoundOn: { x: 8, y: 64, w: 48, h: 48 },
  btnSoundOff: { x: 64, y: 64, w: 48, h: 48 },
  btnSettings: { x: 120, y: 64, w: 48, h: 48 },
  btnBack: { x: 176, y: 64, w: 48, h: 48 },
  btnClose: { x: 232, y: 64, w: 48, h: 48 },
  menuButton: { x: 8, y: 128, w: 192, h: 48 },
  menuPanel: { x: 216, y: 128, w: 256, h: 120 },
} as const;

export function buildUiControls(): PixelCanvas {
  const pc = new PixelCanvas(512, 256);
  const navy = hex('#1d243b');
  const navyLight = hex('#344064');
  const grey = hex('#7c879e');
  const white = hex('#f4f6fc');
  const red = hex('#dc2a38');

  const roundBtn = (paintSymbol: (c: PixelCanvas) => void): PixelCanvas => {
    const b = new PixelCanvas(24, 24);
    b.disc(12, 12, 10.5, OUTLINE);
    b.disc(12, 12, 9.5, navy);
    b.disc(12, 11, 8.5, navyLight);
    b.disc(12, 12, 7.5, navy);
    paintSymbol(b);
    return b.scale(2);
  };

  pc.blit(
    roundBtn((b) => {
      b.polygon([[7, 12], [15, 6], [15, 18]], white);
    }),
    CONTROL_RECTS.btnLeft.x,
    CONTROL_RECTS.btnLeft.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.polygon([[17, 12], [9, 6], [9, 18]], white);
    }),
    CONTROL_RECTS.btnRight.x,
    CONTROL_RECTS.btnRight.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.polygon([[12, 6], [6, 15], [18, 15]], white);
    }),
    CONTROL_RECTS.btnUp.x,
    CONTROL_RECTS.btnUp.y,
  );
  pc.blit(
    roundBtn((b) => {
      // Double upward chevron for jump
      b.polygon([[12, 6], [7, 11], [17, 11]], white);
      b.rect(10, 12, 4, 5, white);
    }),
    CONTROL_RECTS.btnJump.x,
    CONTROL_RECTS.btnJump.y,
  );
  pc.blit(
    roundBtn((b) => {
      // Crisp radial web icon with red center accent
      b.line(6, 6, 18, 18, white);
      b.line(18, 6, 6, 18, white);
      b.hline(5, 19, 12, white);
      b.vline(12, 5, 19, white);
      b.frame(8, 8, 9, 9, grey);
      b.rect(11, 11, 3, 3, red);
    }),
    CONTROL_RECTS.btnWeb.x,
    CONTROL_RECTS.btnWeb.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.rect(8, 7, 3, 10, white);
      b.rect(13, 7, 3, 10, white);
    }),
    CONTROL_RECTS.btnPause.x,
    CONTROL_RECTS.btnPause.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.polygon([[9, 6], [18, 12], [9, 18]], white);
    }),
    CONTROL_RECTS.btnPlay.x,
    CONTROL_RECTS.btnPlay.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.frame(7, 7, 10, 10, white);
      b.rect(13, 6, 4, 4, navy);
      b.polygon([[12, 5], [17, 8], [12, 10]], red);
    }),
    CONTROL_RECTS.btnRestart.x,
    CONTROL_RECTS.btnRestart.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.polygon([[12, 6], [6, 12], [18, 12]], red);
      b.rect(8, 12, 8, 6, white);
      b.rect(11, 14, 2, 4, navy);
    }),
    CONTROL_RECTS.btnHome.x,
    CONTROL_RECTS.btnHome.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.rect(7, 10, 3, 4, white);
      b.polygon([[10, 10], [14, 6], [14, 18], [10, 14]], white);
      b.vline(16, 9, 15, white);
      b.vline(18, 7, 17, grey);
    }),
    CONTROL_RECTS.btnSoundOn.x,
    CONTROL_RECTS.btnSoundOn.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.rect(7, 10, 3, 4, grey);
      b.polygon([[10, 10], [14, 6], [14, 18], [10, 14]], grey);
      b.line(15, 9, 19, 15, red);
      b.line(19, 9, 15, 15, red);
    }),
    CONTROL_RECTS.btnSoundOff.x,
    CONTROL_RECTS.btnSoundOff.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.disc(12, 12, 4.5, white);
      b.disc(12, 12, 2.0, navy);
      for (const [gx, gy] of [[11, 6], [11, 17], [6, 11], [17, 11], [7, 7], [16, 7], [7, 16], [16, 16]]) {
        b.rect(gx, gy, 2, 2, white);
      }
    }),
    CONTROL_RECTS.btnSettings.x,
    CONTROL_RECTS.btnSettings.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.polygon([[7, 12], [12, 7], [12, 17]], white);
      b.rect(12, 10, 6, 4, white);
    }),
    CONTROL_RECTS.btnBack.x,
    CONTROL_RECTS.btnBack.y,
  );
  pc.blit(
    roundBtn((b) => {
      b.line(7, 7, 17, 17, red);
      b.line(17, 7, 7, 17, red);
      b.line(8, 7, 17, 16, white);
      b.line(16, 7, 7, 16, white);
    }),
    CONTROL_RECTS.btnClose.x,
    CONTROL_RECTS.btnClose.y,
  );

  // Empty rectangular menu button (192x48 -> 96x24 * 2)
  const mb = new PixelCanvas(96, 24);
  mb.fill(navy);
  mb.frame(0, 0, 96, 24, OUTLINE);
  mb.frame(1, 1, 94, 22, navyLight);
  mb.hline(2, 93, 2, grey);
  mb.hline(2, 93, 21, hex('#101424'));
  mb.rect(2, 2, 2, 2, red);
  mb.rect(92, 2, 2, 2, red);
  pc.blit(mb.scale(2), CONTROL_RECTS.menuButton.x, CONTROL_RECTS.menuButton.y);

  // Empty rectangular menu panel (256x120 -> 128x60 * 2)
  const mp = new PixelCanvas(128, 60);
  mp.fill(hex('#151a2e'));
  mp.frame(0, 0, 128, 60, OUTLINE);
  mp.frame(1, 1, 126, 58, grey);
  mp.frame(2, 2, 124, 56, navyLight);
  mp.rect(2, 2, 4, 4, red);
  mp.rect(122, 2, 4, 4, red);
  mp.rect(2, 54, 4, 4, red);
  mp.rect(122, 54, 4, 4, red);
  pc.blit(mp.scale(2), CONTROL_RECTS.menuPanel.x, CONTROL_RECTS.menuPanel.y);

  return pc;
}

// ---------------------------------------------------------------------------
// 6. Logo: 1024x512 (transparent bg)
// ---------------------------------------------------------------------------

export function buildLogo(): PixelCanvas {
  const W = 256;
  const H = 128;
  const pc = new PixelCanvas(W, H);

  // Subtle geometric web motif behind title
  const webCol = hex('#eef6ff', 225);
  const cx = 128;
  const cy = 58;
  for (const ang of [-155, -125, -90, -55, -25, 20, 160]) {
    const rad = (ang * Math.PI) / 180;
    pc.line(cx, cy, Math.round(cx + Math.cos(rad) * 110), Math.round(cy + Math.sin(rad) * 48), webCol);
  }
  for (const r of [22, 44, 68]) {
    for (let deg = 0; deg < 360; deg += 3) {
      const rad = (deg * Math.PI) / 180;
      const wx = Math.round(cx + Math.cos(rad) * r * 1.45);
      const wy = Math.round(cy + Math.sin(rad) * r * 0.6);
      if (wx >= 12 && wx < W - 12 && wy >= 8 && wy < H - 18) pc.put(wx, wy, webCol);
    }
  }

  // Big title "WEB RUSH" (scale 5 -> fits cleanly inside 256px width!)
  const title = renderText('WEB RUSH', 5, (_x, y, h) => {
    if (y < h * 0.3) return hex('#fff274');
    if (y < h * 0.65) return hex('#ffb428');
    return hex('#eb621e');
  });
  // Dark navy outline + red drop accent
  const titleFramed = new PixelCanvas(title.w + 8, title.h + 10);
  titleFramed.blit(title, 4, 4);
  titleFramed.outline(hex('#131830'), true);
  // Subtle red lower extrusion
  const titleWithExtrude = new PixelCanvas(titleFramed.w, titleFramed.h + 3);
  for (let y = 0; y < titleFramed.h; y++) {
    for (let x = 0; x < titleFramed.w; x++) {
      if (!titleFramed.isEmpty(x, y)) titleWithExtrude.put(x, y + 3, hex('#a61628'));
    }
  }
  titleWithExtrude.blit(titleFramed, 0, 0);

  // Subtitle "CITY SWING"
  const sub = renderText('CITY SWING', 3, (_x, y, h) => (y < h * 0.5 ? hex('#ffffff') : hex('#9ae8f6')));
  const subFramed = new PixelCanvas(sub.w + 6, sub.h + 6);
  subFramed.blit(sub, 3, 3);
  subFramed.outline(hex('#131830'), true);

  pc.blit(titleWithExtrude, Math.floor((W - titleWithExtrude.w) / 2), 18);
  pc.blit(subFramed, Math.floor((W - subFramed.w) / 2), 78);

  return pc.scale(4);
}

// ---------------------------------------------------------------------------
// 7. Android App Icon: 1024x1024 (full-bleed, key elements in central 70%)
// ---------------------------------------------------------------------------

export function buildAppIcon(): PixelCanvas {
  const W = 256;
  const H = 256;
  const pc = new PixelCanvas(W, H);

  // Mint-cyan sky backdrop
  for (let y = 0; y < H; y++) {
    const col = y < 90 ? hex('#82ced6') : y < 170 ? hex('#9ee0df') : hex('#bceee2');
    pc.hline(0, W - 1, y, col);
  }
  // Minimal cyan city skyline behind character
  const rng = makeRng(909);
  for (let x = 0; x < W; ) {
    const bw = 20 + Math.floor(rng() * 24);
    const bh = 65 + Math.floor(rng() * 85);
    pc.rect(x, H - bh, bw, bh, hex('#3796b2'));
    pc.rect(x + bw - 5, H - bh, 5, bh, hex('#246f8a'));
    x += bw - 2;
  }
  // Diagonal white pixel web across upper right
  pc.line(156, 108, 255, 16, hex('#ffffff'));
  pc.line(157, 108, 255, 17, hex('#ffffff'));
  pc.line(156, 109, 255, 18, hex('#d4eef8'));

  // Close-up portrait of the established red-and-blue masked hero inside central 70% (40..216)
  const hero = new PixelCanvas(144, 144);
  // Shoulders (blue outer + red chest core) cleanly rounded inside safe central area
  hero.ellipse(72, 120, 48, 22, hex('#244ec8'));
  hero.ellipse(72, 120, 26, 22, hex('#dc2628'));
  hero.rect(24, 120, 96, 18, hex('#244ec8'));
  hero.rect(48, 120, 48, 18, hex('#dc2628'));
  // Head mask (bold rounded oval with clean shading, no blotchy ellipse)
  hero.ellipse(72, 66, 36, 40, hex('#dc2628'));
  // Top highlight band
  hero.ellipse(64, 42, 16, 10, hex('#f85c48'));
  // Subtle curved bottom jaw shading
  for (let y = 84; y <= 106; y++) {
    for (let x = 36; x <= 108; x++) {
      const dx = (x - 72) / 36;
      const dy = (y - 66) / 40;
      if (dx * dx + dy * dy <= 1 && dy > 0.48) hero.put(x, y, hex('#96141e'));
    }
  }
  // Crisp mask web seams
  hero.vline(72, 27, 66, hex('#96141e'));
  hero.line(72, 66, 48, 36, hex('#96141e'));
  hero.line(72, 66, 96, 36, hex('#96141e'));
  // Left & right large expressive white eye lenses with thick dark outline
  const leftEye: Array<[number, number]> = [[43, 56], [64, 65], [62, 79], [44, 73]];
  const rightEye: Array<[number, number]> = [[101, 56], [80, 65], [82, 79], [100, 73]];
  const leftOuter: Array<[number, number]> = [[39, 52], [68, 63], [65, 83], [40, 76]];
  const rightOuter: Array<[number, number]> = [[105, 52], [76, 63], [79, 83], [104, 76]];
  hero.polygon(leftOuter, OUTLINE);
  hero.polygon(rightOuter, OUTLINE);
  hero.polygon(leftEye, hex('#ffffff'));
  hero.polygon(rightEye, hex('#ffffff'));
  hero.outline(OUTLINE, true);
  hero.outline(OUTLINE);

  pc.blit(hero, 56, 56);
  return pc.scale(4);
}

export function buildAllUiAndEffects(): Record<string, PixelCanvas> {
  return {
    collectibles: buildCollectiblesSheet(),
    vfx_movement: buildVfxMovement(),
    vfx_arcade: buildVfxArcade(),
    ui_hud: buildUiHud(),
    ui_controls: buildUiControls(),
    logo_web_rush: buildLogo(),
    app_icon: buildAppIcon(),
  };
}
