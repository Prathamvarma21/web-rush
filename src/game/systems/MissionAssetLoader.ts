import Phaser from 'phaser';
import { MISSION_CONFIGS, getMissionConfig } from '../config/missionConfig';

let activeMissionId: number | null = null;

function setNearest(tex: Phaser.Textures.Texture | null | undefined): void {
  if (!tex) return;
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/**
 * Preloads lightweight Story Card preview images for missions that have dedicated preview art.
 */
export function preloadMissionPreviews(scene: Phaser.Scene): void {
  for (const cfg of Object.values(MISSION_CONFIGS)) {
    if (!scene.textures.exists(cfg.previewKey)) {
      scene.load.image(cfg.previewKey, cfg.previewPath);
    }
  }
}

export function enforceMissionPreviewFilters(scene: Phaser.Scene): void {
  for (const cfg of Object.values(MISSION_CONFIGS)) {
    if (scene.textures.exists(cfg.previewKey)) {
      setNearest(scene.textures.get(cfg.previewKey));
    }
  }
}

/**
 * Unloads heavy mission-specific textures from other missions to keep mobile GPU memory lean.
 */
export function unloadUnusedMissionAssets(scene: Phaser.Scene, keepLevelId: number | null): void {
  for (const [idStr, cfg] of Object.entries(MISSION_CONFIGS)) {
    const id = Number(idStr);
    if (keepLevelId === id) continue;
    for (const spec of cfg.assets) {
      if (scene.textures.exists(spec.key)) {
        scene.textures.remove(spec.key);
      }
    }
  }
  activeMissionId = keepLevelId;
}

/**
 * Loads only the active mission's assets on demand and ensures nearest-neighbour filtering & animations.
 */
export function loadMissionAssets(scene: Phaser.Scene, levelId: number): Promise<void> {
  if (activeMissionId !== null && activeMissionId !== levelId) {
    unloadUnusedMissionAssets(scene, levelId);
  }
  const cfg = getMissionConfig(levelId);
  if (!cfg) {
    activeMissionId = levelId;
    return Promise.resolve();
  }

  let queued = false;
  for (const spec of cfg.assets) {
    if (scene.textures.exists(spec.key)) continue;
    queued = true;
    if (spec.frameWidth && spec.frameHeight) {
      scene.load.spritesheet(spec.key, spec.path, {
        frameWidth: spec.frameWidth,
        frameHeight: spec.frameHeight,
      });
    } else {
      scene.load.image(spec.key, spec.path);
    }
  }

  const finalize = () => {
    for (const spec of cfg.assets) {
      if (scene.textures.exists(spec.key)) {
        setNearest(scene.textures.get(spec.key));
      }
    }
    ensureMissionAnimations(scene, levelId);
    activeMissionId = levelId;
  };

  if (!queued) {
    finalize();
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
      finalize();
      resolve();
    });
    scene.load.start();
  });
}

