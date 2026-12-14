/**
 * Authentic 16-bit pixel-art asset generator for Mission 10: CITY GUARDIAN.
 * Includes 25 environment/concept/preview/victory assets + 1 master boss + 9 boss animation sheets.
 * Palette: deep navy architecture, metallic purple panels, crimson warning lights,
 * cyan energy systems, steel-grey structures.
 */
import { PixelCanvas, hex, mix, dither, packSheet } from '../lib/pixel';

const PAL = {
  outline: hex('#0b0c18'),
  navyDeep: hex('#0f142a'),
  navyMid: hex('#1a2346'),
  navyLight: hex('#283868'),

  purpleDark: hex('#2a1d42'),
  purpleMid: hex('#46326c'),
  purpleLight: hex('#6c50a0'),

  steelDark: hex('#2a3140'),
  steelMid: hex('#4c5870'),
  steelLight: hex('#8294b4'),

  cyanCore: hex('#4af4ff'),
  cyanGlow: hex('#b4fcff'),
  cyanDark: hex('#187c9c'),

  crimson: hex('#e6243c'),
  crimsonGlow: hex('#ff7484'),
  amber: hex('#ffbe2e'),

  sunriseTop: hex('#283a6e'),
  sunriseMid: hex('#d46a4e'),
  sunriseGold: hex('#ffd468'),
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
    const base = t < 0.55 ? mix(PAL.navyDeep, PAL.purpleDark, t / 0.55) : mix(PAL.purpleDark, PAL.navyMid, (t - 0.55) / 0.45);
    for (let x = 0; x < pc.w; x++) {
      const band = dither(x, y, 0.2) ? mix(base, PAL.purpleMid, 0.16) : base;
      pc.set(x, y, band);
    }
  }
  return pc.scale(2); // 512x1024
}

