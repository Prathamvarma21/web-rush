import Phaser from 'phaser';
import { getSafeInsets, placeCoverBackdrop } from '../config/viewport';
import { loadSave, resetSave, writeSave } from '../../storage/saveData';
import { createPixelButton } from '../ui/MenuHelpers';
import { AudioManager } from '../systems/AudioManager';
import { setPlatformCallbacks } from '../../platform/capacitorBridge';

export class SettingsScene extends Phaser.Scene {
  private uiContainer!: Phaser.GameObjects.Container;
  private confirmReset = false;
  private panelCenterY = 310;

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

    const w = this.scale.width;
    const h = this.scale.height;
    const safeTop = getSafeInsets(this).top;
    this.panelCenterY = Math.round(h * 0.49);

    placeCoverBackdrop(this, 'menu_levels_bg');

    const backBtn = this.add.image(28, 30 + safeTop, 'ctrl_btnBack').setScale(0.75).setInteractive({ useHandCursor: true });
    backBtn.on('pointerdown', () => {
      AudioManager.playSfx('click');
      this.scene.start('MenuScene');
    });

    this.add.bitmapText(w / 2, 28 + safeTop, 'font_big', 'SETTINGS').setOrigin(0.5).setScale(0.95);
    this.add.image(w / 2, this.panelCenterY, 'ctrl_menuPanel').setScale(1.3, 4.1);

    this.uiContainer = this.add.container(0, 0);
    this.confirmReset = false;
    this.renderSettings();
  }

  private renderSettings(): void {
    this.uiContainer.removeAll(true);
    const save = loadSave();
    const w = this.scale.width;
    const topY = this.panelCenterY - 178;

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
      {
        label: 'REDUCE FLASH',
        value: save.settings.reducedFlash ? 'ON' : 'OFF',
        tint: save.settings.reducedFlash ? 0x68ff9a : 0x9ae8f6,
        onToggle: () => {
          save.settings.reducedFlash = !save.settings.reducedFlash;
          writeSave(save);
          this.renderSettings();
        },
      },
      {
        label: 'REDUCE SHAKE',
        value: save.settings.reducedShake ? 'ON' : 'OFF',
        tint: save.settings.reducedShake ? 0x68ff9a : 0x9ae8f6,
        onToggle: () => {
          save.settings.reducedShake = !save.settings.reducedShake;
          writeSave(save);
          this.renderSettings();
        },
      },
    ];

    rows.forEach((row, i) => {
      const y = topY + i * 44;
      const lbl = this.add.bitmapText(36, y, 'font', row.label).setOrigin(0, 0.5).setScale(1.05);
      const btn = createPixelButton(this, w - 96, y, row.value, row.onToggle, {
        scaleX: 0.72,
        scaleY: 0.72,
        fontScale: 0.95,
        tint: row.tint,
      });
      this.uiContainer.add([lbl, btn]);
    });

    if (!this.confirmReset) {
      const resetBtn = createPixelButton(
        this,
        w / 2,
        topY + 324,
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
        .bitmapText(w / 2, topY + 286, 'font', 'ERASE ALL SAVES AND UNLOCKS?')
        .setOrigin(0.5)
        .setTint(0xff9090);
      const yesBtn = createPixelButton(
        this,
        w / 2 - 64,
        topY + 324,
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
        w / 2 + 64,
        topY + 324,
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
