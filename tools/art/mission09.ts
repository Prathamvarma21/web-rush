/**
 * Authentic 16-bit pixel-art asset generator for Mission 09: THE FINAL SWING.
 * Theme: Collapsing metropolitan city during a major fictional emergency.
 * Palette: dramatic red-orange skies, damaged concrete, dark smoke, ash-grey buildings,
 * exposed structural steel. Environmental destruction only.
 */
import { PixelCanvas, hex, mix, dither, packSheet } from '../lib/pixel';

const PAL = {
  outline: hex('#141012'),
  skyTop: hex('#421210'),
  skyMid: hex('#8a2814'),
  skyLow: hex('#d45a1e'),

  ashDark: hex('#2c2a2e'),
  ashMid: hex('#48444a'),
  ashLight: hex('#6e6870'),

  brickDark: hex('#46221c'),
  brickMid: hex('#6c362c'),
  brickLight: hex('#924c3c'),

  concDark: hex('#3c3e42'),
  concMid: hex('#62666c'),
  concLight: hex('#8c9096'),

  steelDark: hex('#2b3038'),
  steelMid: hex('#4a5462'),
  steelLight: hex('#7c8a9c'),
  rust: hex('#8e3e22'),

  smokeDark: hex('#262226'),
  smokeMid: hex('#443c42'),
  dustLight: hex('#9e9288'),

  redAlert: hex('#ff2e2e'),
  redGlow: hex('#ff8854'),
  amber: hex('#ffbe2e'),
  cyanBeacon: hex('#4af0ff'),
  glassShard: hex('#8ad0e8'),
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
    for (let x = 0; x < pc.w; x++) {
      const band = dither(x, y, 0.25) ? mix(base, PAL.skyLow, 0.14) : base;
      pc.set(x, y, band);
    }
  }
  return pc.scale(2); // 512x1024
}

