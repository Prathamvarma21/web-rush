/**
 * Original 16-bit pixel-art enemy sprite sheets (each 384x64: 6 frames of 64x64).
 * Authored on 32x32 logical grids and scaled 2x nearest-neighbour.
 */
import { PixelCanvas, hex, packSheet } from '../lib/pixel';

const OUTLINE = hex('#120e1c');

function buildDroneSheet(): PixelCanvas {
  const dark = hex('#2c3240');
  const mid = hex('#4a5468');
  const light = hex('#76829a');
  const red = hex('#ff2e40');
  const redGlow = hex('#ff9080');
  const blade = hex('#a6b2c6');

  const frames: PixelCanvas[] = [];
  for (let i = 0; i < 6; i++) {
    const pc = new PixelCanvas(32, 32);
    const bob = [0, -1, -1, 0, 1, 1][i];
    const cy = 17 + bob;
    const rotorW = [5, 3, 1, 3, 5, 2][i];

    // Top struts & spinning twin rotors
    for (const rx of [10, 22]) {
      pc.vline(rx, cy - 6, cy - 3, dark);
      pc.hline(rx - rotorW, rx + rotorW, cy - 6, blade);
      pc.put(rx, cy - 7, light);
    }
    // Lower thrusters/claws
    pc.rect(10, cy + 3, 2, 2, dark);
    pc.rect(20, cy + 3, 2, 2, dark);
    // Main chassis
    pc.ellipse(16, cy, 7.5, 4.2, mid);
    pc.ellipse(16, cy - 1, 6.0, 2.2, light);
    pc.rect(10, cy + 1, 12, 2, dark);
    // Side vents
    pc.put(10, cy - 1, dark);
    pc.put(21, cy - 1, dark);
    // Red scanner eye & blinking side warning lights
    const blink = i % 3 !== 0;
    pc.rect(14, cy - 1, 4, 2, blink ? red : hex('#8e1828'));
    if (blink) pc.put(15, cy - 1, redGlow);
    pc.put(9, cy, i % 2 === 0 ? red : dark);
    pc.put(22, cy, i % 2 === 1 ? red : dark);

    pc.outline(OUTLINE);
    frames.push(pc.scale(2));
  }
  return packSheet(frames, 6);
}

function buildRobotSheet(): PixelCanvas {
  // Compact humanoid security robot facing LEFT, comparable to hero scale (~38px tall, baseline y=56 -> 28 logical)
  const steelDark = hex('#242a38');
  const steel = hex('#485266');
  const steelLight = hex('#7a869e');
  const joint = hex('#9aa6bc');
  const eyeRed = hex('#ff2a3a');
  const eyeCore = hex('#ffa090');

  const legCycle: Array<[number, number, number, number, number]> = [
    // [frontHipX, frontFootX, backHipX, backFootX, bob]
    [14, 10, 18, 21, 0],
    [14, 12, 17, 19, -1],
    [15, 16, 16, 15, 0],
    [16, 20, 15, 11, 0],
    [16, 18, 15, 13, -1],
    [15, 14, 16, 17, 0],
  ];

  const frames: PixelCanvas[] = [];
  for (let i = 0; i < 6; i++) {
    const pc = new PixelCanvas(32, 32);
    const [fx, ffx, bx, bfx, bob] = legCycle[i];
    const hipY = 20 + bob;

    // Back arm (swinging opposite front leg)
    const backArmX = i < 3 ? 19 : 12;
    pc.capsule(17, hipY - 4, backArmX, hipY + 1, 1.0, steelDark);
    pc.put(backArmX, hipY + 1, joint);

    // Back leg
    pc.capsule(bx, hipY, (bx + bfx) / 2, hipY + 3, 1.1, steelDark);
    pc.capsule((bx + bfx) / 2, hipY + 3, bfx, 26, 1.0, steelDark);
    pc.rect(bfx - 1, 26, 3, 1, steel);

    // Torso (boxy armour chest with distinct shoulder pads & neck collar)
    pc.rect(12, hipY - 5, 8, 6, steel);
    pc.hline(11, 20, hipY - 5, steelLight);
    pc.rect(13, hipY - 1, 6, 2, steelDark);
    pc.put(14, hipY - 3, eyeRed); // chest indicator

    // Front leg
    pc.capsule(fx, hipY, (fx + ffx) / 2, hipY + 3, 1.15, steel);
    pc.capsule((fx + ffx) / 2, hipY + 3, ffx, 26, 1.05, steel);
    pc.rect(ffx - 2, 26, 3, 1, steelLight);

    // Narrow neck collar + distinct head facing LEFT
    pc.rect(14, hipY - 6, 4, 1, steelDark);
    const hy = hipY - 11;
    pc.rect(12, hy, 7, 5, steel);
    pc.hline(12, 18, hy, steelLight);
    pc.put(16, hy - 1, joint); // antenna stub
    // Glowing red visor facing left
    pc.rect(12, hy + 2, 4, 2, eyeRed);
    pc.put(13, hy + 2, eyeCore);

    // Front arm
    const frontArmX = i < 3 ? 11 : 18;
    pc.capsule(15, hipY - 4, frontArmX, hipY + 1, 1.05, steel);
    pc.rect(frontArmX - 1, hipY + 1, 2, 2, steelLight);

    pc.outline(OUTLINE);
    frames.push(pc.scale(2));
  }
  return packSheet(frames, 6);
}

