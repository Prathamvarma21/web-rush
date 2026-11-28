import Phaser from 'phaser';
import { PHYSICS } from './game/config/gameConfig';
import { computeLogicalSize } from './game/config/viewport';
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
}

preventBrowserGestures();
registerPwaServiceWorker();

const initialSize = computeLogicalSize();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: initialSize.width,
  height: initialSize.height,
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

let resizeTimer: number | undefined;
const syncViewportSize = () => {
  const next = computeLogicalSize();
  if (game.scale.width !== next.width || game.scale.height !== next.height) {
    game.scale.setGameSize(next.width, next.height);
    game.scale.refresh();
    const active = game.scene.getScenes(true);
    for (const sc of active) {
      if (sc.scene.key !== 'GameScene' && sc.scene.key !== 'BootScene') {
        sc.scene.restart();
      }
    }
  }
};

window.addEventListener('resize', () => {
  if (resizeTimer) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(syncViewportSize, 60);
});
window.addEventListener('orientationchange', () => {
  if (resizeTimer) window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(syncViewportSize, 120);
});
