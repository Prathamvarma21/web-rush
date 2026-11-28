import Phaser from 'phaser';
import { GAME_H, GAME_W, PHYSICS } from './game/config/gameConfig';
import { BootScene } from './game/scenes/BootScene';
import { SplashScene } from './game/scenes/SplashScene';
import { MenuScene } from './game/scenes/MenuScene';
import { LevelSelectScene } from './game/scenes/LevelSelectScene';
import { SkinsScene } from './game/scenes/SkinsScene';
import { HighScoresScene } from './game/scenes/HighScoresScene';
import { SettingsScene } from './game/scenes/SettingsScene';
import { GameScene } from './game/scenes/GameScene';
import { registerPwaServiceWorker } from './platform/pwa';

function preventBrowserGestures(): void {
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 0) e.preventDefault();
    },
    { passive: false },
  );
  // Attempt portrait orientation lock on supporting mobile browsers
  const orient = (screen as unknown as { orientation?: { lock?: (mode: string) => Promise<void> } }).orientation;
  orient?.lock?.('portrait')?.catch(() => {});
}

preventBrowserGestures();
registerPwaServiceWorker();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#0e1322',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: {
    activePointers: 4,
  },
  physics: {
    default: 'matter',
    matter: {
      gravity: { x: 0, y: PHYSICS.gravityY },
      enableSleeping: false,
    },
  },
  scene: [
    BootScene,
    SplashScene,
    MenuScene,
    LevelSelectScene,
    SkinsScene,
    HighScoresScene,
    SettingsScene,
    GameScene,
  ],
};

const game = new Phaser.Game(config);
(window as unknown as { __PHASER_GAME__?: Phaser.Game }).__PHASER_GAME__ = game;
