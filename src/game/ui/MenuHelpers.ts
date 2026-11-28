import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';
import { triggerHaptic } from '../../platform/capacitorBridge';

export function createPixelButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  opts: {
    scaleX?: number;
    scaleY?: number;
    fontScale?: number;
    tint?: number;
    scrollFactor?: number;
  } = {},
): Phaser.GameObjects.Container {
  const sx = opts.scaleX ?? 1.0;
  const sy = opts.scaleY ?? 0.85;
  const cont = scene.add.container(x, y);
  const bg = scene.add.image(0, 0, 'ctrl_menuButton').setScale(sx, sy);
  const txt = scene.add
    .bitmapText(0, -1, 'font', label)
    .setOrigin(0.5)
    .setScale(opts.fontScale ?? 1.2);
  if (opts.tint) txt.setTint(opts.tint);

  // Unscaled hit zone so visual press animation never shrinks the touch target
  const hitW = Math.round(bg.width * sx) + 8;
  const hitH = Math.round(bg.height * sy) + 8;
  const hitZone = scene.add.zone(0, 0, hitW, hitH).setInteractive({ useHandCursor: true });

  if (opts.scrollFactor !== undefined) {
    cont.setScrollFactor(opts.scrollFactor);
    bg.setScrollFactor(opts.scrollFactor);
    txt.setScrollFactor(opts.scrollFactor);
    hitZone.setScrollFactor(opts.scrollFactor);
  }

  let pressedPointerId: number | null = null;

  hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    pressedPointerId = pointer.id;
    bg.setScale(sx * 0.96, sy * 0.96);
    txt.setScale((opts.fontScale ?? 1.2) * 0.96);
    AudioManager.playSfx('click', 0.55);
    triggerHaptic('light');
  });

  hitZone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
    const wasPressed = pressedPointerId === pointer.id || pressedPointerId !== null;
    pressedPointerId = null;
    bg.setScale(sx, sy);
    txt.setScale(opts.fontScale ?? 1.2);
    if (wasPressed) onClick();
  });

  hitZone.on('pointerout', () => {
    pressedPointerId = null;
    bg.setScale(sx, sy);
    txt.setScale(opts.fontScale ?? 1.2);
  });

  cont.add([bg, txt, hitZone]);
  return cont;
}
