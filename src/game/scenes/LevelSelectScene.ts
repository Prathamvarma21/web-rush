import Phaser from 'phaser';
import { STORY_LEVELS, TIME_ATTACK_ROUTES } from '../config/gameConfig';
import { getSafeInsets, placeCoverBackdrop } from '../config/viewport';
import { loadSave } from '../../storage/saveData';
import { createPixelButton } from '../ui/MenuHelpers';
import { AudioManager } from '../systems/AudioManager';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';

export class LevelSelectScene extends Phaser.Scene {
  private tab: 'story' | 'timeattack' = 'story';
  private listContainer!: Phaser.GameObjects.Container;
  private safeTop = 0;

  constructor() {
    super('LevelSelectScene');
  }

  init(data?: { tab?: 'story' | 'timeattack' }): void {
    this.tab = data?.tab ?? 'story';
  }

  create(): void {
    AudioManager.attach(this);
    setPlatformCallbacks({
      onBackButton: () => {
        this.scene.start('MenuScene');
        return true;
      },
    });

    const w = this.scale.width;
    this.safeTop = getSafeInsets(this).top;

    placeCoverBackdrop(this, 'menu_levels_bg');

    const backBtn = this.add
      .image(28, 30 + this.safeTop, 'ctrl_btnBack')
      .setScale(0.75)
      .setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.scene.start('MenuScene');
    });

    this.add.bitmapText(w / 2, 26 + this.safeTop, 'font_big', 'SELECT MISSION').setOrigin(0.5).setScale(0.9);

    this.listContainer = this.add.container(0, 0);
    this.renderList();
  }

  private renderList(): void {
    this.listContainer.removeAll(true);
    const save = loadSave();
    const w = this.scale.width;
    const h = this.scale.height;

    const storyTab = createPixelButton(
      this,
      w / 2 - 74,
      68 + this.safeTop,
      'STORY (10)',
      () => {
        this.tab = 'story';
        this.renderList();
      },
      { scaleX: 0.7, scaleY: 0.7, fontScale: 1.0, tint: this.tab === 'story' ? 0xffd27a : 0xffffff },
    );

    const taTab = createPixelButton(
      this,
      w / 2 + 74,
      68 + this.safeTop,
      'TIME ATTACK',
      () => {
        this.tab = 'timeattack';
        this.renderList();
      },
      { scaleX: 0.7, scaleY: 0.7, fontScale: 1.0, tint: this.tab === 'timeattack' ? 0xffd27a : 0xffffff },
    );
    this.listContainer.add([storyTab, taTab]);

    if (this.tab === 'story') {
      const startY = 114 + this.safeTop;
      const stepY = Math.min(58, Math.floor((h - startY - 26) / 10));
      STORY_LEVELS.forEach((lvl, idx) => {
        const y = startY + idx * stepY;
        const unlocked = lvl.id <= save.unlockedStoryLevel;
        const stars = save.storyStars[lvl.id] ?? 0;

        const panel = this.add
          .image(w / 2, y, 'ctrl_menuButton')
          .setScale(1.65, 0.92)
          .setTint(unlocked ? 0xffffff : 0x707888);

        const title = this.add
          .bitmapText(34, y - 10, 'font', `${lvl.id}. ${lvl.name.toUpperCase()}`)
          .setOrigin(0, 0.5)
          .setScale(1.05);
        const sub = this.add
          .bitmapText(34, y + 8, 'font', unlocked ? `${lvl.theme.toUpperCase()} - ${lvl.targetDistance}M` : 'LOCKED')
          .setOrigin(0, 0.5)
          .setScale(0.85)
          .setTint(unlocked ? 0x9ae8f6 : 0xb0b8c8);

        const starStr = unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '---';
        const starTxt = this.add.bitmapText(w - 34, y, 'font', starStr).setOrigin(1, 0.5).setTint(0xffd02c);

        if (unlocked) {
          panel.setInteractive({ useHandCursor: true });
          panel.on('pointerdown', () => {
            AudioManager.playSfx('click');
            this.scene.start('GameScene', { mode: 'story', levelId: lvl.id });
          });
        }

        this.listContainer.add([panel, title, sub, starTxt]);
      });
    } else {
      const baseTop = Math.round(h * 0.24) + this.safeTop;
      TIME_ATTACK_ROUTES.forEach((route, idx) => {
        const y = baseTop + idx * 108;
        const bestMs = save.timeAttackBestMs[route.id];
        const panel = this.add
          .image(w / 2, y, 'ctrl_menuPanel')
          .setScale(1.25, 0.72)
          .setInteractive({ useHandCursor: true });

        const title = this.add.bitmapText(w / 2, y - 22, 'font_big', route.name.toUpperCase()).setOrigin(0.5).setScale(0.8);
        const info = this.add
          .bitmapText(w / 2, y, 'font', `${route.targetDistance}M  |  LIMIT ${route.timeLimitSec}S  |  GOLD <= ${route.goldSec}S`)
          .setOrigin(0.5)
          .setScale(0.85)
          .setTint(0x9ae8f6);
        const bestTxt = this.add
          .bitmapText(
            w / 2,
            y + 20,
            'font',
            bestMs ? `BEST: ${(bestMs / 1000).toFixed(2)}S` : 'NO RECORD YET',
          )
          .setOrigin(0.5)
          .setScale(1.0)
          .setTint(0xffd02c);

        panel.on('pointerdown', () => {
          AudioManager.playSfx('click');
          this.scene.start('GameScene', { mode: 'timeattack', routeId: route.id });
        });

        this.listContainer.add([panel, title, info, bestTxt]);
      });
    }
  }
}
