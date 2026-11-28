import Phaser from 'phaser';
import { loadSave } from '../../storage/saveData';

export type SfxId =
  | 'jump'
  | 'shoot'
  | 'attach'
  | 'release'
  | 'wind'
  | 'land'
  | 'coin'
  | 'hurt'
  | 'win'
  | 'gameover'
  | 'click';

class AudioManagerImpl {
  private soundMgr: Phaser.Sound.BaseSoundManager | null = null;
  private bgm: Phaser.Sound.BaseSound | null = null;
  private bgmPausedByLifecycle = false;
  private unlocked = false;

  attach(scene: Phaser.Scene): void {
    this.soundMgr = scene.sound;
    if (!this.unlocked && scene.sound instanceof Phaser.Sound.WebAudioSoundManager) {
      scene.input.once('pointerdown', () => {
        this.unlocked = true;
        if (scene.sound instanceof Phaser.Sound.WebAudioSoundManager && scene.sound.context.state === 'suspended') {
          void scene.sound.context.resume();
        }
        this.syncBgm();
      });
    }
    this.syncBgm();
  }

  playSfx(id: SfxId, volume = 0.55): void {
    if (!this.soundMgr || !loadSave().settings.sfx) return;
    const key = `sfx_${id}`;
    if (!this.soundMgr.game.cache.audio.exists(key)) return;
    try {
      this.soundMgr.play(key, { volume });
    } catch {
      // Ignore audio errors prior to user gesture unlock
    }
  }

  syncBgm(): void {
    if (!this.soundMgr) return;
    const musicOn = loadSave().settings.music;
    if (!musicOn) {
      if (this.bgm && this.bgm.isPlaying) this.bgm.stop();
      return;
    }
    if (!this.soundMgr.game.cache.audio.exists('bgm_city')) return;
    if (!this.bgm) {
      this.bgm = this.soundMgr.add('bgm_city', { loop: true, volume: 0.28 });
    }
    if (!this.bgm.isPlaying && !this.bgmPausedByLifecycle) {
      try {
        this.bgm.play();
      } catch {
        // Will play once gesture unlocks audio context
      }
    }
  }

  pauseForBackground(): void {
    this.bgmPausedByLifecycle = true;
    if (this.bgm && this.bgm.isPlaying) {
      this.bgm.pause();
    }
  }

  resumeFromBackground(): void {
    this.bgmPausedByLifecycle = false;
    if (loadSave().settings.music && this.bgm && this.bgm.isPaused) {
      this.bgm.resume();
    } else {
      this.syncBgm();
    }
  }
}

export const AudioManager = new AudioManagerImpl();
