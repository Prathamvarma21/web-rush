/**
 * Authentic 16-bit pixel-art asset generator for Mission 08: STORMY SKYLINE.
 * Theme: Violent thunderstorm above a dangerous metropolitan skyline.
 * Palette: storm navy skies, slate blue architecture, cold cyan rain, wet dark brick walls,
 * lightning-white highlights.
 */
import { PixelCanvas, hex, mix, dither, packSheet } from '../lib/pixel';

const PAL = {
  outline: hex('#0b101c'),
  navyDeep: hex('#10192e'),
  navyMid: hex('#1a2846'),
  navyLight: hex('#263b62'),

  slateDark: hex('#24324a'),
  slateMid: hex('#374d6e'),
  slateLight: hex('#56739c'),

  wetBrickDark: hex('#261d24'),
  wetBrickMid: hex('#3c2b34'),
  wetBrickLight: hex('#58404c'),
  brickMortar: hex('#18131a'),

  glassDark: hex('#14243b'),
  glassMid: hex('#224066'),
  glassReflect: hex('#5492c8'),

  cloudDark: hex('#1c263b'),
  cloudMid: hex('#2c3c58'),
  cloudLight: hex('#465e82'),

  rainCyan: hex('#8ce6ff'),
  rainMid: hex('#54b4e6'),
  lightningCore: hex('#f6fcff'),
  lightningGlow: hex('#88dcff'),

  amberDark: hex('#9a5210'),
  amberBright: hex('#ffbe2e'),
  sparkYellow: hex('#fff078'),
  sparkCyan: hex('#64f4ff'),
  rustMetal: hex('#584846'),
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
    const base = t < 0.55 ? mix(PAL.navyDeep, PAL.navyMid, t / 0.55) : mix(PAL.navyMid, PAL.navyLight, (t - 0.55) / 0.45);
    for (let x = 0; x < pc.w; x++) {
      const band = dither(x, y, 0.25) ? mix(base, PAL.navyLight, 0.14) : base;
      pc.set(x, y, band);
    }
  }
  return pc.scale(2); // 512x1024
}

function buildStormCloudFar(): PixelCanvas {
  const pc = new PixelCanvas(256, 256);
  const puffs = [
    [32, 86, 48, 22], [92, 74, 56, 26], [160, 88, 52, 24], [220, 78, 48, 22],
    [12, 148, 44, 20], [72, 138, 58, 24], [142, 144, 52, 22], [204, 136, 54, 24],
  ];
  for (const [cx, cy, rx, ry] of puffs) {
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
          const px = (cx + dx + 256) % 256;
          const py = cy + dy;
          const c = dy < -ry * 0.35 ? PAL.cloudLight : dy < ry * 0.2 ? PAL.cloudMid : PAL.cloudDark;
          pc.set(px, py, c);
        }
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildStormCloudNear(): PixelCanvas {
  const pc = new PixelCanvas(256, 128);
  const puffs = [
    [34, 62, 42, 24], [88, 50, 50, 28], [148, 58, 46, 24], [208, 52, 48, 26],
  ];
  for (const [cx, cy, rx, ry] of puffs) {
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
          const px = (cx + dx + 256) % 256;
          const py = cy + dy;
          const c = dy < -ry * 0.3 ? mix(PAL.cloudLight, PAL.slateLight, 0.25) : dy < ry * 0.25 ? PAL.cloudMid : PAL.cloudDark;
          pc.set(px, py, c);
        }
      }
    }
  }
  return pc.scale(2); // 512x256
}

function buildSkylineLayer(towers: Array<[number, number, number]>, baseCol: number, winCol: number): PixelCanvas {
  const pc = new PixelCanvas(256, 256);
  for (const [x, w, h] of towers) {
    const top = 256 - h;
    pc.rect(x, top, w, h, baseCol);
    hl(pc, x, top, w, mix(baseCol, PAL.slateLight, 0.25));
    for (let wy = top + 10; wy < 246; wy += 12) {
      for (let wx = x + 5; wx < x + w - 6; wx += 8) {
        if (((wx + wy) % 5) !== 0) {
          pc.rect(wx, wy, 4, 6, winCol);
        }
      }
    }
  }
  return pc.scale(2); // 512x512
}

