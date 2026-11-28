/**
 * Original 16-bit masked superhero sprite generator.
 * Authors crisp 32x32 logical pixel poses and scales 2x nearest-neighbour
 * into 64x64 sprite-sheet cells so every pixel reads sharply on mobile.
 *
 * Character design: red-and-blue masked web-swinging hero with large angled
 * white eye lenses, dark pixel outlines, red mask/chest/gloves/boots and
 * blue legs/sides.
 */
import { PixelCanvas, hex, Color, packSheet } from '../lib/pixel';
import { getSkin, DEFAULT_SKIN, type SkinPalette } from '../../src/game/config/skins';
import { SWING_HAND_LOCAL, SHOOT_HAND_LOCAL } from '../../src/game/animations/heroFrames';

type V = [number, number];
const D2R = Math.PI / 180;
/** 0 = down (+y), 90 = right (+x), 180 = up (-y), -90 = left (-x). */
const dir = (a: number): V => [Math.sin(a * D2R), Math.cos(a * D2R)];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];

interface HeroPose {
  hip: V;
  torso: number; // angle deg (180 = upright)
  armF: V; // [upperDeg, lowerDeg]
  armB: V;
  legF: V;
  legB: V;
  headOffset?: V;
  headLook?: 'right' | 'up' | 'down' | 'wall';
  rot?: number; // whole-body rotation around pivot (deg)
  pivot?: V;
  pinFrontHand?: V; // optional exact logical pixel for front hand (swing/shoot)
  pinBackHand?: V;
  baselineClampY?: number; // clamp bottom-most solid pixel before outline to this logical Y
}

interface Pal {
  outline: Color;
  suit: Color;
  suitShade: Color;
  suitLight: Color;
  legs: Color;
  legsShade: Color;
  boots: Color;
  bootsShade: Color;
  eyes: Color;
  eyeLight: Color;
  emblem: Color;
}

function resolvePal(p: SkinPalette): Pal {
  return {
    outline: hex(p.outline),
    suit: hex(p.suit),
    suitShade: hex(p.suitShade),
    suitLight: hex(p.suitLight),
    legs: hex(p.legs),
    legsShade: hex(p.legsShade),
    boots: hex(p.boots),
    bootsShade: hex(p.bootsShade),
    eyes: hex(p.eyes),
    eyeLight: hex(p.eyeLight),
    emblem: hex(p.emblem),
  };
}

/**
 * 10x9 logical mask templates (facing right) with crisp dark-rimmed white eyes.
 */
const HEAD_RIGHT = [
  '..LLLLRR..',
  '.LRRRRRRs.',
  '.RRRRRRRs.',
  '.RRORRROR.',
  '.ROWWOROW.',
  '.ROWWORWW.',
  '.RROOOROO.',
  '..Rsssss..',
  '...ssss...',
];

const HEAD_UP = [
  '..LLLLRR..',
  '.LRRRRRRR.',
  '.RRRROORW.',
  '.RROWWOWW.',
  '.RROWWOWW.',
  '.RRROOROO.',
  '.RRRRssss.',
  '..ssssss..',
  '...ssss...',
];

const HEAD_DOWN = [
  '..LLLLRR..',
  '.LRRRRRRs.',
  '.RRRRRRRs.',
  '.RRRRRRRs.',
  '.RROORROR.',
  '.ROWWORWW.',
  '.RROOOROO.',
  '..ssssss..',
  '...ssss...',
];

const HEAD_WALL = [
  '..LLLLRR..',
  '.LRRRRRRs.',
  '.RRRROORW.',
  '.RROWWOWW.',
  '.RROWWOWW.',
  '.RRROOROO.',
  '.RRRRssss.',
  '..Rsssss..',
  '...ssss...',
];

