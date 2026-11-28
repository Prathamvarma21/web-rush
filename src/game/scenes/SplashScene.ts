import Phaser from 'phaser';
import { getSafeInsets, placeCoverBackdrop } from '../config/viewport';
import { AudioManager } from '../systems/AudioManager';

export class SplashScene extends Phaser.Scene {
  private transitioned = false;

  constructor() {
    super('SplashScene');
  }

  create(): void {
    AudioManager.attach(this);
    const w = this.scale.width;
    const h = this.scale.height;
    const safe = getSafeInsets(this);

    placeCoverBackdrop(this, 'splash_screen');

    const logoTop = Math.max(96, safe.top + h * 0.16);
    const logo = this.add.image(w / 2, logoTop - 10, 'logo_web_rush').setScale(0.28);
    logo.setAlpha(0);
    this.tweens.add({
      targets: logo,
      alpha: 1,
      y: logoTop,
      duration: 450,
      ease: 'Quad.Out',
    });

    const prompt = this.add
      .bitmapText(w / 2, h - Math.max(58, safe.bottom + 42), 'font', 'TAP OR PRESS ANY KEY')
      .setOrigin(0.5)
      .setScale(1.15);
    this.tweens.add({
      targets: prompt,
      alpha: 0.3,
      duration: 550,
      yoyo: true,
      repeat: -1,
    });

    const goNext = () => {
      if (this.transitioned) return;
      this.transitioned = true;
      AudioManager.playSfx('click', 0.4);
      this.scene.start('MenuScene');
    };

    this.input.once('pointerdown', goNext);
    this.input.keyboard?.once('keydown', goNext);
    this.time.delayedCall(1800, goNext);
  }
}
