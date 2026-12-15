import Phaser from 'phaser';
import { buildDerivedTexturesAndAnims, preloadAllGameAssets } from '../systems/AssetLoader';
import { preloadMultiverseUiAndEffects } from '../systems/HeroAssetLoader';
import { enforceMissionPreviewFilters, preloadMissionPreviews } from '../systems/MissionAssetLoader';
import { hideNativeSplash, initNativePlatform } from '../../platform/capacitorBridge';
import { AudioManager } from '../systems/AudioManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const barBg = this.add.rectangle(w / 2, h / 2, 220, 14, 0x162038).setStrokeStyle(2, 0xffffff);
    const barFill = this.add.rectangle(w / 2 - 106, h / 2, 0, 8, 0xf8c824).setOrigin(0, 0.5);

    this.load.on('progress', (val: number) => {
      barFill.width = Math.round(212 * val);
    });
    this.load.once('complete', () => {
      barBg.destroy();
      barFill.destroy();
    });

    preloadAllGameAssets(this);
    preloadMultiverseUiAndEffects(this);
    preloadMissionPreviews(this);
  }

  create(): void {
    buildDerivedTexturesAndAnims(this);
    enforceMissionPreviewFilters(this);
    AudioManager.attach(this);
    void initNativePlatform().then(() => hideNativeSplash());
    this.scene.start('SplashScene');
  }
}