function buildWetBrickTiles(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const t = new PixelCanvas(32, 32);
    t.rect(0, 0, 32, 32, PAL.wetBrickMid);
    // Wet horizontal brick courses + specular sheen
    for (let y = 0; y < 32; y += 6) {
      hl(t, 0, y, 32, PAL.brickMortar);
      const offset = (y / 6) % 2 === 0 ? 0 : 8;
      for (let x = offset; x < 32; x += 16) {
        vl(t, x, y, 6, PAL.brickMortar);
      }
      if (y % 12 === 0) hl(t, 2, y + 1, 28, PAL.wetBrickLight);
    }
    if (f < 4) {
      // Wet rooftop cap with slippery cyan sheen
      hl(t, 0, 0, 32, PAL.outline);
      hl(t, 0, 1, 32, PAL.slateLight);
      hl(t, 0, 2, 32, PAL.rainMid);
      hl(t, 0, 4, 32, PAL.outline);
    } else {
      // Rain-streaked window
      t.rect(7, 6, 18, 20, PAL.outline);
      t.rect(9, 8, 14, 16, PAL.glassDark);
      hl(t, 10, 10, 10, PAL.glassReflect);
      vl(t, 16, 8, 16, PAL.outline);
    }
    frames.push(t.scale(2));
  }
  return packRow(frames); // 512x64
}

function buildWetGlassTiles(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const t = new PixelCanvas(32, 32);
    t.rect(0, 0, 32, 32, PAL.glassDark);
    for (let x = 0; x < 32; x += 8) {
      vl(t, x, 0, 32, PAL.slateDark);
    }
    for (let y = 0; y < 32; y += 8) {
      hl(t, 0, y, 32, PAL.slateDark);
    }
    // Cold diagonal reflection
    for (let i = 0; i < 24; i++) {
      const rx = (i + f * 3) % 30;
      const ry = (i + 4) % 30;
      t.set(rx + 1, ry + 1, PAL.glassReflect);
    }
    if (f < 4) {
      hl(t, 0, 0, 32, PAL.outline);
      hl(t, 0, 1, 32, PAL.rainCyan);
      hl(t, 0, 3, 32, PAL.slateMid);
    }
    frames.push(t.scale(2));
  }
  return packRow(frames); // 512x64
}