function drawMaskHead(pc: PixelCanvas, cx: number, cy: number, look: HeroPose['headLook'], pal: Pal, rotDeg = 0, pivot: V = [16, 19]) {
  const rows = look === 'up' ? HEAD_UP : look === 'down' ? HEAD_DOWN : look === 'wall' ? HEAD_WALL : HEAD_RIGHT;
  const h = rows.length;
  const w = rows[0].length;
  const x0 = Math.round(cx - w / 2);
  const y0 = Math.round(cy - h / 2);
  const cr = Math.cos(rotDeg * D2R);
  const sr = Math.sin(rotDeg * D2R);
  const mapCol = (ch: string): Color | null => {
    switch (ch) {
      case 'R':
        return pal.suit;
      case 's':
        return pal.suitShade;
      case 'L':
        return pal.suitLight;
      case 'W':
        return pal.eyes;
      case 'O':
        return pal.outline;
      default:
        return null;
    }
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = mapCol(rows[y][x]);
      if (!col) continue;
      if (!rotDeg) {
        pc.put(x0 + x, y0 + y, col);
      } else {
        const rx = x0 + x + 0.5 - pivot[0];
        const ry = y0 + y + 0.5 - pivot[1];
        const tx = Math.round(pivot[0] + rx * cr - ry * sr - 0.5);
        const ty = Math.round(pivot[1] + rx * sr + ry * cr - 0.5);
        pc.put(tx, ty, col);
      }
    }
  }
}

function renderLogicalPose(pose: HeroPose, pal: Pal): { canvas: PixelCanvas; hand: V } {
  const pc = new PixelCanvas(32, 32);
  const rot = pose.rot ?? 0;
  const pivot = pose.pivot ?? [16, 19];
  const cr = Math.cos(rot * D2R);
  const sr = Math.sin(rot * D2R);
  const xf = (p: V): V => {
    if (!rot) return p;
    const dx = p[0] - pivot[0];
    const dy = p[1] - pivot[1];
    return [pivot[0] + dx * cr - dy * sr, pivot[1] + dx * sr + dy * cr];
  };
  const seg = (a: V, b: V, r: number, col: Color) => {
    const A = xf(a);
    const B = xf(b);
    pc.capsule(A[0], A[1], B[0], B[1], r, col);
  };

  const torsoLen = 3.9;
  const shoulderOffset = 3.3;
  const upperArmLen = 2.6;
  const lowerArmLen = 2.6;
  const upperLegLen = 2.9;
  const lowerLegLen = 2.9;

  const hip = pose.hip;
  const neck = add(hip, dir(pose.torso), torsoLen);
  const fwd = dir(pose.torso - 90);
  const shoulderBase = add(hip, dir(pose.torso), shoulderOffset);
  const shoulderF = add(shoulderBase, fwd, 0.2);
  const shoulderB = add(shoulderBase, fwd, -0.9);
  const hipF = add(hip, fwd, 0.5);
  const hipB = add(hip, fwd, -0.5);

  const limb = (
    root: V,
    ang: V,
    l1: number,
    l2: number,
    r1: number,
    r2: number,
    upperCol: Color,
    lowerCol: Color,
    endCol: Color,
    endLen: number,
    overrideEnd?: V,
  ): V => {
    const knee = add(root, dir(ang[0]), l1);
    const end = overrideEnd ?? add(knee, dir(ang[1]), l2);
    seg(root, knee, r1, upperCol);
    seg(knee, end, r2, lowerCol);
    // glove or boot tip
    const vx = end[0] - knee[0];
    const vy = end[1] - knee[1];
    const len = Math.hypot(vx, vy) || 1;
    const endStart: V = [end[0] - (vx / len) * endLen, end[1] - (vy / len) * endLen];
    seg(endStart, end, r2 + 0.1, endCol);
    return end;
  };

  const drawFoot = (ankle: V, shinAng: number, col: Color) => {
    const toe = add(ankle, dir(shinAng + 90), 1.5);
    seg(ankle, toe, 0.9, col);
  };

  // Back arm (blue sleeve + shaded red glove) & back leg (dark blue + shaded red boot)
  limb(shoulderB, pose.armB, upperArmLen, lowerArmLen, 0.85, 0.85, pal.legsShade, pal.suitShade, pal.suitShade, 1.8, pose.pinBackHand);
  const legBEnd = limb(hipB, pose.legB, upperLegLen, lowerLegLen, 1.05, 0.95, pal.legsShade, pal.legsShade, pal.bootsShade, 1.8);
  drawFoot(legBEnd, pose.legB[1], pal.bootsShade);

  // Torso: red chest, blue waist/side panels
  const waist = add(hip, dir(pose.torso), 1.8);
  seg(hip, waist, 2.05, pal.legs);
  seg(waist, shoulderBase, 2.25, pal.suit);
  // Blue underarm/side accent
  const sideA = add(waist, fwd, -1.0);
  const sideB = add(shoulderBase, fwd, -1.0);
  seg(sideA, sideB, 0.85, pal.legs);
  // Dark spider-chest mark
  const chest = xf(add(add(hip, dir(pose.torso), 3.6), fwd, 0.8));
  pc.put(Math.round(chest[0]), Math.round(chest[1]), pal.emblem);

  // Front leg (blue thigh/knee + bright red boot)
  const legFEnd = limb(hipF, pose.legF, upperLegLen, lowerLegLen, 1.1, 1.0, pal.legs, pal.legs, pal.boots, 1.8);
  drawFoot(legFEnd, pose.legF[1], pal.boots);

  // Head (crimson mask with large angled white lenses)
  const headCenter = add(add(neck, dir(pose.torso), 2.7), pose.headOffset ?? [0, 0]);
  drawMaskHead(pc, headCenter[0], headCenter[1], pose.headLook ?? 'right', pal, rot, pivot);

  // Front arm (blue upper arm + crimson glove)
  const handEnd = limb(shoulderF, pose.armF, upperArmLen, lowerArmLen, 0.9, 0.9, pal.legs, pal.suit, pal.suit, 2.0, pose.pinFrontHand);

  // Optional ground-baseline clamp for standing / running / landing poses (leaves 1px below for outline -> y=27 -> y=56 after 2x)
  if (pose.baselineClampY !== undefined) {
    let maxY = -1;
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        if (!pc.isEmpty(x, y)) maxY = y;
      }
    }
    const targetMaxY = pose.baselineClampY - 1; // outline adds 1px below
    if (maxY >= 0 && maxY !== targetMaxY) {
      const dy = targetMaxY - maxY;
      const shifted = new PixelCanvas(32, 32);
      shifted.blit(pc, 0, dy, { replace: true });
      pc.data.set(shifted.data);
    }
  }

  pc.outline(pal.outline);
  return { canvas: pc.scale(2), hand: [Math.round(xf(handEnd)[0] * 2), Math.round(xf(handEnd)[1] * 2)] };
}

