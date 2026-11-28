import Phaser from 'phaser';
import { ACHIEVEMENTS } from '../config/gameConfig';
import { getSafeInsets, placeCoverBackdrop } from '../config/viewport';
import { loadSave } from '../../storage/saveData';
import { AudioManager } from '../systems/AudioManager';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';

export class HighScoresScene extends Phaser.Scene {
  constructor() {
    super('HighScoresScene');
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
    const h = this.scale.height;
    const safeTop = getSafeInsets(this).top;
    const extraH = Math.max(0, h - 640);
    const yOff = safeTop + Math.round(extraH * 0.2);

    placeCoverBackdrop(this, 'menu_levels_bg');

    const backBtn = this.add.image(28, 30 + safeTop, 'ctrl_btnBack').setScale(0.75).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.scene.start('MenuScene');
    });

    this.add.bitmapText(w / 2, 28 + safeTop, 'font_big', 'HIGH SCORES').setOrigin(0.5).setScale(0.95);

    const save = loadSave();

    this.add.image(w / 2, 138 + yOff, 'ctrl_menuPanel').setScale(1.3, 1.0);
    this.add.image(48, 108 + yOff, 'hud_trophyIcon').setScale(0.8);
    this.add.bitmapText(72, 100 + yOff, 'font', `BEST ENDLESS: ${save.bestEndlessScore}`).setScale(1.1);
    this.add.bitmapText(72, 118 + yOff, 'font', `BEST DISTANCE: ${save.bestEndlessDist}M`).setScale(1.0).setTint(0x9ae8f6);
    this.add.bitmapText(72, 136 + yOff, 'font', `TOTAL COINS: ${save.totalCoins}`).setScale(1.0).setTint(0xffd02c);
    this.add.bitmapText(72, 154 + yOff, 'font', `STORY UNLOCKED: ${save.unlockedStoryLevel}/10`).setScale(1.0);

    this.add.bitmapText(w / 2, 218 + yOff, 'font_big', 'TOP RUNS').setOrigin(0.5).setScale(0.75);
    this.add.image(w / 2, 294 + yOff, 'ctrl_menuPanel').setScale(1.3, 1.0);
    if (save.highScores.length === 0) {
      this.add.bitmapText(w / 2, 294 + yOff, 'font', 'PLAY A RUN TO SET YOUR FIRST RECORD!').setOrigin(0.5);
    } else {
      save.highScores.slice(0, 5).forEach((entry, i) => {
        const y = 252 + yOff + i * 21;
        this.add
          .bitmapText(36, y, 'font', `${i + 1}. ${entry.mode.toUpperCase()}  ${entry.score} PTS  (${entry.distance}M)`)
          .setOrigin(0, 0.5);
      });
    }

    this.add.bitmapText(w / 2, 382 + yOff, 'font_big', 'ACHIEVEMENTS').setOrigin(0.5).setScale(0.75);
    this.add.image(w / 2, 502 + yOff, 'ctrl_menuPanel').setScale(1.3, 1.7);
    ACHIEVEMENTS.forEach((ach, i) => {
      const done = save.achievements.includes(ach.id);
      const y = 420 + yOff + i * 27;
      this.add
        .bitmapText(36, y, 'font', `${done ? '★' : '☆'} ${ach.title.toUpperCase()}`)
        .setOrigin(0, 0.5)
        .setTint(done ? 0xffd02c : 0x8e98b0);
      this.add
        .bitmapText(46, y + 11, 'font', ach.description.toUpperCase())
        .setOrigin(0, 0.5)
        .setScale(0.78)
        .setTint(done ? 0xd8f4ff : 0x6a7288);
    });
  }
}
