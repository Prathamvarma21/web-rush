/**
 * Retro 16-bit parallax background layers, menu backgrounds and splash screen.
 * Uses restrained Bayer dithering and reference-matched cyan/mint/orange palettes.
 */
import { PixelCanvas, hex, mix, dither, makeRng, Color } from '../lib/pixel';
import { buildAllHeroSheets } from './hero64';
import { buildApartment, buildSkyscraper } from './buildings64';

/** Exact crop rects for the 5 distinct clouds in bg_clouds.png (1024x256). */
export const CLOUD_RECTS = [
  { key: 'cloud_0', x: 16, y: 24, w: 168, h: 64 },
  { key: 'cloud_1', x: 224, y: 16, w: 200, h: 72 },
  { key: 'cloud_2', x: 464, y: 28, w: 160, h: 60 },
  { key: 'cloud_3', x: 660, y: 18, w: 184, h: 68 },
  { key: 'cloud_4', x: 868, y: 26, w: 140, h: 56 },
] as const;

/** 1. bg_sky.png: 1024x1024 */
export function buildBgSky(): PixelCanvas {
  const W = 256;
  const H = 256;
  const pc = new PixelCanvas(W, H);
  const stops = [hex('#96dbdc'), hex('#b4e8e4'), hex('#cff3e4'), hex('#e6f8de')];
  for (let y = 0; y < H; y++) {
    const f = Math.min(1, y / 225) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(f));
    const local = f - i;
    const band = Math.floor(local * 4) / 4;
    const sub = local * 4 - Math.floor(local * 4);
    const a = mix(stops[i], stops[i + 1], band);
    const b = mix(stops[i], stops[i + 1], Math.min(1, band + 0.25));
    for (let x = 0; x < W; x++) {
      pc.put(x, y, dither(x, y, sub) ? b : a);
    }
  }
  return pc.scale(4);
}

interface SkylineSpec {
  seed: number;
  minW: number;
  maxW: number;
  minH: number;
  maxH: number;
  body: Color;
  shade: Color;
  topLight: Color;
  win: Color;
  winDensity: number;
  winW: number;
  winH: number;
  stepX: number;
  stepY: number;
  spires: boolean;
}

function drawSeamlessSkyline(spec: SkylineSpec): PixelCanvas {
  const W = 512;
  const H = 256;
  const pc = new PixelCanvas(W, H);
  const rng = makeRng(spec.seed);
  const plot = (x: number, y: number, c: Color) => pc.put(((x % W) + W) % W, y, c);

  // Solid base horizon band
  for (let y = H - 24; y < H; y++) {
    for (let x = 0; x < W; x++) pc.put(x, y, spec.body);
  }

  // Start first tower straddling x=0 so x=W-1 and x=0 share the exact same silhouette
  let x = -12;
  const towers: Array<{ x: number; w: number; top: number }> = [];
  while (x < W - 12) {
    const w = Math.floor(spec.minW + rng() * (spec.maxW - spec.minW));
    const clampedW = Math.min(w, W - 12 - x + 10);
    const h = Math.floor(spec.minH + Math.pow(rng(), 1.15) * (spec.maxH - spec.minH));
    towers.push({ x, w: Math.max(10, clampedW), top: H - h });
    x += Math.max(8, clampedW - Math.floor(rng() * 4) + 1);
  }

  for (const t of towers) {
    const shadeW = Math.max(3, Math.floor(t.w * 0.2));
    for (let y = t.top; y < H; y++) {
      for (let i = 0; i < t.w; i++) {
        plot(t.x + i, y, i >= t.w - shadeW ? spec.shade : spec.body);
      }
    }
    for (let i = 0; i < t.w - shadeW; i++) plot(t.x + i, t.top, spec.topLight);

    // Stepped crown or spire
    if (rng() < 0.55) {
      const cw = Math.max(6, Math.floor(t.w * (0.45 + rng() * 0.28)));
      const ch = 6 + Math.floor(rng() * 14);
      const cx = t.x + Math.floor((t.w - cw) / 2);
      for (let y = t.top - ch; y < t.top; y++) {
        for (let i = 0; i < cw; i++) plot(cx + i, y, i >= cw - 2 ? spec.shade : spec.body);
      }
      if (spec.spires && rng() < 0.55) {
        const ah = 8 + Math.floor(rng() * 14);
        const ax = cx + Math.floor(cw / 2);
        for (let y = t.top - ch - ah; y < t.top - ch; y++) plot(ax, y, spec.shade);
      }
    }

    if (spec.winDensity > 0) {
      for (let y = t.top + 6; y < H - 4; y += spec.stepY) {
        for (let i = 3; i + spec.winW < t.w - shadeW - 1; i += spec.stepX) {
          if (rng() > spec.winDensity) continue;
          for (let wy = 0; wy < spec.winH; wy++) {
            for (let wx = 0; wx < spec.winW; wx++) {
              plot(t.x + i + wx, y + wy, spec.win);
            }
          }
        }
      }
    }
  }
  return pc.scale(4); // 2048x1024
}

