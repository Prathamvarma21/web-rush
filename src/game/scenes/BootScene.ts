import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config/gameConfig';
import { buildDerivedTexturesAndAnims, preloadAllGameAssets } from '../systems/AssetLoader';
import { hideNativeSplash, initNativePlatform } from '../../platform/capacitorBridge';
import { AudioManager } from '../systems/AudioManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    const barBg = this.add.rectangle(GAME_W / 2, GAME_H / 2, 220, 14, 0x162038).setStrokeStyle(2, 0xffffff);
    const barFill = this.add.rectangle(GAME_W / 2 - 106, GAME_H / 2, 0, 8, 0xf8c824).setOrigin(0, 0.5);

    this.load.on('progress', (val: number) => {
      barFill.width = Math.round(212 * val);
    });
    this.load.once('complete', () => {
      barBg.destroy();
      barFill.destroy();
    });

    preloadAllGameAssets(this);
  }

  create(): void {
    buildDerivedTexturesAndAnims(this);
    AudioManager.attach(this);
    void initNativePlatform().then(() => hideNativeSplash());
    this.scene.start('SplashScene');
  }
}