function buildWingedSheet(): PixelCanvas {
  // Dark-purple & metallic-grey mechanical winged enemy, 6-frame flapping loop
  const purpDark = hex('#341e4d');
  const purp = hex('#583482');
  const purpLight = hex('#8458b4');
  const metal = hex('#6e768a');
  const metalDark = hex('#3a4050');
  const eyeRed = hex('#ff2e40');
  const eyeGlow = hex('#ffb0a0');

  // Wing tip Y offsets & body bob for smooth 6-frame flap
  const wingPos: Array<{ ty: number; midY: number; bob: number }> = [
    { ty: 6, midY: 11, bob: 1 },
    { ty: 10, midY: 13, bob: 0 },
    { ty: 17, midY: 16, bob: -1 },
    { ty: 22, midY: 19, bob: -1 },
    { ty: 16, midY: 16, bob: 0 },
    { ty: 9, midY: 12, bob: 1 },
  ];

  const frames: PixelCanvas[] = [];
  for (let i = 0; i < 6; i++) {
    const pc = new PixelCanvas(32, 32);
    const { ty, midY, bob } = wingPos[i];
    const cy = 16 + bob;

    // Back angular mechanical wing (right/behind)
    pc.polygon(
      [
        [17, cy - 1],
        [24, ty + 1],
        [28, ty + 3],
        [25, midY + 2],
        [18, cy + 2],
      ],
      purpDark,
    );
    pc.line(18, cy, 26, ty + 2, metalDark);

    // Front angular mechanical wing (left/forward)
    pc.polygon(
      [
        [14, cy - 1],
        [6, ty],
        [3, ty + 3],
        [7, midY + 2],
        [13, cy + 2],
      ],
      metal,
    );
    pc.line(14, cy - 1, 6, ty, purpLight);
    pc.line(13, cy + 1, 6, ty + 3, purpDark);

    // Compact mechanical torso & tail claw
    pc.ellipse(16, cy, 4.2, 4.5, purp);
    pc.ellipse(15, cy - 1, 3.0, 2.5, purpLight);
    pc.rect(14, cy + 3, 4, 3, metalDark);
    pc.put(13, cy + 6, metal);
    pc.put(18, cy + 6, metal);

    // Head + red sensor eyes facing left
    pc.rect(11, cy - 4, 6, 5, purp);
    pc.hline(12, 16, cy - 4, purpLight);
    pc.rect(11, cy - 2, 3, 2, eyeRed);
    pc.put(12, cy - 2, eyeGlow);

    pc.outline(OUTLINE);
    frames.push(pc.scale(2));
  }
  return packSheet(frames, 6);
}

export function buildAllEnemies(): Record<string, PixelCanvas> {
  return {
    enemy_drone: buildDroneSheet(),
    enemy_robot: buildRobotSheet(),
    enemy_winged: buildWingedSheet(),
  };
}
