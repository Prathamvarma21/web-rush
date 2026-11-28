import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config/gameConfig';
import { loadSave, resetSave, writeSave } from '../../storage/saveData';
import { createPixelButton } from '../ui/MenuHelpers';
import { AudioManager } from '../systems/AudioManager';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';

export class SettingsScene extends Phaser.Scene {
  private uiContainer!: Phaser.GameObjects.Container;
  private confirmReset = false;

  constructor() {
    super('SettingsScene');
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

    this.add.bitmapText(GAME_W / 2, 28, 'font_big', 'SETTINGS').setOrigin(0.5).setScale(0.95);
    this.add.image(GAME_W / 2, 310, 'ctrl_menuPanel').setScale(1.3, 3.6);

    this.uiContainer = this.add.container(0, 0);
    this.confirmReset = false;
    this.renderSettings();
  }

  private renderSettings(): void {
    this.uiContainer.removeAll(true);
    const save = loadSave();

    const rows: Array<{ label: string; value: string; onToggle: () => void; tint?: number }> = [
      {
        label: 'MUSIC',
        value: save.settings.music ? 'ON' : 'OFF',
        tint: save.settings.music ? 0x68ff9a : 0xff7a7a,
        onToggle: () => {
          save.settings.music = !save.settings.music;
          writeSave(save);
          AudioManager.syncBgm();
          this.renderSettings();
        },
      },
      {
        label: 'SOUND FX',
        value: save.settings.sfx ? 'ON' : 'OFF',
        tint: save.settings.sfx ? 0x68ff9a : 0xff7a7a,
        onToggle: () => {
          save.settings.sfx = !save.settings.sfx;
          writeSave(save);
          this.renderSettings();
        },
      },
      {
        label: 'VIBRATION',
        value: save.settings.vibration ? 'ON' : 'OFF',
        tint: save.settings.vibration ? 0x68ff9a : 0xff7a7a,
        onToggle: () => {
          save.settings.vibration = !save.settings.vibration;
          writeSave(save);
          this.renderSettings();
        },
      },
      {
        label: 'CONTROLS',
        value: save.settings.controlMode === 'buttons' ? 'BUTTONS' : 'ONE-TOUCH',
        tint: 0x9ae8f6,
        onToggle: () => {
          save.settings.controlMode = save.settings.controlMode === 'buttons' ? 'onetouch' : 'buttons';
          writeSave(save);
          this.renderSettings();
        },
      },
      {
        label: 'GRAPHICS',
        value: save.settings.quality === 'high' ? 'HIGH 60FPS' : 'PERF 30FPS',
        tint: 0xffd27a,
        onToggle: () => {
          save.settings.quality = save.settings.quality === 'high' ? 'perf' : 'high';
          writeSave(save);
          this.renderSettings();
        },
      },
    ];

    rows.forEach((row, i) => {
      const y = 148 + i * 56;
      const lbl = this.add.bitmapText(36, y, 'font', row.label).setOrigin(0, 0.5).setScale(1.15);
      const btn = createPixelButton(this, GAME_W - 96, y, row.value, row.onToggle, {
        scaleX: 0.72,
        scaleY: 0.78,
        fontScale: 1.0,
        tint: row.tint,
      });
      this.uiContainer.add([lbl, btn]);
    });

    if (!this.confirmReset) {
      const resetBtn = createPixelButton(
        this,
        GAME_W / 2,
        458,
        'RESET PROGRESS',
        () => {
          this.confirmReset = true;
          this.renderSettings();
        },
        { scaleX: 1.15, scaleY: 0.85, fontScale: 1.1, tint: 0xff6b6b },
      );
      this.uiContainer.add(resetBtn);
    } else {
      const prompt = this.add
        .bitmapText(GAME_W / 2, 434, 'font', 'ERASE ALL SAVES AND UNLOCKS?')
        .setOrigin(0.5)
        .setTint(0xff9090);
      const yesBtn = createPixelButton(
        this,
        GAME_W / 2 - 64,
        472,
        'YES, ERASE',
        () => {
          resetSave();
          this.confirmReset = false;
          AudioManager.syncBgm();
          this.renderSettings();
        },
        { scaleX: 0.62, scaleY: 0.8, fontScale: 0.95, tint: 0xff4848 },
      );
      const noBtn = createPixelButton(
        this,
        GAME_W / 2 + 64,
        472,
        'CANCEL',
        () => {
          this.confirmReset = false;
          this.renderSettings();
        },
        { scaleX: 0.62, scaleY: 0.8, fontScale: 0.95 },
      );
      this.uiContainer.add([prompt, yesBtn, noBtn]);
    }
  }
}
