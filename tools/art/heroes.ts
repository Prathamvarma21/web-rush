/**
 * Bespoke 16-bit pixel-art sprite sheet generator for all 9 multiverse heroes,
 * crafted directly from the 9 supplied pixel-art reference images.
 * Uses dark pixel outlines, expressive silhouettes, and consistent baselines.
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { PixelCanvas, hex, packSheet } from '../lib/pixel';

const ROOT = resolve(import.meta.dirname, '../..');
const OUT_HEROES = resolve(ROOT, 'public/assets/heroes');
const OUT_UI = resolve(ROOT, 'public/assets/ui/multiverse');

const O = hex('#140f1c');
const W = hex('#ffffff');

function packRow(frames: PixelCanvas[]): PixelCanvas {
  return packSheet(frames, frames.length);
}

function mkFrames(n: number, draw: (i: number) => PixelCanvas): PixelCanvas {
  return packRow(Array.from({ length: n }, (_, i) => draw(i)));
}

// ── 1. GEAR 5 LUFFY (white cloud hair, big grin, lavender cloud halo, open white jacket, purple sash, sandals)
function drawLuffy(opts: { bob?: number; stride?: number; armUp?: number; punch?: number; hurt?: boolean; cloudPhase?: number } = {}): PixelCanvas {
  const c = new PixelCanvas(32, 32); // 2x -> 64x64
  const bob = opts.bob ?? 0;
  const s = opts.stride ?? 0;
  const p = opts.punch ?? 0;
  const cp = opts.cloudPhase ?? 0;

  const skin = hex('#f4b898');
  const skinShade = hex('#c8846a');
  const coat = hex('#f4f6ff');
  const coatShade = hex('#d0d6ea');
  const sash = hex('#b838b8');
  const sashDark = hex('#7c1c82');
  const sandal = hex('#9a5c32');
  const cloud = hex('#e8d8f8');

  // Floating lavender-white cloud halo scarf behind shoulders
  c.disc(9 + (cp % 2), 11 + bob, 3, cloud);
  c.disc(7, 14 + bob, 2, W);
  c.disc(22 - (cp % 2), 11 + bob, 3, cloud);
  c.disc(24, 14 + bob, 2, W);

  // Legs & brown sandals
  c.rect(11 - s, 21 + bob, 3, 6, skin);
  c.rect(10 - s, 27 + bob, 4, 3, O);
  c.rect(11 - s, 27 + bob, 2, 2, sandal);

  c.rect(18 + s, 21 + bob, 3, 6, skin);
  c.rect(18 + s, 27 + bob, 4, 3, O);
  c.rect(19 + s, 27 + bob, 2, 2, sandal);

  // White rolled trousers
  c.rect(10 - s, 19 + bob, 5, 4, O);
  c.rect(11 - s, 20 + bob, 3, 2, coat);
  c.rect(17 + s, 19 + bob, 5, 4, O);
  c.rect(18 + s, 20 + bob, 3, 2, coat);

  // Purple waist sash
  c.rect(11, 17 + bob, 10, 3, O);
  c.rect(12, 18 + bob, 8, 2, sash);
  c.hline(12, 19, 19 + bob, sashDark);

  // Open white jacket + bare chest
  c.rect(10, 12 + bob, 12, 6, O);
  c.rect(11, 13 + bob, 3, 4, coat);
  c.rect(14, 13 + bob, 4, 4, skinShade);
  c.rect(18, 13 + bob, 3, 4, coat);
  c.vline(11, 13 + bob, 16 + bob, coatShade);

  // Head + big joyful Gear 5 grin + spiky cloud hair
  c.rect(11, 5 + bob, 10, 8, O);
  c.rect(12, 6 + bob, 8, 6, skin);
  c.rect(13, 9 + bob, 6, 2, W); // big grin
  c.rect(14, 7 + bob, 2, 1, O);
  c.rect(18, 7 + bob, 2, 1, O);
  // White spiky cloud hair
  c.disc(13, 4 + bob, 2, W);
  c.disc(17, 4 + bob, 2, W);
  c.disc(15, 3 + bob, 2, cloud);

  // Extended arm / giant punch
  const ay = 11 + bob - (opts.armUp ?? 0);
  c.rect(20, ay, 5 + p, 3, O);
  c.rect(21, ay + 1, 3 + p, 2, skin);
  if (p > 2) c.disc(25 + p, ay + 1, 3, skin);
  return c.scale(2);
}

// ── 2. YUJI ITADORI (spiky pink hair, dark navy uniform, red hood, cyan cursed flames, red shoes)
function drawYuji(opts: { bob?: number; stride?: number; punch?: number; flash?: boolean } = {}): PixelCanvas {
  const c = new PixelCanvas(32, 32);
  const bob = opts.bob ?? 0;
  const s = opts.stride ?? 0;
  const p = opts.punch ?? 0;

  const hair = hex('#e478a4');
  const hairDark = hex('#a44874');
  const suit = hex('#1c2238');
  const suitLight = hex('#2c3658');
  const hood = hex('#e62e42');
  const skin = hex('#f6cbb0');
  const flame = opts.flash ? hex('#ff2e4c') : hex('#54ecff');
  const flameCore = hex('#d8fcff');

  // Legs + red shoes
  c.rect(10 - s, 19 + bob, 4, 8, O);
  c.rect(11 - s, 20 + bob, 2, 6, suit);
  c.rect(9 - s, 27 + bob, 5, 3, O);
  c.rect(10 - s, 27 + bob, 3, 2, hood);

  c.rect(18 + s, 19 + bob, 4, 8, O);
  c.rect(19 + s, 20 + bob, 2, 6, suit);
  c.rect(18 + s, 27 + bob, 5, 3, O);
  c.rect(19 + s, 27 + bob, 3, 2, hood);

  // Dark navy uniform + red hood collar
  c.rect(10, 12 + bob, 12, 8, O);
  c.rect(11, 13 + bob, 10, 6, suit);
  c.vline(15, 13 + bob, 18 + bob, suitLight);
  c.rect(11, 11 + bob, 10, 3, hood);

  // Head + spiky pink hair
  c.rect(11, 5 + bob, 10, 7, O);
  c.rect(12, 7 + bob, 8, 4, skin);
  c.rect(11, 4 + bob, 10, 4, hair);
  c.hline(12, 19, 4 + bob, hairDark);
  c.rect(17, 8 + bob, 2, 1, O);

  // Cursed energy fists (left & right)
  c.disc(7, 15 + bob, 3, flame);
  c.disc(7, 15 + bob, 1, flameCore);
  c.rect(21, 13 + bob, 4 + p, 4, O);
  c.disc(25 + p, 14 + bob, 3, flame);
  c.disc(25 + p, 14 + bob, 1, flameCore);
  return c.scale(2);
}

// ── 3. GOING MERRY (wooden hull, white sheep bowsprit, cream sail + Jolly Roger, black flag, red-striped rear sail)
function drawMerry(opts: { bob?: number; boost?: boolean; shield?: boolean; cannon?: boolean } = {}): PixelCanvas {
  const c = new PixelCanvas(40, 32); // 2x -> 80x64
  const bob = opts.bob ?? 0;

  const wood = hex('#945c30');
  const woodDark = hex('#5e381c');
  const sail = hex('#ede2c4');
  const sailShade = hex('#cbbba0');
  const red = hex('#d0322c');
  const green = hex('#74b448');

  if (opts.shield) c.disc(20, 16, 15, hex('#56d9f5'));

  // Rear red-striped sail
  c.rect(4, 11 + bob, 7, 10, O);
  c.rect(5, 12 + bob, 5, 8, sail);
  c.vline(6, 12 + bob, 19 + bob, red);
  c.vline(8, 12 + bob, 19 + bob, red);

  // Main mast + black pirate flag
  c.rect(17, 2 + bob, 5, 3, O);
  c.vline(19, 2 + bob, 22 + bob, woodDark);

  // Cream main sail + straw-hat Jolly Roger
  c.rect(9, 6 + bob, 19, 12, O);
  c.rect(10, 7 + bob, 17, 10, sail);
  c.hline(10, 26, 16 + bob, sailShade);
  c.disc(18, 12 + bob, 3, W);
  c.hline(15, 21, 10 + bob, hex('#f0b830')); // straw hat
  c.set(17, 12 + bob, red);
  c.set(19, 12 + bob, red);

  // Green deck bush
  c.rect(10, 18 + bob, 7, 4, green);

  // Wooden hull
  c.rect(6, 21 + bob, 25, 8, O);
  c.rect(7, 22 + bob, 23, 6, wood);
  c.hline(7, 29, 25 + bob, woodDark);

  // White sheep figurehead on bow (right)
  c.rect(29, 14 + bob, 8, 9, O);
  c.rect(30, 15 + bob, 6, 7, W);
  c.rect(28, 13 + bob, 3, 3, hex('#c49464')); // horn
  c.set(34, 17 + bob, O);

  if (opts.boost) {
    c.hline(1, 24 + bob, 4, hex('#aef4ff'));
    c.hline(0, 27 + bob, 5, W);
  }
  if (opts.cannon) {
    c.disc(37, 23 + bob, 2, hex('#ff9820'));
  }
  return c.scale(2);
}

// ── 4. ZENITSU (golden-yellow hair, yellow-orange haori, dark uniform, long gleaming katana)
function drawZenitsu(opts: { bob?: number; stride?: number; slash?: boolean; dash?: boolean } = {}): PixelCanvas {
  const c = new PixelCanvas(32, 32);
  const bob = opts.bob ?? 0;
  const s = opts.stride ?? 0;

  const hair = hex('#ffd830');
  const hairTip = hex('#e47018');
  const haori = hex('#ff9820');
  const haoriLight = hex('#ffe048');
  const suit = hex('#282018');
  const skin = hex('#f6cbb0');

  // Wide stance legs + leg wraps
  c.rect(8 - s, 21 + bob, 4, 7, O);
  c.rect(9 - s, 22 + bob, 2, 5, suit);
  c.rect(9 - s, 25 + bob, 2, 3, haori);

  c.rect(19 + s, 21 + bob, 4, 7, O);
  c.rect(20 + s, 22 + bob, 2, 5, suit);
  c.rect(20 + s, 25 + bob, 2, 3, haori);

  // Haori & dark uniform
  c.rect(10, 13 + bob, 12, 9, O);
  c.rect(11, 14 + bob, 10, 7, haori);
  c.rect(13, 14 + bob, 4, 7, suit);
  c.rect(12, 16 + bob, 2, 2, haoriLight);
  c.rect(18, 17 + bob, 2, 2, haoriLight);

  // Head + golden-yellow bob hair with orange tips
  c.rect(11, 5 + bob, 10, 8, O);
  c.rect(12, 8 + bob, 8, 4, skin);
  c.rect(11, 4 + bob, 10, 5, hair);
  c.hline(11, 20, 8 + bob, hairTip);
  c.rect(17, 9 + bob, 2, 1, O);

  // Long gleaming katana
  const ky = opts.slash ? 12 + bob : 17 + bob;
  for (let i = 0; i < 11; i++) {
    c.set(20 + i, ky - Math.floor(i * 0.45), i % 2 === 0 ? W : hex('#ffe860'));
    c.set(20 + i, ky - Math.floor(i * 0.45) + 1, O);
  }
  if (opts.dash) {
    c.hline(1, 14 + bob, 6, haoriLight);
    c.hline(2, 18 + bob, 5, W);
  }
  return c.scale(2);
}

// ── 5. NARUTO (spiky blonde hair, blue headband + silver plate, orange jumpsuit, spinning cyan Rasengan)
function drawNaruto(opts: { bob?: number; stride?: number; rasengan?: boolean } = {}): PixelCanvas {
  const c = new PixelCanvas(32, 32);
  const bob = opts.bob ?? 0;
  const s = opts.stride ?? 0;

  const hair = hex('#ffe030');
  const orange = hex('#f46c10');
  const orangeDark = hex('#b84408');
  const blue = hex('#1848b8');
  const skin = hex('#f4c49c');
  const rasengan = hex('#48e8ff');

  // Legs + blue sandals
  c.rect(10 - s, 19 + bob, 4, 8, O);
  c.rect(11 - s, 20 + bob, 2, 6, orange);
  c.rect(9 - s, 27 + bob, 5, 3, O);
  c.rect(10 - s, 27 + bob, 3, 2, blue);

  c.rect(18 + s, 19 + bob, 4, 8, O);
  c.rect(19 + s, 20 + bob, 2, 6, orange);
  c.rect(18 + s, 27 + bob, 5, 3, O);
  c.rect(19 + s, 27 + bob, 3, 2, blue);

  // Orange & black ninja jacket
  c.rect(10, 12 + bob, 12, 8, O);
  c.rect(11, 13 + bob, 10, 6, orange);
  c.hline(11, 20, 13 + bob, O);
  c.hline(12, 19, 18 + bob, orangeDark);

  // Head + blue headband + silver plate + spiky blonde hair
  c.rect(10, 5 + bob, 11, 8, O);
  c.rect(11, 8 + bob, 9, 4, skin);
  c.rect(10, 6 + bob, 11, 2, blue);
  c.rect(14, 6 + bob, 4, 2, hex('#dce8f4'));
  c.rect(10, 3 + bob, 11, 3, hair);
  c.set(12, 2 + bob, hair);
  c.set(15, 1 + bob, hair);
  c.set(18, 2 + bob, hair);

  // Rasengan sphere in hand
  if (opts.rasengan !== false) {
    c.disc(24, 15 + bob, 4, rasengan);
    c.disc(24, 15 + bob, 2, W);
  }
  return c.scale(2);
}

// ── 6. GOKU (normal black hair / golden SSJ hair, orange gi, blue undershirt/wristbands/belt/boots)
function drawGoku(ssj: boolean, opts: { bob?: number; stride?: number; charge?: boolean; aura?: boolean } = {}): PixelCanvas {
  const c = new PixelCanvas(32, 32);
  const bob = opts.bob ?? 0;
  const s = opts.stride ?? 0;

  const hair = ssj ? hex('#ffe848') : hex('#181a24');
  const hairLight = ssj ? W : hex('#383e54');
  const gi = hex('#f87018');
  const giShade = hex('#c44408');
  const blue = hex('#1c4cd0');
  const skin = hex('#f0b88c');

  if (opts.aura || ssj) {
    c.disc(16, 16 + bob, 13, ssj ? hex('#ffe848') : hex('#56d9f5'));
  }

  // Legs + blue boots
  c.rect(9 - s, 19 + bob, 5, 8, O);
  c.rect(10 - s, 20 + bob, 3, 6, gi);
  c.rect(9 - s, 26 + bob, 5, 4, O);
  c.rect(10 - s, 26 + bob, 3, 3, blue);

  c.rect(18 + s, 19 + bob, 5, 8, O);
  c.rect(19 + s, 20 + bob, 3, 6, gi);
  c.rect(18 + s, 26 + bob, 5, 4, O);
  c.rect(19 + s, 26 + bob, 3, 3, blue);

  // Orange gi + blue undershirt & belt
  c.rect(10, 12 + bob, 12, 8, O);
  c.rect(11, 13 + bob, 10, 6, gi);
  c.rect(13, 12 + bob, 6, 3, blue);
  c.hline(11, 20, 17 + bob, blue);
  c.hline(11, 20, 18 + bob, giShade);

  // Head + spiky hair
  c.rect(11, 6 + bob, 10, 7, O);
  c.rect(12, 7 + bob, 8, 5, skin);
  c.rect(10, 3 + bob, 12, 4, hair);
  c.set(12, 1 + bob, hair);
  c.set(16, 1 + bob, hairLight);
  c.set(20, 2 + bob, hair);
  c.rect(17, 9 + bob, 2, 1, ssj ? hex('#48f4ff') : O);

  // Blue wristbands
  c.rect(21, 13 + bob, 4, 3, O);
  c.rect(22, 14 + bob, 2, 2, blue);
  if (opts.charge) c.disc(26, 15 + bob, 3, hex('#64f4ff'));
  return c.scale(2);
}

// ── 7. IRON MAN (crimson & gold segmented armor, gold faceplate, cyan eyes/reactor/palm & foot thrusters)
function drawIronMan(opts: { bob?: number; stride?: number; thrust?: boolean; beam?: boolean } = {}): PixelCanvas {
  const c = new PixelCanvas(32, 32);
  const bob = opts.bob ?? 0;
  const s = opts.stride ?? 0;

  const red = hex('#a8182e');
  const redLight = hex('#dc2844');
  const gold = hex('#d4c274');
  const cyan = hex('#68ecff');

  // Thruster flames under feet & palms
  if (opts.thrust !== false) {
    c.disc(12 - s, 28 + bob, 2, cyan);
    c.disc(19 + s, 28 + bob, 2, cyan);
    c.disc(8, 19 + bob, 2, cyan);
    c.disc(23, 19 + bob, 2, cyan);
  }

  // Armor legs
  c.rect(10 - s, 19 + bob, 4, 8, O);
  c.rect(11 - s, 20 + bob, 2, 6, red);
  c.rect(18 + s, 19 + bob, 4, 8, O);
  c.rect(19 + s, 20 + bob, 2, 6, red);

  // Chest armor + cyan arc reactor
  c.rect(10, 12 + bob, 12, 8, O);
  c.rect(11, 13 + bob, 10, 6, red);
  c.hline(11, 20, 13 + bob, redLight);
  c.rect(15, 14 + bob, 3, 3, cyan);
  c.set(16, 15 + bob, W);

  // Helmet + gold faceplate + cyan eyes
  c.rect(11, 4 + bob, 10, 9, O);
  c.rect(12, 5 + bob, 8, 7, red);
  c.rect(13, 6 + bob, 7, 5, gold);
  c.rect(14, 8 + bob, 2, 1, cyan);
  c.rect(18, 8 + bob, 2, 1, cyan);

  // Arms
  c.rect(7, 13 + bob, 3, 5, O);
  c.rect(8, 14 + bob, 2, 3, redLight);
  c.rect(22, 13 + bob, 3, 5, O);
  c.rect(22, 14 + bob, 2, 3, redLight);
  if (opts.beam) c.disc(26, 15 + bob, 3, cyan);
  return c.scale(2);
}

// ── 8. HULK (84x84 ~1.3x scale, broad bright green muscles, raised fists, torn purple shorts)
function drawHulk(opts: { bob?: number; stride?: number; smash?: boolean; rage?: boolean } = {}): PixelCanvas {
  const c = new PixelCanvas(42, 42); // 2x -> 84x84
  const bob = opts.bob ?? 0;
  const s = opts.stride ?? 0;

  const green = hex('#68d434');
  const greenShade = hex('#44a020');
  const hair = hex('#142410');
  const shorts = hex('#882898');

  if (opts.rage) c.disc(21, 21 + bob, 18, hex('#52e05c'));

  // Thick green legs
  c.rect(12 - s, 28 + bob, 7, 10, O);
  c.rect(13 - s, 29 + bob, 5, 8, green);
  c.rect(23 + s, 28 + bob, 7, 10, O);
  c.rect(24 + s, 29 + bob, 5, 8, green);

  // Torn purple shorts
  c.rect(11, 24 + bob, 20, 7, O);
  c.rect(12, 25 + bob, 18, 5, shorts);

  // Broad muscular chest
  c.rect(10, 12 + bob, 22, 13, O);
  c.rect(11, 13 + bob, 20, 11, green);
  c.hline(13, 28, 18 + bob, greenShade);

  // Head + short dark hair + fierce grin
  c.rect(15, 6 + bob, 12, 8, O);
  c.rect(16, 8 + bob, 10, 5, green);
  c.rect(15, 5 + bob, 12, 4, hair);
  c.rect(18, 11 + bob, 6, 2, W);

  // Massive muscular arms (raised or smashing down)
  const ay = opts.smash ? 18 + bob : 4 + bob;
  c.rect(5, ay, 6, 12, O);
  c.rect(6, ay + 1, 4, 10, green);
  c.rect(31, ay, 6, 12, O);
  c.rect(32, ay + 1, 4, 10, green);
  return c.scale(2); // 84x84
}

// ── 9. SUPERMAN (black hair with curl, blue suit, S-shield, flowing red cape, red boots)
function drawSuperman(opts: { bob?: number; stride?: number; fly?: boolean; laser?: boolean } = {}): PixelCanvas {
  const c = new PixelCanvas(32, 32);
  const bob = opts.bob ?? 0;
  const s = opts.stride ?? 0;

  const suit = hex('#2888e8');
  const red = hex('#d8242c');
  const yellow = hex('#ffd030');
  const skin = hex('#f6cbb0');
  const hair = hex('#14141c');

  if (opts.fly) {
    // Horizontal flying pose like reference image
    c.rect(6, 11 + bob, 12, 6, red); // flowing red cape
    c.rect(10, 15 + bob, 12, 6, O);
    c.rect(11, 16 + bob, 10, 4, suit);
    c.rect(7, 16 + bob, 4, 4, red); // boots
    c.rect(19, 12 + bob, 8, 8, O);
    c.rect(20, 14 + bob, 6, 5, skin);
    c.rect(19, 11 + bob, 8, 4, hair);
    if (opts.laser) c.hline(26, 31, 16 + bob, red);
    return c.scale(2);
  }

  // Flowing red cape behind
  c.rect(7, 12 + bob, 6, 13, red);

  // Legs + red boots
  c.rect(11 - s, 19 + bob, 4, 8, O);
  c.rect(12 - s, 20 + bob, 2, 4, suit);
  c.rect(11 - s, 24 + bob, 4, 4, red);

  c.rect(17 + s, 19 + bob, 4, 8, O);
  c.rect(18 + s, 20 + bob, 2, 4, suit);
  c.rect(17 + s, 24 + bob, 4, 4, red);

  // Blue suit + red-and-yellow S-shield
  c.rect(10, 12 + bob, 12, 8, O);
  c.rect(11, 13 + bob, 10, 6, suit);
  c.rect(14, 14 + bob, 4, 3, red);
  c.set(15, 15 + bob, yellow);
  c.hline(11, 20, 18 + bob, red);

  // Head + black hair
  c.rect(11, 5 + bob, 10, 7, O);
  c.rect(12, 7 + bob, 8, 4, skin);
  c.rect(11, 4 + bob, 10, 4, hair);
  c.set(17, 9 + bob, opts.laser ? red : O);
  return c.scale(2);
}

function buildSet(draw: (action: string, i: number) => PixelCanvas): Record<string, PixelCanvas> {
  return {
    idle: mkFrames(6, (i) => draw('idle', i)),
    run: mkFrames(8, (i) => draw('run', i)),
    jump: mkFrames(6, (i) => draw('jump', i)),
    fall: mkFrames(4, (i) => draw('fall', i)),
    power: mkFrames(8, (i) => draw('power', i)),
    attack: mkFrames(8, (i) => draw('attack', i)),
    special: mkFrames(6, (i) => draw('special', i)),
    hurt: mkFrames(4, (i) => draw('hurt', i)),
    defeat: mkFrames(6, (i) => draw('defeat', i)),
    victory: mkFrames(6, (i) => draw('victory', i)),
  };
}

function saveMap(dir: string, map: Record<string, PixelCanvas>): void {
  mkdirSync(dir, { recursive: true });
  for (const [k, pc] of Object.entries(map)) {
    pc.save(resolve(dir, `${k}.png`));
  }
}

function buildEffectsAndIcons(): Record<string, PixelCanvas> {
  const mkProj = (core: number, rim: number) => {
    const c = new PixelCanvas(16, 16);
    c.disc(8, 8, 6, rim);
    c.disc(8, 8, 4, core);
    c.disc(8, 8, 2, W);
    return c.scale(2);
  };
  const mkBeam = (core: number, rim: number) => {
    const c = new PixelCanvas(32, 16);
    c.rect(0, 3, 32, 10, rim);
    c.rect(0, 5, 32, 6, core);
    c.rect(0, 7, 32, 2, W);
    return c.scale(2);
  };
  const mkWave = (col: number) =>
    packRow(
      Array.from({ length: 6 }, (_, f) => {
        const c = new PixelCanvas(24, 24);
        const r = 4 + f * 1.5;
        c.disc(12, 12, r, col);
        if (r > 3) c.disc(12, 12, r - 2, 0);
        return c.scale(2);
      }),
    );

  const icons: Record<string, PixelCanvas> = {};
  const colors: Record<string, number> = {
    crimson: hex('#e43b43'),
    luffy: hex('#e8d8f8'),
    yuji: hex('#54ecff'),
    merry: hex('#945c30'),
    zenitsu: hex('#ffd830'),
    naruto: hex('#f46c10'),
    goku: hex('#f87018'),
    ironman: hex('#a8182e'),
    hulk: hex('#68d434'),
    superman: hex('#2888e8'),
  };
  for (const [id, col] of Object.entries(colors)) {
    const c = new PixelCanvas(24, 24);
    c.disc(12, 12, 11, hex('#40516c'));
    c.disc(12, 12, 9, hex('#171e32'));
    c.disc(12, 12, 6, col);
    c.disc(12, 12, 3, W);
    icons[`icon_${id}`] = c.scale(2);
  }

  return {
    fx_luffy_arm: mkBeam(hex('#f4b898'), hex('#c8846a')),
    fx_cursed_flash: mkWave(hex('#ff2e4c')),
    fx_cannonball: mkProj(hex('#2a2e38'), O),
    fx_lightning_bolt: mkBeam(hex('#ffe848'), hex('#ff9820')),
    fx_rasengan: mkProj(hex('#48e8ff'), hex('#1c88ff')),
    fx_ki_blast: mkProj(hex('#ffe458'), hex('#ff9820')),
    fx_kamehameha: mkBeam(hex('#64f4ff'), hex('#1e88ff')),
    fx_repulsor: mkProj(hex('#68ecff'), hex('#28a8ff')),
    fx_unibeam: mkBeam(hex('#a8fcff'), hex('#38d8ff')),
    fx_shockwave: mkWave(hex('#68d434')),
    fx_heat_vision: mkBeam(hex('#ff4848'), hex('#ffd040')),
    fx_shield_bubble: mkWave(hex('#56d9f5')),
    ...icons,
  };
}

export function generateAllHeroAssets(): void {
  const s = (i: number) => Math.round(Math.sin((i / 8) * Math.PI * 2) * 3);
  const b = (i: number) => (i % 2 === 0 ? 0 : -1);

  const sets: Record<string, Record<string, PixelCanvas>> = {
    luffy: buildSet((a, i) =>
      drawLuffy({
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        armUp: a === 'jump' || a === 'victory' ? 3 : 0,
        punch: a === 'attack' || a === 'power' ? 5 : 0,
        cloudPhase: i,
      }),
    ),
    yuji: buildSet((a, i) =>
      drawYuji({
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        punch: a === 'attack' || a === 'power' ? 4 : 0,
        flash: a === 'special',
      }),
    ),
    merry: buildSet((a, i) =>
      drawMerry({
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        boost: a === 'run' || a === 'power' || a === 'jump',
        shield: a === 'special',
        cannon: a === 'attack',
      }),
    ),
    zenitsu: buildSet((a, i) =>
      drawZenitsu({
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        slash: a === 'attack' || a === 'special',
        dash: a === 'power' || a === 'special',
      }),
    ),
    naruto: buildSet((a, i) =>
      drawNaruto({
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        rasengan: a === 'attack' || a === 'power' || a === 'special',
      }),
    ),
    goku: buildSet((a, i) =>
      drawGoku(false, {
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        charge: a === 'attack' || a === 'special',
        aura: a === 'power',
      }),
    ),
    goku_ssj: buildSet((a, i) =>
      drawGoku(true, {
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        charge: a === 'attack' || a === 'special',
        aura: true,
      }),
    ),
    ironman: buildSet((a, i) =>
      drawIronMan({
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        thrust: a !== 'idle' && a !== 'defeat',
        beam: a === 'attack' || a === 'special',
      }),
    ),
    hulk: buildSet((a, i) =>
      drawHulk({
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        smash: a === 'attack',
        rage: a === 'special' || a === 'power',
      }),
    ),
    superman: buildSet((a, i) =>
      drawSuperman({
        bob: a === 'defeat' ? Math.min(4, i) : b(i),
        stride: a === 'run' ? s(i) : 0,
        fly: a === 'power' || a === 'jump',
        laser: a === 'attack' || a === 'special',
      }),
    ),
  };

  for (const [id, map] of Object.entries(sets)) {
    saveMap(resolve(OUT_HEROES, id), map);
  }
  saveMap(OUT_UI, buildEffectsAndIcons());
  console.log('Generated reference-matched pixel-art sprite sheets for all 9 multiverse heroes.');
}

generateAllHeroAssets();
