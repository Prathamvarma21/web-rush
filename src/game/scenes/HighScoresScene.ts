import Phaser from 'phaser';
import { ACHIEVEMENTS, GAME_H, GAME_W } from '../config/gameConfig';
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

    const bg = this.add.image(GAME_W / 2, GAME_H / 2, 'menu_levels_bg');
    bg.setDisplaySize(GAME_W, GAME_H);

    const backBtn = this.add.image(28, 30, 'ctrl_btnBack').setScale(0.75).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.scene.start('MenuScene');
    });

    this.add.bitmapText(GAME_W / 2, 28, 'font_big', 'HIGH SCORES').setOrigin(0.5).setScale(0.95);

    const save = loadSave();

    // Summary Card
    this.add.image(GAME_W / 2, 138, 'ctrl_menuPanel').setScale(1.3, 1.0);
    this.add.image(48, 108, 'hud_trophyIcon').setScale(0.8);
    this.add.bitmapText(72, 100, 'font', `BEST ENDLESS: ${save.bestEndlessScore}`).setScale(1.1);
    this.add.bitmapText(72, 118, 'font', `BEST DISTANCE: ${save.bestEndlessDist}M`).setScale(1.0).setTint(0x9ae8f6);
    this.add.bitmapText(72, 136, 'font', `TOTAL COINS: ${save.totalCoins}`).setScale(1.0).setTint(0xffd02c);
    this.add.bitmapText(72, 154, 'font', `STORY UNLOCKED: ${save.unlockedStoryLevel}/10`).setScale(1.0);

    // Recent Top Runs
    this.add.bitmapText(GAME_W / 2, 218, 'font_big', 'TOP RUNS').setOrigin(0.5).setScale(0.75);
    this.add.image(GAME_W / 2, 294, 'ctrl_menuPanel').setScale(1.3, 1.0);
    if (save.highScores.length === 0) {
      this.add.bitmapText(GAME_W / 2, 294, 'font', 'PLAY A RUN TO SET YOUR FIRST RECORD!').setOrigin(0.5);
    } else {
      save.highScores.slice(0, 5).forEach((entry, i) => {
        const y = 252 + i * 21;
        this.add
          .bitmapText(36, y, 'font', `${i + 1}. ${entry.mode.toUpperCase()}  ${entry.score} PTS  (${entry.distance}M)`)
          .setOrigin(0, 0.5);
      });
    }

    // Achievements
    this.add.bitmapText(GAME_W / 2, 382, 'font_big', 'ACHIEVEMENTS').setOrigin(0.5).setScale(0.75);
    this.add.image(GAME_W / 2, 502, 'ctrl_menuPanel').setScale(1.3, 1.7);
    ACHIEVEMENTS.forEach((ach, i) => {
      const done = save.achievements.includes(ach.id);
      const y = 420 + i * 27;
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