function buildSkyline(towers: Array<[number, number, number]>, bodyCol: number, winCol: number): PixelCanvas {
  const pc = new PixelCanvas(256, 256);
  for (const [x, w, h] of towers) {
    const top = 256 - h;
    pc.rect(x, top, w, h, bodyCol);
    hl(pc, x, top, w, PAL.cyanDark);
    for (let wy = top + 10; wy < 246; wy += 12) {
      for (let wx = x + 5; wx < x + w - 6; wx += 8) {
        if (((wx + wy) % 5) !== 0) {
          pc.rect(wx, wy, 4, 6, ((wx + wy) % 13 === 0) ? PAL.crimson : winCol);
        }
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildFortressTiles(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const t = new PixelCanvas(32, 32);
    t.rect(0, 0, 32, 32, PAL.purpleDark);
    t.rect(2, 2, 28, 28, PAL.steelDark);
    hl(t, 2, 2, 28, PAL.steelMid);
    vl(t, 16, 2, 28, PAL.outline);
    if (f < 4) {
      hl(t, 0, 0, 32, PAL.outline);
      hl(t, 0, 1, 32, PAL.steelLight);
      hl(t, 0, 2, 32, PAL.cyanCore);
    } else {
      t.rect(7, 7, 18, 18, PAL.outline);
      t.rect(9, 9, 14, 14, PAL.navyDeep);
      hl(t, 10, 12, 12, PAL.cyanDark);
      if (f % 2 === 0) t.rect(20, 10, 2, 2, PAL.crimson);
    }
    frames.push(t.scale(2));
  }
  return packRow(frames); // 512x64
}

function buildLaboratoryBg(): PixelCanvas {
  const pc = new PixelCanvas(256, 256);
  pc.rect(0, 0, 256, 256, PAL.navyDeep);
  for (let x = 0; x < 256; x += 32) {
    vl(pc, x, 0, 256, PAL.steelDark);
    pc.rect(x + 8, 28, 16, 180, PAL.purpleDark);
    hl(pc, x + 8, 60, 16, PAL.cyanDark);
    hl(pc, x + 8, 140, 16, PAL.cyanDark);
  }
  hl(pc, 0, 36, 256, PAL.steelMid);
  hl(pc, 0, 210, 256, PAL.steelMid);
  return pc.scale(2); // 512x512
}

function buildLaboratoryTiles(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const t = new PixelCanvas(32, 32);
    t.rect(0, 0, 32, 32, PAL.navyMid);
    t.rect(1, 1, 30, 30, PAL.steelDark);
    hl(t, 0, 0, 32, PAL.outline);
    hl(t, 0, 1, 32, PAL.cyanCore);
    if (f % 2 === 1) {
      t.rect(6, 12, 20, 8, PAL.purpleMid);
      hl(t, 8, 15, 16, PAL.cyanDark);
    }
    frames.push(t.scale(2));
  }
  return packRow(frames); // 512x64
}

function buildEnergyPlatform(): PixelCanvas {
  const pc = new PixelCanvas(64, 16);
  pc.rect(2, 3, 60, 10, PAL.outline);
  pc.rect(3, 4, 58, 8, PAL.purpleMid);
  hl(pc, 3, 4, 58, PAL.cyanCore);
  hl(pc, 3, 11, 58, PAL.cyanDark);
  return pc.scale(2); // 128x32
}

function buildLaserEmitter(): PixelCanvas {
  const base = new PixelCanvas(32, 24);
  base.rect(6, 6, 20, 14, PAL.steelDark);
  hl(base, 6, 6, 20, PAL.steelLight);
  base.rect(12, 10, 8, 6, PAL.crimson);
  const head = new PixelCanvas(32, 24);
  head.rect(10, 4, 12, 16, PAL.purpleMid);
  head.rect(13, 16, 6, 6, PAL.crimsonGlow);
  return packRow([base.scale(2), head.scale(2)]); // 128x48
}

function buildShieldGenerator(): PixelCanvas {
  const pc = new PixelCanvas(32, 32);
  pc.rect(6, 18, 20, 12, PAL.steelDark);
  hl(pc, 6, 18, 20, PAL.steelLight);
  pc.rect(11, 6, 10, 12, PAL.purpleMid);
  pc.rect(13, 8, 6, 8, PAL.cyanCore);
  return pc.scale(2); // 64x64
}

function buildEnergyCore(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32);
    c.rect(8, 2, 16, 6, PAL.steelDark);
    c.rect(8, 24, 16, 6, PAL.steelDark);
    const r = 6 + (f % 3);
    c.disc(16, 16, r + 2, PAL.cyanDark);
    c.disc(16, 16, r, PAL.cyanCore);
    c.disc(16, 16, Math.max(2, r - 3), PAL.cyanGlow);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildTurret(): PixelCanvas {
  const base = new PixelCanvas(32, 24);
  base.rect(8, 12, 16, 10, PAL.steelDark);
  hl(base, 8, 12, 16, PAL.steelLight);
  const barrel = new PixelCanvas(32, 24);
  barrel.rect(10, 6, 14, 10, PAL.purpleMid);
  barrel.rect(2, 9, 10, 4, PAL.steelLight);
  barrel.rect(14, 8, 4, 4, PAL.crimson);
  return packRow([base.scale(2), barrel.scale(2)]); // 128x48
}

function buildEliteDrone(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32);
    const bob = f % 2 === 0 ? 0 : 1;
    c.rect(7, 10 + bob, 18, 11, PAL.outline);
    c.rect(8, 11 + bob, 16, 9, PAL.purpleMid);
    hl(c, 8, 11 + bob, 16, PAL.steelLight);
    c.rect(12, 14 + bob, 6, 3, f % 2 === 0 ? PAL.crimson : PAL.cyanCore);
    hl(c, 3, 9 + bob, 6, PAL.cyanCore);
    hl(c, 23, 9 + bob, 6, PAL.cyanCore);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildMechanicalArm(): PixelCanvas {
  const arm = new PixelCanvas(32, 32);
  arm.rect(12, 0, 8, 16, PAL.steelMid);
  hl(arm, 10, 14, 12, PAL.amber);
  const claw = new PixelCanvas(32, 32);
  claw.rect(10, 6, 12, 10, PAL.purpleMid);
  vl(claw, 8, 14, 12, PAL.steelLight);
  vl(claw, 23, 14, 12, PAL.steelLight);
  return packRow([arm.scale(2), claw.scale(2)]); // 128x64
}

function buildSecurityDoor(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(32, 48);
    c.rect(2, 2, 28, 44, PAL.steelDark);
    const openH = f * 10;
    if (42 - openH > 0) {
      c.rect(5, 4, 22, 40 - openH, PAL.purpleDark);
      hl(c, 5, 4 + Math.max(0, 38 - openH), 22, f === 3 ? PAL.cyanCore : PAL.crimson);
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x96
}

function buildBossArenaFloor(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(32, 24);
    c.rect(0, 0, 32, 24, PAL.steelDark);
    hl(c, 0, 0, 32, PAL.outline);
    hl(c, 0, 1, 32, PAL.steelLight);
    hl(c, 0, 3, 32, f % 2 === 0 ? PAL.cyanCore : PAL.purpleLight);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x48
}

function buildBossArenaPlatforms(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(32, 16);
    c.rect(1, 2, 30, 10, PAL.purpleMid);
    hl(c, 1, 2, 30, f % 2 === 0 ? PAL.cyanCore : PAL.amber);
    hl(c, 1, 11, 30, PAL.steelDark);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x32
}

function buildBossArenaBg(): PixelCanvas {
  const pc = new PixelCanvas(256, 256);
  pc.rect(0, 0, 256, 256, PAL.navyDeep);
  for (let i = 0; i < 6; i++) {
    const x = i * 44 + 4;
    const h = 100 + (i % 3) * 35;
    pc.rect(x, 256 - h, 34, h, PAL.navyMid);
    hl(pc, x, 256 - h, 34, PAL.cyanDark);
  }
  return pc.scale(2); // 512x512
}

function buildEnergyProjectile(): PixelCanvas {
  const pc = new PixelCanvas(16, 16);
  pc.disc(8, 8, 6, PAL.cyanDark);
  pc.disc(8, 8, 4, PAL.cyanCore);
  pc.disc(8, 8, 2, PAL.cyanGlow);
  return pc.scale(2); // 32x32
}

function buildShieldEffect(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32);
    const r = 12 + (f % 2);
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2 + f * 0.4;
      const px = Math.round(16 + Math.cos(ang) * r);
      const py = Math.round(16 + Math.sin(ang) * r);
      c.set(px, py, a % 2 === 0 ? PAL.cyanCore : PAL.cyanGlow);
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildVictoryBg(): PixelCanvas {
  const pc = new PixelCanvas(256, 256);
  for (let y = 0; y < 256; y++) {
    const t = y / 255;
    const c = t < 0.5 ? mix(PAL.sunriseTop, PAL.sunriseMid, t * 2) : mix(PAL.sunriseMid, PAL.sunriseGold, (t - 0.5) * 2);
    hl(pc, 0, y, 256, c);
  }
  pc.disc(196, 110, 26, PAL.sunriseGold);
  for (let i = 0; i < 7; i++) {
    const x = i * 38;
    const h = 65 + (i % 3) * 24;
    pc.rect(x, 256 - h, 30, h, PAL.navyMid);
  }
  return pc.scale(2); // 512x512
}

// ── GIANT MECHANICAL GUARDIAN BOSS (128x128 cells, facing LEFT) ──────────────
function drawGuardianFrame(opts: {
  bobY?: number;
  legStride?: number;
  armRaiseY?: number;
  armExtendX?: number;
  coreOpen?: boolean;
  coreRadius?: number;
  crimsonAlert?: boolean;
  recoilX?: number;
  kneelY?: number;
}): PixelCanvas {
  const c = new PixelCanvas(64, 64); // scaled 2x -> 128x128
  const ox = opts.recoilX ?? 0;
  const oy = (opts.bobY ?? 0) + (opts.kneelY ?? 0);
  const stride = opts.legStride ?? 0;
  const coreR = opts.coreRadius ?? 4;
  const accent = opts.crimsonAlert ? PAL.crimsonGlow : PAL.crimson;

  // Reinforced mechanical legs
  c.rect(20 + ox - stride, 44 + oy, 9, 18 - Math.min(8, opts.kneelY ?? 0), PAL.outline);
  c.rect(21 + ox - stride, 45 + oy, 7, 16 - Math.min(8, opts.kneelY ?? 0), PAL.steelDark);
  c.rect(35 + ox + stride, 44 + oy, 9, 18 - Math.min(8, opts.kneelY ?? 0), PAL.outline);
  c.rect(36 + ox + stride, 45 + oy, 7, 16 - Math.min(8, opts.kneelY ?? 0), PAL.steelMid);

  // Heavy torso & broad mechanical shoulders
  c.rect(14 + ox, 16 + oy, 36, 28, PAL.outline);
  c.rect(15 + ox, 17 + oy, 34, 26, PAL.purpleDark);
  c.rect(17 + ox, 19 + oy, 30, 22, PAL.steelDark);
  // Broad shoulders
  c.rect(10 + ox, 14 + oy, 12, 12, PAL.purpleMid);
  hl(c, 10 + ox, 14 + oy, 12, PAL.steelLight);
  c.rect(42 + ox, 14 + oy, 12, 12, PAL.purpleMid);
  hl(c, 42 + ox, 14 + oy, 12, PAL.steelLight);
  // Crimson warning shoulder stripes
  hl(c, 11 + ox, 16 + oy, 8, accent);
  hl(c, 45 + ox, 16 + oy, 8, accent);

  // Head with red sensor eyes (facing left)
  c.rect(22 + ox, 6 + oy, 20, 11, PAL.outline);
  c.rect(23 + ox, 7 + oy, 18, 9, PAL.steelMid);
  c.rect(24 + ox, 10 + oy, 7, 3, accent);

  // Chest power core (clearly readable vulnerable target)
  if (opts.coreOpen) {
    c.rect(23 + ox, 23 + oy, 18, 14, PAL.outline);
    c.disc(32 + ox, 30 + oy, coreR + 2, PAL.cyanDark);
  }
  c.disc(32 + ox, 30 + oy, coreR, PAL.cyanCore);
  c.disc(32 + ox, 30 + oy, Math.max(2, coreR - 2), PAL.cyanGlow);

  // Articulated left attack arm (facing left)
  const ay = 22 + oy + (opts.armRaiseY ?? 0);
  const ax = 6 + ox - (opts.armExtendX ?? 0);
  c.rect(ax, ay, 12, 18, PAL.outline);
  c.rect(ax + 1, ay + 1, 10, 16, PAL.purpleMid);
  c.rect(ax + 2, ay + 12, 8, 5, PAL.steelLight);

  return c.scale(2); // 128x128
}

function buildBossSheets(): Record<string, PixelCanvas> {
  const master = drawGuardianFrame({});
  const idle = packRow([
    drawGuardianFrame({ bobY: 0, coreRadius: 4 }),
    drawGuardianFrame({ bobY: -1, coreRadius: 5 }),
    drawGuardianFrame({ bobY: 0, coreRadius: 4 }),
    drawGuardianFrame({ bobY: 1, coreRadius: 3 }),
  ]);
  const walk = packRow([
    drawGuardianFrame({ legStride: -3, bobY: 0 }),
    drawGuardianFrame({ legStride: -1, bobY: -1 }),
    drawGuardianFrame({ legStride: 2, bobY: 0 }),
    drawGuardianFrame({ legStride: 3, bobY: 0 }),
    drawGuardianFrame({ legStride: 1, bobY: -1 }),
    drawGuardianFrame({ legStride: -2, bobY: 0 }),
  ]);
  const slam = packRow([
    drawGuardianFrame({ armRaiseY: -4 }),
    drawGuardianFrame({ armRaiseY: -10 }),
    drawGuardianFrame({ armRaiseY: -14, crimsonAlert: true }),
    drawGuardianFrame({ armRaiseY: -6, armExtendX: 4, crimsonAlert: true }),
    drawGuardianFrame({ armRaiseY: 12, armExtendX: 6, crimsonAlert: true }),
    drawGuardianFrame({ armRaiseY: 14, armExtendX: 6 }),
    drawGuardianFrame({ armRaiseY: 8, armExtendX: 2 }),
    drawGuardianFrame({ armRaiseY: 2 }),
  ]);
  const charge = packRow([
    drawGuardianFrame({ coreOpen: true, coreRadius: 3 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 4 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 5 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 6 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 6, crimsonAlert: true }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 7, crimsonAlert: true }),
  ]);
  const fire = packRow([
    drawGuardianFrame({ coreOpen: true, coreRadius: 6, armExtendX: 4 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 7, armExtendX: 6 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 5, recoilX: 2 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 4, recoilX: 1 }),
    drawGuardianFrame({ coreRadius: 4 }),
    drawGuardianFrame({ coreRadius: 4 }),
  ]);
  const stunned = packRow([
    drawGuardianFrame({ coreOpen: true, coreRadius: 6, kneelY: 4, armRaiseY: 6 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 5, kneelY: 5, armRaiseY: 7 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 6, kneelY: 4, armRaiseY: 6 }),
    drawGuardianFrame({ coreOpen: true, coreRadius: 5, kneelY: 5, armRaiseY: 7 }),
  ]);
  const damage = packRow([
    drawGuardianFrame({ recoilX: 4, crimsonAlert: true }),
    drawGuardianFrame({ recoilX: 2, coreOpen: true }),
    drawGuardianFrame({ recoilX: 3, crimsonAlert: true }),
    drawGuardianFrame({ recoilX: 0 }),
  ]);
  const phaseTwo = packRow([
    drawGuardianFrame({ crimsonAlert: true, coreOpen: true, coreRadius: 4 }),
    drawGuardianFrame({ crimsonAlert: true, coreOpen: true, coreRadius: 5, armRaiseY: -4 }),
    drawGuardianFrame({ crimsonAlert: true, coreOpen: true, coreRadius: 6, armRaiseY: -8 }),
    drawGuardianFrame({ crimsonAlert: true, coreOpen: true, coreRadius: 6, armRaiseY: -8 }),
    drawGuardianFrame({ crimsonAlert: true, coreOpen: true, coreRadius: 5, armRaiseY: -4 }),
    drawGuardianFrame({ crimsonAlert: true, coreOpen: true, coreRadius: 5 }),
  ]);
  const defeat = packRow([
    drawGuardianFrame({ recoilX: 2, crimsonAlert: true }),
    drawGuardianFrame({ kneelY: 3, recoilX: 2 }),
    drawGuardianFrame({ kneelY: 6, armRaiseY: 6 }),
    drawGuardianFrame({ kneelY: 9, armRaiseY: 10, coreRadius: 2 }),
    drawGuardianFrame({ kneelY: 12, armRaiseY: 12, coreRadius: 2 }),
    drawGuardianFrame({ kneelY: 14, armRaiseY: 14, coreRadius: 1 }),
    drawGuardianFrame({ kneelY: 16, armRaiseY: 14, coreRadius: 1 }),
    drawGuardianFrame({ kneelY: 16, armRaiseY: 14, coreRadius: 0 }),
  ]);

  return {
    boss_master: master,
    boss_idle: idle,
    boss_walk: walk,
    boss_slam: slam,
    boss_charge: charge,
    boss_fire: fire,
    boss_stunned: stunned,
    boss_damage: damage,
    boss_phase_two: phaseTwo,
    boss_defeat: defeat,
  };
}

function buildConcept(w: number, h: number, sky: PixelCanvas, bgFar: PixelCanvas, bgMid: PixelCanvas, extra?: PixelCanvas): PixelCanvas {
  const pc = new PixelCanvas(w, h);
  for (let y = 0; y < h; y += sky.h) {
    for (let x = 0; x < w; x += sky.w) pc.blit(sky, x, y);
  }
  for (let x = 0; x < w; x += bgFar.w) pc.blit(bgFar, x, h - 760);
  for (let x = 0; x < w; x += bgMid.w) pc.blit(bgMid, x, h - 620);
  pc.rect(0, h - 380, w, 380, PAL.steelDark);
  if (extra) pc.blit(extra.scale(2), Math.round(w * 0.55), h - 620);
  pc.rect(Math.round(w * 0.25), h - 440, 26, 26, hex('#e22634'));
  pc.rect(Math.round(w * 0.25) + 4, h - 414, 18, 22, hex('#1d56d8'));
  return pc;
}

export function buildMission10Assets(): Record<string, PixelCanvas> {
  const sky = buildSky();
  const bgFar = buildSkyline([[8, 34, 150], [50, 42, 185], [100, 34, 140], [146, 44, 195], [202, 40, 165]], PAL.navyMid, PAL.cyanDark);
  const bgMid = buildSkyline([[4, 44, 175], [60, 38, 205], [112, 48, 160], [174, 42, 215], [224, 30, 150]], PAL.purpleDark, PAL.cyanCore);
  const bgNear = buildSkyline([[0, 56, 125], [72, 48, 155], [134, 62, 135], [208, 48, 165]], PAL.steelDark, PAL.amber);
  const labBg = buildLaboratoryBg();
  const boss = buildBossSheets();

  const preview = new PixelCanvas(1280, 720);
  for (let x = 0; x < 1280; x += sky.w) preview.blit(sky, x, 0);
  for (let x = 0; x < 1280; x += bgFar.w) preview.blit(bgFar, x, 200);
  preview.rect(0, 520, 1280, 200, PAL.steelDark);
  preview.blit(boss.boss_master.scale(2), 760, 264);
  preview.rect(340, 440, 26, 26, hex('#e22634'));
  preview.rect(344, 466, 18, 22, hex('#1d56d8'));

  return {
    concept_exterior: buildConcept(1080, 1920, sky, bgFar, bgMid),
    concept_laboratory: buildConcept(1080, 1920, labBg, labBg, labBg),
    concept_boss_arena: buildConcept(1080, 1920, sky, bgFar, bgMid, boss.boss_master),
    preview,
    sky,
    bg_far: bgFar,
    bg_mid: bgMid,
    bg_near: bgNear,
    fortress_tiles: buildFortressTiles(),
    laboratory_bg: labBg,
    laboratory_tiles: buildLaboratoryTiles(),
    energy_platform: buildEnergyPlatform(),
    laser_emitter: buildLaserEmitter(),
    shield_generator: buildShieldGenerator(),
    energy_core: buildEnergyCore(),
    turret: buildTurret(),
    elite_drone: buildEliteDrone(),
    mechanical_arm: buildMechanicalArm(),
    security_door: buildSecurityDoor(),
    boss_arena_floor: buildBossArenaFloor(),
    boss_arena_platforms: buildBossArenaPlatforms(),
    boss_arena_bg: buildBossArenaBg(),
    energy_projectile: buildEnergyProjectile(),
    shield_effect: buildShieldEffect(),
    victory_bg: buildVictoryBg(),
    ...boss,
  };
}