// ---------------------------------------------------------------------------
// Animation pose generators matching every prompt specification
// ---------------------------------------------------------------------------

function idleFrames(pal: Pal): PixelCanvas[] {
  const poses: HeroPose[] = [
    { hip: [15.5, 21.5], torso: 180, armF: [-22, 16], armB: [30, 8], legF: [14, 0], legB: [-14, 0], baselineClampY: 28 },
    { hip: [15.5, 21.8], torso: 180, armF: [-20, 18], armB: [28, 10], legF: [14, 0], legB: [-14, 0], headOffset: [0, 0.3], baselineClampY: 28 },
    { hip: [15.5, 21.3], torso: 178, armF: [-18, 22], armB: [32, 12], legF: [14, 0], legB: [-14, 0], headOffset: [0.3, 0], baselineClampY: 28 },
    { hip: [15.5, 21.5], torso: 180, armF: [-22, 16], armB: [30, 8], legF: [14, 0], legB: [-14, 0], baselineClampY: 28 },
  ];
  return poses.map((p) => renderLogicalPose(p, pal).canvas);
}

function runFrames(pal: Pal): PixelCanvas[] {
  // 8-frame running cycle matching prompts 1..8
  const legFKeys: V[] = [
    [48, 12],  // 1: R foot forward
    [32, -8],  // 2: front contact
    [12, -26], // 3: body lowers
    [-18, -58],// 4: legs pass
    [-38, -76],// 5: L foot forward -> R leg back
    [-22, -48],// 6: opposite contact
    [8, -68],  // 7: body lowers
    [36, -18], // 8: legs pass to return to 1
  ];
  const legBKeys: V[] = [
    [-38, -76],
    [-22, -48],
    [8, -68],
    [36, -18],
    [48, 12],
    [32, -8],
    [12, -26],
    [-18, -58],
  ];
  const bob = [0, 0.2, 0.8, 0.3, 0, 0.2, 0.8, 0.3];
  return Array.from({ length: 8 }, (_, i) => {
    const lf = legFKeys[i];
    const lb = legBKeys[i];
    const armSwingF = -lf[0] * 0.95;
    const armSwingB = -lb[0] * 0.95;
    return renderLogicalPose(
      {
        hip: [15.2, 20.6 + bob[i]],
        torso: 162,
        armF: [armSwingF, armSwingF + 74],
        armB: [armSwingB, armSwingB + 74],
        legF: lf,
        legB: lb,
        baselineClampY: 28,
      },
      pal,
    ).canvas;
  });
}