function buildRuinedSkyline(towers: Array<[number, number, number, number]>, baseCol: number, accentCol: number): PixelCanvas {
  const pc = new PixelCanvas(256, 256);
  for (const [x, w, h, notch] of towers) {
    const top = 256 - h;
    pc.rect(x, top, w, h, baseCol);
    // Jagged broken roofline
    pc.rect(x + notch, top, Math.max(4, Math.floor(w * 0.25)), 10, 0);
    hl(pc, x, top, notch, accentCol);
    for (let wy = top + 14; wy < 246; wy += 12) {
      for (let wx = x + 5; wx < x + w - 6; wx += 8) {
        if (((wx + wy) % 7) !== 0) {
          pc.rect(wx, wy, 4, 6, ((wx + wy) % 11 === 0) ? PAL.skyLow : accentCol);
        }
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildDamagedBrickTiles(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const t = new PixelCanvas(32, 32);
    t.rect(0, 0, 32, 32, PAL.brickMid);
    for (let y = 0; y < 32; y += 6) {
      hl(t, 0, y, 32, PAL.outline);
      const off = (y / 6) % 2 === 0 ? 0 : 8;
      for (let x = off; x < 32; x += 16) vl(t, x, y, 6, PAL.outline);
    }
    // Diagonal crack
    for (let k = 0; k < 14; k++) {
      t.set(6 + k, 4 + Math.floor(k * 1.3), PAL.outline);
    }
    if (f < 4) {
      // Fractured roof cap
      hl(t, 0, 0, 32, PAL.outline);
      hl(t, 0, 1, 32, PAL.concLight);
      hl(t, 0, 2, 32, PAL.concMid);
      if (f % 2 === 1) t.rect(18, 0, 6, 4, PAL.brickDark);
    } else {
      // Damaged window
      t.rect(7, 6, 18, 20, PAL.outline);
      t.rect(9, 8, 14, 16, PAL.ashDark);
      hl(t, 10, 10, 8, PAL.skyLow);
    }
    frames.push(t.scale(2));
  }
  return packRow(frames); // 512x64
}

function buildDamagedConcreteTiles(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const t = new PixelCanvas(32, 32);
    t.rect(0, 0, 32, 32, PAL.concMid);
    // Exposed rebar rods
    if (f % 2 === 0) {
      vl(t, 8, 2, 26, PAL.rust);
      vl(t, 22, 4, 24, PAL.rust);
    }
    // Cracks & chipped concrete
    for (let k = 0; k < 12; k++) {
      t.set(20 - k, 6 + k, PAL.outline);
    }
    if (f < 4) {
      hl(t, 0, 0, 32, PAL.outline);
      hl(t, 0, 1, 32, PAL.concLight);
      hl(t, 0, 3, 32, PAL.concDark);
    }
    frames.push(t.scale(2));
  }
  return packRow(frames); // 512x64
}

function buildExposedSteelTiles(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const t = new PixelCanvas(32, 32);
    // Girder frame with transparent gaps
    t.rect(0, 0, 32, 5, PAL.steelMid);
    hl(t, 0, 0, 32, PAL.steelLight);
    t.rect(0, 27, 32, 5, PAL.steelDark);
    vl(t, 2, 0, 32, PAL.steelMid);
    vl(t, 28, 0, 32, PAL.steelDark);
    // Diagonal bent brace
    for (let i = 0; i < 24; i++) {
      const bx = 4 + i;
      const by = f % 2 === 0 ? 4 + i : 27 - i;
      t.set(bx, by, PAL.rust);
      t.set(bx + 1, by, PAL.steelLight);
    }
    frames.push(t.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildCollapsePlatform(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const c = new PixelCanvas(32, 24);
    const drop = Math.max(0, f - 4) * 3;
    const split = Math.max(0, f - 3) * 2;
    // Left half
    c.rect(2, 4 + drop, 14 - Math.min(4, split), 8, PAL.concMid);
    hl(c, 2, 4 + drop, 14 - Math.min(4, split), f >= 2 ? PAL.amber : PAL.concLight);
    // Right half
    c.rect(16 + Math.min(4, split), 4 + drop, 14 - Math.min(4, split), 8, PAL.concMid);
    hl(c, 16 + Math.min(4, split), 4 + drop, 14 - Math.min(4, split), f >= 2 ? PAL.amber : PAL.concLight);
    if (f >= 1) {
      vl(c, 15, 4 + drop, 8, PAL.outline);
      vl(c, 16, 4 + drop, 8, PAL.outline);
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 512x48
}

function buildFallingDebris(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(16, 16);
    if (f === 0) {
      c.rect(3, 4, 10, 8, PAL.concMid);
      hl(c, 3, 4, 10, PAL.concLight);
    } else if (f === 1) {
      c.rect(4, 5, 8, 6, PAL.brickMid);
      hl(c, 4, 5, 8, PAL.brickLight);
    } else if (f === 2) {
      c.rect(2, 6, 12, 4, PAL.steelMid);
      hl(c, 2, 6, 12, PAL.steelLight);
    } else {
      c.rect(5, 3, 6, 10, PAL.glassShard);
      vl(c, 6, 4, 7, PAL.cyanBeacon);
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 128x32
}

function buildDebrisRotation(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(16, 16);
    const w = f % 3 === 0 ? 10 : f % 3 === 1 ? 8 : 6;
    const h = f % 3 === 0 ? 6 : f % 3 === 1 ? 8 : 10;
    const x = 8 - Math.floor(w / 2);
    const y = 8 - Math.floor(h / 2);
    c.rect(x, y, w, h, PAL.concMid);
    hl(c, x, y, w, PAL.concLight);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 192x32
}

function buildBrokenBridge(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(32, 24);
    c.rect(0, 6, 32, 8, PAL.steelDark);
    hl(c, 0, 6, 32, PAL.steelLight);
    hl(c, 2, 8, 28, PAL.amber);
    if (f % 2 === 1) {
      c.rect(12, 6, 6, 8, 0);
    }
    vl(c, 4, 14, 8, PAL.rust);
    vl(c, 26, 14, 8, PAL.rust);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x48
}

function buildHangingBeam(): PixelCanvas {
  const pc = new PixelCanvas(64, 16);
  pc.rect(2, 4, 60, 8, PAL.steelMid);
  hl(pc, 2, 4, 60, PAL.steelLight);
  hl(pc, 2, 11, 60, PAL.steelDark);
  // Orange hazard stripe ends + anchor ring
  pc.rect(4, 5, 8, 6, PAL.amber);
  pc.rect(52, 5, 8, 6, PAL.amber);
  pc.rect(29, 2, 6, 12, PAL.rust);
  return pc.scale(2); // 128x32
}

function buildDamagedDrone(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 32);
    const bob = f % 2 === 0 ? 0 : 1;
    c.rect(8, 10 + bob, 16, 10, PAL.outline);
    c.rect(9, 11 + bob, 14, 8, PAL.ashMid);
    hl(c, 9, 11 + bob, 14, PAL.steelLight);
    // Flickering red sensor eye
    if (f !== 2 && f !== 5) {
      c.rect(13, 14 + bob, 5, 3, PAL.redAlert);
    }
    // Tilted rotor arms
    hl(c, 4, 9 + bob, 6, PAL.steelLight);
    hl(c, 22, 10 + bob, 6, PAL.steelLight);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x64
}

function buildDustBurst(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const c = new PixelCanvas(16, 16);
    const r = Math.min(7, 2 + f);
    if (f < 7) {
      c.disc(8, 8, r, f < 3 ? PAL.dustLight : PAL.smokeMid);
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x32
}

function buildSmokeLoop(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const c = new PixelCanvas(16, 16);
    const off = Math.round(Math.sin((f / 8) * Math.PI * 2) * 2);
    c.disc(8 + off, 9, 5, PAL.smokeDark);
    c.disc(7 - off, 6, 4, PAL.smokeMid);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x32
}

function buildEmergencyLight(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(16, 16);
    c.rect(5, 10, 6, 4, PAL.steelDark);
    c.rect(6, 5, 4, 5, f < 2 ? PAL.redAlert : PAL.brickDark);
    if (f === 0 || f === 1) {
      hl(c, 4, 3, 8, PAL.redGlow);
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 128x32
}

function buildForegroundDust(): PixelCanvas {
  const pc = new PixelCanvas(128, 128);
  for (let i = 0; i < 42; i++) {
    const x = (i * 29) % 124;
    const y = (i * 47) % 124;
    pc.rect(x, y, 2 + (i % 3), 1, i % 2 === 0 ? PAL.dustLight : PAL.redGlow);
  }
  return pc.scale(2); // 256x256
}

function buildEscapeCheckpoint(): PixelCanvas {
  const pc = new PixelCanvas(64, 32);
  // Reinforced platform
  pc.rect(2, 20, 60, 10, PAL.steelDark);
  hl(pc, 2, 20, 60, PAL.cyanBeacon);
  hl(pc, 2, 22, 60, PAL.steelLight);
  // Beacon tower
  pc.rect(28, 6, 8, 14, PAL.steelMid);
  pc.rect(29, 2, 6, 5, PAL.cyanBeacon);
  return pc.scale(2); // 128x64
}

function buildConceptPortrait(sky: PixelCanvas, bgFar: PixelCanvas, bgMid: PixelCanvas): PixelCanvas {
  const pc = new PixelCanvas(1080, 1920);
  for (let y = 0; y < 1920; y += sky.h) {
    for (let x = 0; x < 1080; x += sky.w) pc.blit(sky, x, y);
  }
  for (let x = 0; x < 1080; x += bgFar.w) pc.blit(bgFar, x, 880);
  for (let x = 0; x < 1080; x += bgMid.w) pc.blit(bgMid, x, 1060);
  pc.rect(0, 1300, 320, 620, PAL.brickDark);
  pc.rect(720, 1220, 360, 700, PAL.concDark);
  pc.rect(500, 940, 26, 26, hex('#e22634'));
  pc.rect(504, 966, 18, 22, hex('#1d56d8'));
  return pc;
}

function buildPreview(sky: PixelCanvas, bgFar: PixelCanvas, bgMid: PixelCanvas): PixelCanvas {
  const pc = new PixelCanvas(1280, 720);
  for (let x = 0; x < 1280; x += sky.w) pc.blit(sky, x, 0);
  for (let x = 0; x < 1280; x += bgFar.w) pc.blit(bgFar, x, 200);
  for (let x = 0; x < 1280; x += bgMid.w) pc.blit(bgMid, x, 260);
  pc.rect(0, 460, 360, 260, PAL.brickDark);
  pc.rect(860, 420, 420, 300, PAL.concDark);
  pc.rect(580, 280, 26, 26, hex('#e22634'));
  pc.rect(584, 306, 18, 22, hex('#1d56d8'));
  return pc;
}

export function buildMission09Assets(): Record<string, PixelCanvas> {
  const sky = buildSky();
  const bgFar = buildRuinedSkyline(
    [[10, 34, 150, 8], [52, 42, 180, 14], [104, 34, 135, 10], [148, 44, 195, 12], [202, 40, 160, 8]],
    PAL.ashDark,
    PAL.ashMid,
  );
  const bgMid = buildRuinedSkyline(
    [[4, 46, 175, 12], [62, 38, 205, 8], [114, 48, 160, 14], [176, 42, 215, 10], [224, 30, 150, 8]],
    PAL.brickDark,
    PAL.ashLight,
  );
  const bgNear = buildRuinedSkyline(
    [[0, 56, 125, 14], [72, 48, 155, 10], [134, 62, 135, 16], [208, 48, 165, 12]],
    PAL.outline,
    PAL.rust,
  );

  const damagedBrickTiles = buildDamagedBrickTiles();
  const damagedConcreteTiles = buildDamagedConcreteTiles();
  const exposedSteelTiles = buildExposedSteelTiles();
  const collapsePlatform = buildCollapsePlatform();
  const fallingDebris = buildFallingDebris();
  const debrisRotation = buildDebrisRotation();
  const brokenBridge = buildBrokenBridge();
  const hangingBeam = buildHangingBeam();
  const damagedDrone = buildDamagedDrone();
  const dustBurst = buildDustBurst();
  const smokeLoop = buildSmokeLoop();
  const emergencyLight = buildEmergencyLight();
  const foregroundDust = buildForegroundDust();
  const escapeCheckpoint = buildEscapeCheckpoint();

  return {
    concept_portrait: buildConceptPortrait(sky, bgFar, bgMid),
    preview: buildPreview(sky, bgFar, bgMid),
    sky,
    bg_far: bgFar,
    bg_mid: bgMid,
    bg_near: bgNear,
    damaged_brick_tiles: damagedBrickTiles,
    damaged_concrete_tiles: damagedConcreteTiles,
    exposed_steel_tiles: exposedSteelTiles,
    collapse_platform: collapsePlatform,
    falling_debris: fallingDebris,
    debris_rotation: debrisRotation,
    broken_bridge: brokenBridge,
    hanging_beam: hangingBeam,
    damaged_drone: damagedDrone,
    dust_burst: dustBurst,
    smoke_loop: smokeLoop,
    emergency_light: emergencyLight,
    foreground_dust: foregroundDust,
    escape_checkpoint: escapeCheckpoint,
  };
}