/** 2. bg_skyline_far.png: 2048x1024 */
export function buildBgSkylineFar(): PixelCanvas {
  return drawSeamlessSkyline({
    seed: 1001,
    minW: 16,
    maxW: 36,
    minH: 75,
    maxH: 155,
    body: hex('#8acbcd'),
    shade: hex('#7ebec2'),
    topLight: hex('#9ad7d8'),
    win: hex('#9ad7d8'),
    winDensity: 0,
    winW: 1,
    winH: 2,
    stepX: 5,
    stepY: 6,
    spires: true,
  });
}

/** 3. bg_skyline_mid.png: 2048x1024 */
export function buildBgSkylineMid(): PixelCanvas {
  return drawSeamlessSkyline({
    seed: 2002,
    minW: 22,
    maxW: 50,
    minH: 90,
    maxH: 190,
    body: hex('#43a6bf'),
    shade: hex('#3791a9'),
    topLight: hex('#5bbad0'),
    win: hex('#68c4d8'),
    winDensity: 0.45,
    winW: 2,
    winH: 3,
    stepX: 5,
    stepY: 6,
    spires: true,
  });
}

/** 4. bg_skyline_near.png: 2048x1024 */
export function buildBgSkylineNear(): PixelCanvas {
  return drawSeamlessSkyline({
    seed: 3003,
    minW: 28,
    maxW: 64,
    minH: 85,
    maxH: 215,
    body: hex('#267f9d'),
    shade: hex('#1d6985'),
    topLight: hex('#3a96b3'),
    win: hex('#4aa8c4'),
    winDensity: 0.72,
    winW: 3,
    winH: 4,
    stepX: 6,
    stepY: 8,
    spires: true,
  });
}

