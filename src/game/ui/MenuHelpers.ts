import Phaser from 'phaser';
import { AudioManager } from '../systems/AudioManager';
import { triggerHaptic } from '../../platform/capacitorBridge';

export function createPixelButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  opts: { scaleX?: number; scaleY?: number; fontScale?: number; tint?: number } = {},
): Phaser.GameObjects.Container {
  const cont = scene.add.container(x, y);
  const bg = scene.add
    .image(0, 0, 'ctrl_menuButton')
    .setScale(opts.scaleX ?? 1.0, opts.scaleY ?? 0.85);

  const txt = scene.add
    .bitmapText(0, -1, 'font', label)
    .setOrigin(0.5)
    .setScale(opts.fontScale ?? 1.2);
  if (opts.tint) txt.setTint(opts.tint);

  bg.setInteractive({ useHandCursor: true });
  bg.on('pointerdown', () => {
    bg.setScale((opts.scaleX ?? 1.0) * 0.96, (opts.scaleY ?? 0.85) * 0.96);
    AudioManager.playSfx('click', 0.55);
    triggerHaptic('light');
  });
  bg.on('pointerup', () => {
    bg.setScale(opts.scaleX ?? 1.0, opts.scaleY ?? 0.85);
    onClick();
  });
  bg.on('pointerout', () => {
    bg.setScale(opts.scaleX ?? 1.0, opts.scaleY ?? 0.85);
  });

  cont.add([bg, txt]);
  return cont;
}