function jumpFrames(pal: Pal): PixelCanvas[] {
  const poses: HeroPose[] = [
    // 1: crouch prep
    { hip: [15.5, 22.5], torso: 158, armF: [-28, -46], armB: [-40, -60], legF: [64, -46], legB: [46, -54], headLook: 'up' },
    // 2: push off
    { hip: [15.5, 20.2], torso: 168, armF: [125, 148], armB: [-45, -18], legF: [42, -16], legB: [-18, -28], headLook: 'up' },
    // 3: rise one knee bent
    { hip: [15.5, 19.2], torso: 174, armF: [142, 162], armB: [-80, -45], legF: [76, -12], legB: [-14, -36], headLook: 'up' },
    // 4: apex
    { hip: [15.5, 18.8], torso: 178, armF: [130, 145], armB: [-110, -135], legF: [68, -24], legB: [-8, -42], headLook: 'right' },
    // 5: extend arms for balance
    { hip: [15.5, 19.2], torso: 176, armF: [112, 128], armB: [-125, -145], legF: [40, -14], legB: [-20, -34], headLook: 'right' },
    // 6: transition to falling
    { hip: [15.5, 19.8], torso: 174, armF: [134, 152], armB: [-136, -152], legF: [28, -10], legB: [-16, -30], headLook: 'down' },
  ];
  return poses.map((p) => renderLogicalPose(p, pal).canvas);
}

function fallFrames(pal: Pal): PixelCanvas[] {
  return Array.from({ length: 4 }, (_, i) => {
    const wave = [0, 8, 14, 6][i];
    return renderLogicalPose(
      {
        hip: [15.5, 19.8 + (i % 2) * 0.3],
        torso: 172 + (i === 2 ? 2 : 0),
        armF: [130 + wave, 148 + wave],
        armB: [-132 - wave, -150 - wave],
        legF: [32 + wave * 0.4, -14 - wave * 0.4],
        legB: [-14 - wave * 0.4, -34 + wave * 0.4],
        headLook: 'down',
      },
      pal,
    ).canvas;
  });
}