/** 5. bg_clouds.png: 1024x256 (5 distinct clouds inside CLOUD_RECTS) */
export function buildBgClouds(): PixelCanvas {
  const pc = new PixelCanvas(512, 128); // scaled 2x -> 1024x256
  const cream = hex('#fbf9e6');
  const white = hex('#f4fbf8');
  const mintShade = hex('#cce8e6');

  const drawCloud = (cx: number, cy: number, rx: number, ry: number, puffs: Array<[number, number, number, number]>) => {
    // Mint underside shadow first
    pc.rect(cx - rx + 2, cy + 1, rx * 2 - 4, ry, mintShade);
    for (const [ox, oy, prx, pry] of puffs) {
      pc.ellipse(cx + ox, cy + oy + 2, prx, pry, mintShade);
    }
    // White body
    pc.rect(cx - rx + 1, cy - 1, rx * 2 - 2, ry - 1, white);
    for (const [ox, oy, prx, pry] of puffs) {
      pc.ellipse(cx + ox, cy + oy, prx, pry, white);
    }
    // Pale cream top highlight
    for (const [ox, oy, prx, pry] of puffs) {
      pc.ellipse(cx + ox - 1, cy + oy - 2, Math.max(3, prx - 2), Math.max(2, pry - 2), cream);
    }
  };

  drawCloud(50, 29, 34, 6, [[-18, -2, 12, 6], [0, -6, 16, 8], [18, -1, 11, 5]]);
  drawCloud(162, 28, 42, 7, [[-24, -1, 13, 6], [-5, -7, 18, 9], [16, -4, 15, 7], [30, 0, 10, 5]]);
  drawCloud(272, 30, 32, 6, [[-14, -3, 13, 6], [4, -6, 15, 8], [20, -1, 10, 5]]);
  drawCloud(376, 28, 38, 7, [[-20, -2, 12, 6], [-2, -6, 17, 8], [18, -3, 14, 7]]);
  drawCloud(468, 28, 28, 5, [[-12, -2, 11, 5], [2, -5, 13, 7], [15, -1, 9, 4]]);

  return pc.scale(2);
}

// ---------------------------------------------------------------------------
// 3 Menu Backgrounds + 1 Splash Screen (1080x1920 = 270x480 scaled 4x)
// ---------------------------------------------------------------------------

function makePortraitBackdrop(): PixelCanvas {
  const W = 270;
  const H = 480;
  const pc = new PixelCanvas(W, H);
  // Sky
  const sky = buildBgSky().resize(W, H);
  pc.blit(sky, 0, 0);
  // Far, mid, near skylines cropped into portrait bottom 360px
  const far = buildBgSkylineFar().resize(540, 270);
  const mid = buildBgSkylineMid().resize(540, 270);
  const near = buildBgSkylineNear().resize(540, 270);
  pc.blit(far.crop(40, 0, W, 270), 0, H - 280);
  pc.blit(mid.crop(110, 0, W, 270), 0, H - 255);
  pc.blit(near.crop(190, 0, W, 270), 0, H - 225);
  return pc;
}

/** 6. menu_main_bg.png: 1080x1920 */
export function buildMenuMainBg(): PixelCanvas {
  const pc = makePortraitBackdrop();
  const clouds = buildBgClouds().resize(512, 128);
  pc.blit(clouds.crop(8, 0, 120, 64), 20, 48);
  pc.blit(clouds.crop(110, 0, 130, 64), 140, 82);

  // Orange brick rooftop edge in lower third (y = 356..480)
  const apt = buildApartment().resize(180, 360);
  pc.blit(apt.crop(0, 0, 150, 124), 0, 356);
  // Rooftop ledge extension shadow
  pc.rect(149, 360, 4, 120, hex('#46160a'));

  // Hero standing near edge looking over city (lower third, clean upper-middle!)
  const hero = buildAllHeroSheets().hero_idle.crop(0, 0, 64, 64);
  pc.blit(hero, 78, 300);

  return pc.scale(4);
}

/** 7. menu_levels_bg.png: 1080x1920 */
export function buildMenuLevelsBg(): PixelCanvas {
  const pc = makePortraitBackdrop();
  // Soft pale mist overlay in center so level cards stay readable
  const mist = hex('#d9f3eb', 95);
  pc.rect(0, 110, 270, 250, mist);
  // Left & right foreground brick framing at bottom
  const apt = buildApartment().resize(128, 256);
  const skyB = buildSkyscraper().resize(96, 384);
  pc.blit(apt.crop(20, 0, 96, 120), 0, 365);
  pc.blit(skyB.crop(0, 0, 80, 160), 198, 340);
  return pc.scale(4);
}