function buildRooftopDamage(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 4; f++) {
    const c = new PixelCanvas(32, 24);
    if (f === 0) {
      // Broken roof edge
      c.rect(2, 12, 28, 10, PAL.wetBrickDark);
      hl(c, 2, 12, 16, PAL.slateLight);
      c.rect(18, 14, 10, 8, PAL.rustMetal);
    } else if (f === 1) {
      // Loose tilted metal panel
      c.rect(4, 10, 24, 6, PAL.slateMid);
      hl(c, 4, 10, 24, PAL.rainCyan);
      c.rect(8, 16, 4, 6, PAL.rustMetal);
      c.rect(20, 16, 4, 6, PAL.rustMetal);
    } else if (f === 2) {
      // Damaged vent housing
      c.rect(6, 8, 20, 14, PAL.slateDark);
      c.rect(9, 11, 14, 8, PAL.outline);
      hl(c, 6, 8, 20, PAL.slateLight);
    } else {
      // Cracked concrete ledge
      c.rect(2, 10, 28, 8, PAL.slateMid);
      vl(c, 14, 10, 8, PAL.outline);
      vl(c, 22, 12, 6, PAL.outline);
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 256x48
}

function buildRainOverlay(): PixelCanvas {
  const pc = new PixelCanvas(128, 128);
  for (let i = 0; i < 64; i++) {
    const sx = (i * 23) % 128;
    const sy = (i * 41) % 128;
    const len = 8 + (i % 6);
    for (let k = 0; k < len; k++) {
      const px = (sx - Math.floor(k * 0.45) + 128) % 128;
      const py = (sy + k) % 128;
      pc.set(px, py, k < 2 ? PAL.rainCyan : PAL.rainMid);
    }
  }
  return pc.scale(2); // 256x256
}

function buildLightning(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(32, 64);
    if (f >= 1 && f <= 4) {
      let x = 16;
      for (let y = 0; y < 64; y++) {
        if (y % 7 === 0) x += ((y + f * 3) % 2 === 0 ? 3 : -3);
        const cx = Math.max(4, Math.min(27, x));
        c.set(cx - 1, y, PAL.lightningGlow);
        c.set(cx, y, PAL.lightningCore);
        c.set(cx + 1, y, PAL.lightningGlow);
        if (f === 2 || f === 3) {
          c.set(cx - 2, y, PAL.rainMid);
          c.set(cx + 2, y, PAL.rainMid);
        }
      }
    } else {
      // Subtle pre/post flash core
      for (let y = 0; y < 24; y += 2) {
        c.set(16, y, PAL.lightningGlow);
      }
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x128
}

function buildWaterSplash(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 6; f++) {
    const c = new PixelCanvas(16, 16);
    const spread = 2 + f * 1.1;
    const h = Math.max(1, 7 - f);
    for (let k = -2; k <= 2; k++) {
      const px = Math.round(8 + k * spread * 0.6);
      const py = Math.round(14 - h + Math.abs(k));
      if (px >= 1 && px < 15 && py >= 1 && py < 15) {
        c.set(px, py, f < 3 ? PAL.lightningCore : PAL.rainCyan);
        if (py + 1 < 15) c.set(px, py + 1, PAL.rainMid);
      }
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 192x32
}

function buildWindStreaks(): PixelCanvas {
  const pc = new PixelCanvas(128, 16);
  hl(pc, 4, 4, 42, PAL.rainCyan);
  hl(pc, 64, 7, 54, PAL.rainMid);
  hl(pc, 18, 11, 38, PAL.lightningGlow);
  hl(pc, 82, 13, 36, PAL.rainCyan);
  return pc.scale(2); // 256x32
}

function buildDamagedAntenna(): PixelCanvas {
  const pc = new PixelCanvas(32, 48);
  // Heavy base
  pc.rect(10, 38, 12, 10, PAL.slateDark);
  hl(pc, 10, 38, 12, PAL.slateLight);
  // Bent mast
  vl(pc, 15, 22, 16, PAL.slateMid);
  vl(pc, 16, 22, 16, PAL.slateLight);
  for (let y = 6; y < 22; y++) {
    const x = 16 + Math.round((22 - y) * 0.35);
    pc.set(x, y, PAL.slateLight);
    pc.set(x + 1, y, PAL.slateMid);
  }
  // Web attachment beacon at top
  pc.rect(20, 4, 5, 5, PAL.amberBright);
  hl(pc, 21, 5, 3, PAL.lightningCore);
  return pc.scale(2); // 64x96
}

function buildSwingingCable(): PixelCanvas {
  const pc = new PixelCanvas(24, 24);
  pc.rect(8, 4, 8, 8, PAL.slateDark);
  hl(pc, 8, 4, 8, PAL.slateLight);
  pc.rect(9, 12, 6, 8, PAL.amberDark);
  pc.rect(10, 14, 4, 4, PAL.amberBright);
  return pc.scale(2); // 48x48
}

function buildElectricalBox(): PixelCanvas {
  const pc = new PixelCanvas(24, 24);
  pc.rect(4, 3, 16, 18, PAL.outline);
  pc.rect(5, 4, 14, 16, PAL.slateMid);
  hl(pc, 5, 4, 14, PAL.slateLight);
  pc.rect(7, 7, 10, 6, PAL.navyDeep);
  pc.rect(8, 8, 3, 3, PAL.amberBright);
  pc.rect(13, 8, 3, 3, PAL.sparkCyan);
  // Exposed hazard stripe
  hl(pc, 6, 16, 12, PAL.amberBright);
  hl(pc, 8, 16, 3, PAL.outline);
  hl(pc, 14, 16, 3, PAL.outline);
  return pc.scale(2); // 48x48
}

function buildElectricalSparks(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 8; f++) {
    const c = new PixelCanvas(24, 24);
    for (let b = 0; b < 5; b++) {
      const ang = (b * 1.25 + f * 0.85);
      const dist = 3 + ((f + b) % 5) * 1.6;
      const px = Math.round(12 + Math.cos(ang) * dist);
      const py = Math.round(12 + Math.sin(ang) * dist);
      if (px >= 1 && px < 23 && py >= 1 && py < 23) {
        c.set(px, py, (b + f) % 2 === 0 ? PAL.sparkCyan : PAL.sparkYellow);
        c.set(px + 1, py, PAL.lightningCore);
      }
    }
    frames.push(c.scale(2));
  }
  return packRow(frames); // 384x48
}

function buildWarningMarker(): PixelCanvas {
  const frames: PixelCanvas[] = [];
  for (let f = 0; f < 2; f++) {
    const c = new PixelCanvas(16, 16);
    // Amber triangle warning marker
    for (let y = 2; y <= 13; y++) {
      const hw = Math.floor(((y - 2) / 11) * 6);
      hl(c, 8 - hw, y, hw * 2 + 1, f === 0 ? PAL.amberBright : PAL.amberDark);
    }
    vl(c, 8, 5, 5, PAL.outline);
    c.set(8, 11, PAL.outline);
    frames.push(c.scale(2));
  }
  return packRow(frames); // 64x32
}

function buildRooftopPuddle(): PixelCanvas {
  const pc = new PixelCanvas(32, 8);
  hl(pc, 4, 3, 24, PAL.glassMid);
  hl(pc, 2, 4, 28, PAL.rainMid);
  hl(pc, 6, 4, 14, PAL.rainCyan);
  hl(pc, 5, 5, 22, PAL.glassDark);
  return pc.scale(2); // 64x16
}

function buildConceptPortrait(sky: PixelCanvas, bgFar: PixelCanvas, bgMid: PixelCanvas, lightning: PixelCanvas): PixelCanvas {
  const pc = new PixelCanvas(1080, 1920);
  // Tile sky vertically
  for (let y = 0; y < 1920; y += sky.h) {
    for (let x = 0; x < 1080; x += sky.w) {
      pc.blit(sky, x, y);
    }
  }
  for (let x = 0; x < 1080; x += bgFar.w) pc.blit(bgFar, x, 920);
  for (let x = 0; x < 1080; x += bgMid.w) pc.blit(bgMid, x, 1080);

  // Foreground storm buildings
  pc.rect(0, 1280, 340, 640, PAL.wetBrickDark);
  pc.rect(0, 1280, 340, 14, PAL.rainCyan);
  pc.rect(700, 1180, 380, 740, PAL.glassDark);
  pc.rect(700, 1180, 380, 14, PAL.rainCyan);

  // Lightning bolt (crop single active frame 2)
  const bolt = lightning.crop(128, 0, 64, 128).scale(4);
  pc.blit(bolt, 360, 160);

  // Superhero scale reference swinging in center
  pc.rect(500, 960, 26, 26, hex('#e22634'));
  pc.rect(504, 986, 18, 22, hex('#1d56d8'));
  return pc;
}

function buildPreview(sky: PixelCanvas, bgFar: PixelCanvas, bgMid: PixelCanvas, lightning: PixelCanvas): PixelCanvas {
  const pc = new PixelCanvas(1280, 720);
  for (let x = 0; x < 1280; x += sky.w) pc.blit(sky, x, 0);
  for (let x = 0; x < 1280; x += bgFar.w) pc.blit(bgFar, x, 200);
  for (let x = 0; x < 1280; x += bgMid.w) pc.blit(bgMid, x, 260);
  pc.rect(0, 460, 360, 260, PAL.wetBrickDark);
  pc.rect(0, 460, 360, 8, PAL.rainCyan);
  pc.rect(840, 400, 440, 320, PAL.glassDark);
  pc.rect(840, 400, 440, 8, PAL.rainCyan);
  pc.blit(lightning.crop(128, 0, 64, 128).scale(2), 540, 40);
  // Hero silhouette
  pc.rect(590, 290, 26, 26, hex('#e22634'));
  pc.rect(594, 316, 18, 22, hex('#1d56d8'));
  return pc;
}

export function buildMission08Assets(): Record<string, PixelCanvas> {
  const sky = buildSky();
  const stormCloudFar = buildStormCloudFar();
  const stormCloudNear = buildStormCloudNear();
  const bgFar = buildSkylineLayer(
    [[8, 34, 150], [50, 42, 185], [100, 32, 140], [142, 46, 200], [198, 40, 165]],
    PAL.slateDark,
    PAL.slateMid,
  );
  const bgMid = buildSkylineLayer(
    [[4, 44, 180], [60, 38, 210], [112, 48, 165], [174, 42, 220], [224, 30, 155]],
    PAL.navyMid,
    PAL.glassReflect,
  );
  const bgNear = buildSkylineLayer(
    [[0, 56, 130], [72, 48, 160], [134, 62, 140], [208, 48, 170]],
    PAL.outline,
    PAL.glassMid,
  );

  const wetBrickTiles = buildWetBrickTiles();
  const wetGlassTiles = buildWetGlassTiles();
  const rooftopDamage = buildRooftopDamage();
  const rainOverlay = buildRainOverlay();
  const lightning = buildLightning();
  const waterSplash = buildWaterSplash();
  const windStreaks = buildWindStreaks();
  const damagedAntenna = buildDamagedAntenna();
  const swingingCable = buildSwingingCable();
  const electricalBox = buildElectricalBox();
  const electricalSparks = buildElectricalSparks();
  const warningMarker = buildWarningMarker();
  const rooftopPuddle = buildRooftopPuddle();

  const conceptPortrait = buildConceptPortrait(sky, bgFar, bgMid, lightning);
  const preview = buildPreview(sky, bgFar, bgMid, lightning);

  return {
    concept_portrait: conceptPortrait,
    preview,
    sky,
    storm_cloud_far: stormCloudFar,
    storm_cloud_near: stormCloudNear,
    bg_far: bgFar,
    bg_mid: bgMid,
    bg_near: bgNear,
    wet_brick_tiles: wetBrickTiles,
    wet_glass_tiles: wetGlassTiles,
    rooftop_damage: rooftopDamage,
    rain_overlay: rainOverlay,
    lightning,
    water_splash: waterSplash,
    wind_streaks: windStreaks,
    damaged_antenna: damagedAntenna,
    swinging_cable: swingingCable,
    electrical_box: electricalBox,
    electrical_sparks: electricalSparks,
    warning_marker: warningMarker,
    rooftop_puddle: rooftopPuddle,
  };
}