function shootFrames(pal: Pal): PixelCanvas[] {
  const poses: HeroPose[] = [
    // 1: prep right arm
    { hip: [15.5, 20.5], torso: 176, armF: [34, 72], armB: [-42, -16], legF: [24, -12], legB: [-16, -24], headLook: 'up', pinFrontHand: [SHOOT_HAND_LOCAL[0][0] / 2, SHOOT_HAND_LOCAL[0][1] / 2] },
    // 2: raise arm diagonally up
    { hip: [15.5, 20.2], torso: 172, armF: [122, 132], armB: [-64, -36], legF: [32, -16], legB: [-18, -32], headLook: 'up', pinFrontHand: [SHOOT_HAND_LOCAL[1][0] / 2, SHOOT_HAND_LOCAL[1][1] / 2] },
    // 3: extend into web-shooting gesture
    { hip: [15.2, 20.0], torso: 168, armF: [132, 134], armB: [-86, -64], legF: [38, -20], legB: [-22, -38], headLook: 'up', pinFrontHand: [SHOOT_HAND_LOCAL[2][0] / 2, SHOOT_HAND_LOCAL[2][1] / 2] },
    // 4: hold extended arm preparing to swing
    { hip: [15.0, 20.0], torso: 166, armF: [136, 138], armB: [-96, -78], legF: [44, -22], legB: [-20, -40], headLook: 'up', pinFrontHand: [SHOOT_HAND_LOCAL[3][0] / 2, SHOOT_HAND_LOCAL[3][1] / 2] },
  ];
  return poses.map((p) => renderLogicalPose(p, pal).canvas);
}

function swingFrames(pal: Pal): PixelCanvas[] {
  // Hand is pinned at exact logical anchor SWING_HAND_LOCAL / 2 across all 8 frames!
  const hx = SWING_HAND_LOCAL[0] / 2;
  const hy = SWING_HAND_LOCAL[1] / 2;
  return Array.from({ length: 8 }, (_, i) => {
    const phase = (i / 8) * Math.PI * 2;
    const sway = Math.sin(phase);
    const kick = Math.cos(phase);
    return renderLogicalPose(
      {
        hip: [13.5 + sway * 0.9, 17.8 + Math.abs(sway) * 0.6],
        torso: 156 + sway * 10,
        armF: [142, 144],
        armB: [-108 + kick * 16, -124 + kick * 20],
        legF: [52 + kick * 16, -24 + sway * 14],
        legB: [18 - kick * 14, -44 - sway * 12],
        headLook: 'up',
        pinFrontHand: [hx, hy],
      },
      pal,
    ).canvas;
  });
}

function climbFrames(pal: Pal): PixelCanvas[] {
  // Vertical wall on the RIGHT (x = 22..23 logical -> x = 44..46 px)
  const keys: Array<{ fH: V; bH: V; lF: V; lB: V; dy: number }> = [
    { fH: [21, 10], bH: [21, 16], lF: [72, -10], lB: [18, -6], dy: 0 },
    { fH: [21, 12], bH: [21, 13], lF: [52, -8], lB: [38, -8], dy: -0.6 },
    { fH: [21, 14], bH: [21, 10], lF: [24, -6], lB: [68, -10], dy: -1.0 },
    { fH: [21, 16], bH: [21, 10], lF: [18, -6], lB: [72, -10], dy: -0.6 },
    { fH: [21, 13], bH: [21, 12], lF: [38, -8], lB: [52, -8], dy: 0 },
    { fH: [21, 10], bH: [21, 15], lF: [68, -10], lB: [24, -6], dy: -0.4 },
  ];
  return keys.map((k) =>
    renderLogicalPose(
      {
        hip: [16.5, 21 + k.dy],
        torso: 174,
        armF: [155, 165],
        armB: [140, 155],
        legF: k.lF,
        legB: k.lB,
        headLook: 'wall',
        pinFrontHand: k.fH,
        pinBackHand: k.bH,
      },
      pal,
    ).canvas,
  );
}

function slideFrames(pal: Pal): PixelCanvas[] {
  // Sliding down vertical wall to the RIGHT (hand stays at x=21.5)
  return [0, 1, 2].map((i) =>
    renderLogicalPose(
      {
        hip: [15.5, 20.6 + (i === 1 ? 0.3 : 0)],
        torso: 192 + i * 2,
        armF: [155, 165],
        armB: [-75 - i * 8, -105 - i * 6],
        legF: [68 - i * 3, -18],
        legB: [26 + i * 3, -14],
        headLook: 'wall',
        pinFrontHand: [21.5, 12.5 + i * 0.5],
      },
      pal,
    ).canvas,
  );
}