export function ensureMissionAnimations(scene: Phaser.Scene, levelId: number): void {
  if (levelId === 2 && scene.textures.exists('m02_rooftop_enemy') && !scene.anims.exists('m02_rooftop_enemy_walk')) {
    scene.anims.create({
      key: 'm02_rooftop_enemy_walk',
      frames: scene.anims.generateFrameNumbers('m02_rooftop_enemy', { start: 0, end: 5 }),
      frameRate: 9,
      repeat: -1,
    });
  }
  if (levelId === 3) {
    if (scene.textures.exists('m03_drone_idle') && !scene.anims.exists('m03_drone_idle_anim')) {
      scene.anims.create({
        key: 'm03_drone_idle_anim',
        frames: scene.anims.generateFrameNumbers('m03_drone_idle', { start: 0, end: 5 }),
        frameRate: 10,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m03_drone_attack') && !scene.anims.exists('m03_drone_attack_anim')) {
      scene.anims.create({
        key: 'm03_drone_attack_anim',
        frames: scene.anims.generateFrameNumbers('m03_drone_attack', { start: 0, end: 5 }),
        frameRate: 12,
        repeat: 0,
      });
    }
    if (scene.textures.exists('m03_wind_effect') && !scene.anims.exists('m03_wind_streak')) {
      scene.anims.create({
        key: 'm03_wind_streak',
        frames: scene.anims.generateFrameNumbers('m03_wind_effect', { start: 0, end: 3 }),
        frameRate: 10,
        repeat: -1,
      });
    }
  }
  if (levelId === 4) {
    if (scene.textures.exists('m04_collapse_platform') && !scene.anims.exists('m04_collapse_anim')) {
      scene.anims.create({
        key: 'm04_collapse_anim',
        frames: scene.anims.generateFrameNumbers('m04_collapse_platform', { start: 0, end: 7 }),
        frameRate: 10,
        repeat: 0,
      });
    }
    if (scene.textures.exists('m04_dust_effect') && !scene.anims.exists('m04_dust_burst')) {
      scene.anims.create({
        key: 'm04_dust_burst',
        frames: scene.anims.generateFrameNumbers('m04_dust_effect', { start: 0, end: 7 }),
        frameRate: 14,
        repeat: 0,
      });
    }
  }
  if (levelId === 5) {
    if (scene.textures.exists('m05_retractable_platform') && !scene.anims.exists('m05_retract_anim')) {
      scene.anims.create({
        key: 'm05_retract_anim',
        frames: scene.anims.generateFrameNumbers('m05_retractable_platform', { start: 0, end: 5 }),
        frameRate: 4,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m05_cracked_ledge') && !scene.anims.exists('m05_crack_anim')) {
      scene.anims.create({
        key: 'm05_crack_anim',
        frames: scene.anims.generateFrameNumbers('m05_cracked_ledge', { start: 0, end: 5 }),
        frameRate: 10,
        repeat: 0,
      });
    }
  }
  if (levelId === 6) {
    if (scene.textures.exists('m06_patrol_drone') && !scene.anims.exists('m06_drone_fly')) {
      scene.anims.create({
        key: 'm06_drone_fly',
        frames: scene.anims.generateFrameNumbers('m06_patrol_drone', { start: 0, end: 5 }),
        frameRate: 10,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m06_alarm_unit') && !scene.anims.exists('m06_alarm_flash')) {
      scene.anims.create({
        key: 'm06_alarm_flash',
        frames: scene.anims.generateFrameNumbers('m06_alarm_unit', { start: 0, end: 3 }),
        frameRate: 10,
        repeat: -1,
      });
    }
  }
  if (levelId === 7) {
    if (scene.textures.exists('m07_conveyor_belt') && !scene.anims.exists('m07_conveyor_anim')) {
      scene.anims.create({
        key: 'm07_conveyor_anim',
        frames: scene.anims.generateFrameNumbers('m07_conveyor_belt', { start: 0, end: 3 }),
        frameRate: 10,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m07_rotating_fan') && !scene.anims.exists('m07_fan_spin')) {
      scene.anims.create({
        key: 'm07_fan_spin',
        frames: scene.anims.generateFrameNumbers('m07_rotating_fan', { start: 0, end: 5 }),
        frameRate: 14,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m07_steam_burst') && !scene.anims.exists('m07_steam_anim')) {
      scene.anims.create({
        key: 'm07_steam_anim',
        frames: scene.anims.generateFrameNumbers('m07_steam_burst', { start: 0, end: 7 }),
        frameRate: 12,
        repeat: 0,
      });
    }
    if (scene.textures.exists('m07_robot_walk') && !scene.anims.exists('m07_robot_anim')) {
      scene.anims.create({
        key: 'm07_robot_anim',
        frames: scene.anims.generateFrameNumbers('m07_robot_walk', { start: 0, end: 5 }),
        frameRate: 9,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m07_electric_spark') && !scene.anims.exists('m07_spark_anim')) {
      scene.anims.create({
        key: 'm07_spark_anim',
        frames: scene.anims.generateFrameNumbers('m07_electric_spark', { start: 0, end: 5 }),
        frameRate: 14,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m07_hazard_liquid') && !scene.anims.exists('m07_liquid_anim')) {
      scene.anims.create({
        key: 'm07_liquid_anim',
        frames: scene.anims.generateFrameNumbers('m07_hazard_liquid', { start: 0, end: 3 }),
        frameRate: 6,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m07_smoke') && !scene.anims.exists('m07_smoke_anim')) {
      scene.anims.create({
        key: 'm07_smoke_anim',
        frames: scene.anims.generateFrameNumbers('m07_smoke', { start: 0, end: 7 }),
        frameRate: 8,
        repeat: -1,
      });
    }
  }
  if (levelId === 8) {
    if (scene.textures.exists('m08_lightning') && !scene.anims.exists('m08_lightning_anim')) {
      scene.anims.create({
        key: 'm08_lightning_anim',
        frames: scene.anims.generateFrameNumbers('m08_lightning', { start: 0, end: 5 }),
        frameRate: 14,
        repeat: 0,
      });
    }
    if (scene.textures.exists('m08_water_splash') && !scene.anims.exists('m08_splash_anim')) {
      scene.anims.create({
        key: 'm08_splash_anim',
        frames: scene.anims.generateFrameNumbers('m08_water_splash', { start: 0, end: 5 }),
        frameRate: 14,
        repeat: 0,
      });
    }
    if (scene.textures.exists('m08_electrical_sparks') && !scene.anims.exists('m08_spark_anim')) {
      scene.anims.create({
        key: 'm08_spark_anim',
        frames: scene.anims.generateFrameNumbers('m08_electrical_sparks', { start: 0, end: 7 }),
        frameRate: 16,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m08_warning_marker') && !scene.anims.exists('m08_warn_anim')) {
      scene.anims.create({
        key: 'm08_warn_anim',
        frames: scene.anims.generateFrameNumbers('m08_warning_marker', { start: 0, end: 1 }),
        frameRate: 8,
        repeat: -1,
      });
    }
  }
  if (levelId === 9) {
    if (scene.textures.exists('m09_collapse_platform') && !scene.anims.exists('m09_collapse_anim')) {
      scene.anims.create({
        key: 'm09_collapse_anim',
        frames: scene.anims.generateFrameNumbers('m09_collapse_platform', { start: 0, end: 7 }),
        frameRate: 12,
        repeat: 0,
      });
    }
    if (scene.textures.exists('m09_debris_rotation') && !scene.anims.exists('m09_debris_spin')) {
      scene.anims.create({
        key: 'm09_debris_spin',
        frames: scene.anims.generateFrameNumbers('m09_debris_rotation', { start: 0, end: 5 }),
        frameRate: 12,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m09_damaged_drone') && !scene.anims.exists('m09_drone_anim')) {
      scene.anims.create({
        key: 'm09_drone_anim',
        frames: scene.anims.generateFrameNumbers('m09_damaged_drone', { start: 0, end: 5 }),
        frameRate: 10,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m09_dust_burst') && !scene.anims.exists('m09_dust_anim')) {
      scene.anims.create({
        key: 'm09_dust_anim',
        frames: scene.anims.generateFrameNumbers('m09_dust_burst', { start: 0, end: 7 }),
        frameRate: 14,
        repeat: 0,
      });
    }
    if (scene.textures.exists('m09_smoke_loop') && !scene.anims.exists('m09_smoke_anim')) {
      scene.anims.create({
        key: 'm09_smoke_anim',
        frames: scene.anims.generateFrameNumbers('m09_smoke_loop', { start: 0, end: 7 }),
        frameRate: 9,
        repeat: -1,
      });
    }
    if (scene.textures.exists('m09_emergency_light') && !scene.anims.exists('m09_emg_light')) {
      scene.anims.create({
        key: 'm09_emg_light',
        frames: scene.anims.generateFrameNumbers('m09_emergency_light', { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1,
      });
    }
  }
  if (levelId === 10) {
    const loop = (tex: string, key: string, end: number, rate: number, repeat = -1) => {
      if (scene.textures.exists(tex) && !scene.anims.exists(key)) {
        scene.anims.create({
          key,
          frames: scene.anims.generateFrameNumbers(tex, { start: 0, end }),
          frameRate: rate,
          repeat,
        });
      }
    };
    loop('m10_energy_core', 'm10_core_pulse', 5, 10);
    loop('m10_elite_drone', 'm10_drone_fly', 5, 10);
    loop('m10_shield_effect', 'm10_shield_anim', 5, 12);
    loop('m10_boss_idle', 'm10_boss_idle_anim', 3, 6);
    loop('m10_boss_walk', 'm10_boss_walk_anim', 5, 9);
    loop('m10_boss_slam', 'm10_boss_slam_anim', 7, 12, 0);
    loop('m10_boss_charge', 'm10_boss_charge_anim', 5, 10, 0);
    loop('m10_boss_fire', 'm10_boss_fire_anim', 5, 12, 0);
    loop('m10_boss_stunned', 'm10_boss_stunned_anim', 3, 8);
    loop('m10_boss_damage', 'm10_boss_damage_anim', 3, 12, 0);
    loop('m10_boss_phase_two', 'm10_boss_p2_anim', 5, 10, 0);
    loop('m10_boss_defeat', 'm10_boss_defeat_anim', 7, 8, 0);
  }
}