/** 8. menu_gameover_bg.png: 1080x1920 */
export function buildMenuGameoverBg(): PixelCanvas {
  const W = 270;
  const H = 480;
  const pc = new PixelCanvas(W, H);
  // Deep navy night gradient with ordered dithering
  const stops = [hex('#050814'), hex('#0b1328'), hex('#11223d'), hex('#17324e')];
  for (let y = 0; y < H; y++) {
    const f = Math.min(1, y / 440) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(f));
    const local = f - i;
    const band = Math.floor(local * 4) / 4;
    const sub = local * 4 - Math.floor(local * 4);
    const a = mix(stops[i], stops[i + 1], band);
    const b = mix(stops[i], stops[i + 1], Math.min(1, band + 0.25));
    for (let x = 0; x < W; x++) pc.put(x, y, dither(x, y, sub) ? b : a);
  }
  // Sparse stars in upper sky
  const rng = makeRng(777);
  for (let i = 0; i < 45; i++) {
    const sx = Math.floor(rng() * W);
    const sy = Math.floor(rng() * 180);
    pc.put(sx, sy, rng() > 0.7 ? hex('#9ab8d8') : hex('#445b82'));
  }
  // Layered dark navy & muted teal silhouettes
  const paintNightLayer = (seed: number, body: Color, shade: Color, minH: number, maxH: number, litChance: number) => {
    const r = makeRng(seed);
    let x = 0;
    while (x < W) {
      const w = 18 + Math.floor(r() * 34);
      const h = minH + Math.floor(r() * (maxH - minH));
      const top = H - h;
      pc.rect(x, top, w, h, body);
      pc.rect(x + w - Math.max(3, Math.floor(w * 0.2)), top, Math.max(3, Math.floor(w * 0.2)), h, shade);
      for (let wy = top + 8; wy < H - 8; wy += 9) {
        for (let wx = x + 3; wx < x + w - 6; wx += 6) {
          if (r() < litChance) pc.rect(wx, wy, 2, 3, hex('#e8a840'));
        }
      }
      x += w - 2;
    }
  };
  paintNightLayer(811, hex('#132842'), hex('#0d1d32'), 150, 260, 0.04);
  paintNightLayer(822, hex('#0d1d34'), hex('#081224'), 95, 195, 0.07);
  // Subtle dark center vignette for score card readability
  pc.rect(0, 120, W, 240, hex('#060a16', 110));
  return pc.scale(4);
}

/** 9. splash_screen.png: 1080x1920 */
export function buildSplashScreen(): PixelCanvas {
  const pc = makePortraitBackdrop();
  const clouds = buildBgClouds().resize(512, 128);
  pc.blit(clouds.crop(15, 0, 120, 64), 76, 52);

  // Two tall framing orange-brown brick skyscrapers on left & right extending to bottom edge
  const skyL = buildSkyscraper().resize(96, 384);
  const skyR = buildSkyscraper().resize(96, 384);
  pc.blit(skyL, -22, 110);
  pc.blit(skyR, 200, 96);

  // Thin crisp white web from right skyscraper anchor down to swinging hero in center
  const heroSwing = buildAllHeroSheets().hero_swing.crop(0, 0, 64, 64);
  const hx = 98;
  const hy = 228;
  const handX = hx + 44;
  const handY = hy + 10;
  pc.line(handX, handY, 204, 132, hex('#ffffff'));
  pc.line(handX + 1, handY, 205, 132, hex('#d9eef2'));
  pc.blit(heroSwing, hx, hy);

  return pc.scale(4);
}

export function buildAllBackgroundsAndMenus(): Record<string, PixelCanvas> {
  return {
    bg_sky: buildBgSky(),
    bg_skyline_far: buildBgSkylineFar(),
    bg_skyline_mid: buildBgSkylineMid(),
    bg_skyline_near: buildBgSkylineNear(),
    bg_clouds: buildBgClouds(),
    menu_main_bg: buildMenuMainBg(),
    menu_levels_bg: buildMenuLevelsBg(),
    menu_gameover_bg: buildMenuGameoverBg(),
    splash_screen: buildSplashScreen(),
  };
}