function landFrames(pal: Pal): PixelCanvas[] {
  const poses: HeroPose[] = [
    // 1: feet approach ground
    { hip: [15.5, 19.8], torso: 174, armF: [42, 74], armB: [-42, -24], legF: [24, -12], legB: [-6, -18], headLook: 'down', baselineClampY: 28 },
    // 2: deep superhero crouch with one hand touching ground
    { hip: [15.0, 23.0], torso: 142, armF: [28, 12], armB: [-48, -68], legF: [82, -52], legB: [36, -68], headLook: 'right', pinFrontHand: [19.5, 26.5], baselineClampY: 28 },
    // 3: rising from crouch
    { hip: [15.5, 21.5], torso: 164, armF: [22, 40], armB: [-26, -18], legF: [44, -26], legB: [10, -24], headLook: 'right', baselineClampY: 28 },
    // 4: return to idle
    { hip: [15.5, 20.5], torso: 180, armF: [16, 22], armB: [-18, -4], legF: [10, 0], legB: [-10, 0], headLook: 'right', baselineClampY: 28 },
  ];
  return poses.map((p) => renderLogicalPose(p, pal).canvas);
}

function hurtDeathFrames(pal: Pal): PixelCanvas[] {
  const poses: HeroPose[] = [
    // 1-3: recoil after damage
    { hip: [15.5, 20.5], torso: 200, armF: [106, 138], armB: [-72, -108], legF: [36, 8], legB: [12, -8], headLook: 'up' },
    { hip: [14.8, 20.8], torso: 212, armF: [118, 148], armB: [-94, -124], legF: [48, 18], legB: [18, -2], headLook: 'up' },
    { hip: [14.2, 21.2], torso: 222, armF: [128, 158], armB: [-110, -138], legF: [52, 24], legB: [22, 4], headLook: 'up' },
    // 4-8: fall backward -> land -> defeated lying down
    { hip: [15.0, 21.5], torso: 205, armF: [98, 126], armB: [-88, -118], legF: [44, 14], legB: [18, -4], rot: -32, pivot: [15.5, 21.5], headLook: 'up' },
    { hip: [15.5, 22.0], torso: 205, armF: [92, 122], armB: [-80, -110], legF: [38, 12], legB: [14, -4], rot: -58, pivot: [15.5, 22.5], headLook: 'up', baselineClampY: 28 },
    { hip: [15.5, 23.0], torso: 198, armF: [82, 108], armB: [-66, -90], legF: [28, 8], legB: [10, 0], rot: -76, pivot: [15.5, 24.0], headLook: 'up', baselineClampY: 28 },
    { hip: [15.5, 23.8], torso: 190, armF: [64, 86], armB: [-42, -62], legF: [16, 4], legB: [6, 0], rot: -86, pivot: [15.5, 24.5], headLook: 'up', baselineClampY: 28 },
    { hip: [15.5, 24.0], torso: 186, armF: [48, 62], armB: [-28, -42], legF: [10, 0], legB: [2, 0], rot: -90, pivot: [15.5, 25.0], headLook: 'up', baselineClampY: 28 },
  ];
  return poses.map((p) => renderLogicalPose(p, pal).canvas);
}

export function buildAllHeroSheets(skinId = DEFAULT_SKIN): Record<string, PixelCanvas> {
  const pal = resolvePal(getSkin(skinId).palette);
  return {
    hero_idle: packSheet(idleFrames(pal), 4),
    hero_run: packSheet(runFrames(pal), 8),
    hero_jump: packSheet(jumpFrames(pal), 6),
    hero_fall: packSheet(fallFrames(pal), 4),
    hero_shoot: packSheet(shootFrames(pal), 4),
    hero_swing: packSheet(swingFrames(pal), 8),
    hero_climb: packSheet(climbFrames(pal), 6),
    hero_slide: packSheet(slideFrames(pal), 3),
    hero_land: packSheet(landFrames(pal), 4),
    hero_hurt_death: packSheet(hurtDeathFrames(pal), 8),
  };
}
