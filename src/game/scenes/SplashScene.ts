import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config/gameConfig';
import { AudioManager } from '../systems/AudioManager';

export class SplashScene extends Phaser.Scene {
  private transitioned = false;

  constructor() {
    super('SplashScene');
  }

  create(): void {
    AudioManager.attach(this);

    const bg = this.add.image(GAME_W / 2, GAME_H / 2, 'splash_screen');
    bg.setDisplaySize(GAME_W, GAME_H);

    const logo = this.add.image(GAME_W / 2, 108, 'logo_web_rush').setScale(0.28);
    logo.setAlpha(0);
    this.tweens.add({
      targets: logo,
      alpha: 1,
      y: 118,
      duration: 450,
      ease: 'Quad.Out',
    });

    const prompt = this.add
      .bitmapText(GAME_W / 2, GAME_H - 62, 'font', 'TAP OR PRESS ANY KEY')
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
