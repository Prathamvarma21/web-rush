/**
 * Reusable mission-specific asset definitions so each Story Mission (02-10)
 * loads only its own pixel-art environment textures and animations on demand.
 */

export interface MissionTextureSpec {
  readonly key: string;
  readonly path: string;
  readonly frameWidth?: number;
  readonly frameHeight?: number;
  readonly frames?: number;
}

export interface MissionVisualConfig {
  readonly levelId: number;
  readonly previewKey: string;
  readonly previewPath: string;
  readonly assets: readonly MissionTextureSpec[];
}

export const MISSION_02_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm02_sky', path: 'assets/missions/m02/sky.png' },
  { key: 'm02_bg_far', path: 'assets/missions/m02/bg_far.png' },
  { key: 'm02_bg_mid', path: 'assets/missions/m02/bg_mid.png' },
  { key: 'm02_bg_near', path: 'assets/missions/m02/bg_near.png' },
  { key: 'm02_commercial_buildings', path: 'assets/missions/m02/commercial_buildings.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm02_apartment_buildings', path: 'assets/missions/m02/apartment_buildings.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm02_street_tiles', path: 'assets/missions/m02/street_tiles.png', frameWidth: 32, frameHeight: 32, frames: 6 },
  { key: 'm02_taxi', path: 'assets/missions/m02/taxi.png' },
  { key: 'm02_bus', path: 'assets/missions/m02/bus.png' },
  { key: 'm02_truck', path: 'assets/missions/m02/truck.png' },
  { key: 'm02_fire_escape', path: 'assets/missions/m02/fire_escape.png', frameWidth: 64, frameHeight: 48, frames: 4 },
  { key: 'm02_billboard', path: 'assets/missions/m02/billboard.png' },
  { key: 'm02_street_props', path: 'assets/missions/m02/street_props.png', frameWidth: 48, frameHeight: 64, frames: 6 },
  { key: 'm02_rooftop_enemy', path: 'assets/missions/m02/rooftop_enemy.png', frameWidth: 64, frameHeight: 64, frames: 6 },
] as const;

export const MISSION_03_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm03_sky', path: 'assets/missions/m03/sky.png' },
  { key: 'm03_cloud_far', path: 'assets/missions/m03/cloud_far.png' },
  { key: 'm03_bg_far', path: 'assets/missions/m03/bg_far.png' },
  { key: 'm03_bg_mid', path: 'assets/missions/m03/bg_mid.png' },
  { key: 'm03_bg_near', path: 'assets/missions/m03/bg_near.png' },
  { key: 'm03_glass_buildings', path: 'assets/missions/m03/glass_buildings.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm03_silver_buildings', path: 'assets/missions/m03/silver_buildings.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm03_helipad', path: 'assets/missions/m03/helipad.png' },
  { key: 'm03_antenna_pack', path: 'assets/missions/m03/antenna_pack.png', frameWidth: 64, frameHeight: 96, frames: 4 },
  { key: 'm03_drone_idle', path: 'assets/missions/m03/drone_idle.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm03_drone_attack', path: 'assets/missions/m03/drone_attack.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm03_drone_projectile', path: 'assets/missions/m03/drone_projectile.png' },
  { key: 'm03_wind_effect', path: 'assets/missions/m03/wind_effect.png', frameWidth: 64, frameHeight: 32, frames: 4 },
  { key: 'm03_rooftop_platforms', path: 'assets/missions/m03/rooftop_platforms.png', frameWidth: 64, frameHeight: 32, frames: 4 },
  { key: 'm03_cloud_near', path: 'assets/missions/m03/cloud_near.png' },
] as const;

export const MISSION_04_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm04_sky', path: 'assets/missions/m04/sky.png' },
  { key: 'm04_bg_far', path: 'assets/missions/m04/bg_far.png' },
  { key: 'm04_bg_mid', path: 'assets/missions/m04/bg_mid.png' },
  { key: 'm04_bg_near', path: 'assets/missions/m04/bg_near.png' },
  { key: 'm04_steel_tiles', path: 'assets/missions/m04/steel_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm04_concrete_tiles', path: 'assets/missions/m04/concrete_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm04_scaffold_tiles', path: 'assets/missions/m04/scaffold_tiles.png', frameWidth: 64, frameHeight: 64, frames: 4 },
  { key: 'm04_crane_base', path: 'assets/missions/m04/crane_base.png' },
  { key: 'm04_crane_arm', path: 'assets/missions/m04/crane_arm.png' },
  { key: 'm04_crane_hook', path: 'assets/missions/m04/crane_hook.png' },
  { key: 'm04_suspended_platform', path: 'assets/missions/m04/suspended_platform.png' },
  { key: 'm04_construction_lift', path: 'assets/missions/m04/construction_lift.png' },
  { key: 'm04_steel_load', path: 'assets/missions/m04/steel_load.png' },
  { key: 'm04_debris_pack', path: 'assets/missions/m04/debris_pack.png', frameWidth: 32, frameHeight: 32, frames: 4 },
  { key: 'm04_collapse_platform', path: 'assets/missions/m04/collapse_platform.png', frameWidth: 64, frameHeight: 48, frames: 8 },
  { key: 'm04_dust_effect', path: 'assets/missions/m04/dust_effect.png', frameWidth: 32, frameHeight: 32, frames: 8 },
  { key: 'm04_construction_props', path: 'assets/missions/m04/construction_props.png', frameWidth: 48, frameHeight: 48, frames: 6 },
] as const;

export const MISSION_05_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm05_sky', path: 'assets/missions/m05/sky.png' },
  { key: 'm05_bg_far', path: 'assets/missions/m05/bg_far.png' },
  { key: 'm05_bg_mid', path: 'assets/missions/m05/bg_mid.png' },
  { key: 'm05_cloud_layer', path: 'assets/missions/m05/cloud_layer.png' },
  { key: 'm05_tower_wall', path: 'assets/missions/m05/tower_wall.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm05_tower_glass', path: 'assets/missions/m05/tower_glass.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm05_tower_corners', path: 'assets/missions/m05/tower_corners.png', frameWidth: 64, frameHeight: 64, frames: 4 },
  { key: 'm05_climbing_ledges', path: 'assets/missions/m05/climbing_ledges.png', frameWidth: 64, frameHeight: 32, frames: 4 },
  { key: 'm05_window_cleaner', path: 'assets/missions/m05/window_cleaner.png' },
  { key: 'm05_elevator_platform', path: 'assets/missions/m05/elevator_platform.png' },
  { key: 'm05_retractable_platform', path: 'assets/missions/m05/retractable_platform.png', frameWidth: 64, frameHeight: 32, frames: 6 },
  { key: 'm05_cracked_ledge', path: 'assets/missions/m05/cracked_ledge.png', frameWidth: 64, frameHeight: 32, frames: 6 },
  { key: 'm05_falling_panel', path: 'assets/missions/m05/falling_panel.png', frameWidth: 32, frameHeight: 32, frames: 4 },
  { key: 'm05_ventilation_pack', path: 'assets/missions/m05/ventilation_pack.png', frameWidth: 48, frameHeight: 48, frames: 4 },
  { key: 'm05_tower_crown', path: 'assets/missions/m05/tower_crown.png' },
  { key: 'm05_finish_beacon', path: 'assets/missions/m05/finish_beacon.png' },
] as const;

export const MISSION_06_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm06_sky', path: 'assets/missions/m06/sky.png' },
  { key: 'm06_moon', path: 'assets/missions/m06/moon.png' },
  { key: 'm06_bg_far', path: 'assets/missions/m06/bg_far.png' },
  { key: 'm06_bg_mid', path: 'assets/missions/m06/bg_mid.png' },
  { key: 'm06_bg_near', path: 'assets/missions/m06/bg_near.png' },
  { key: 'm06_dark_brick_tiles', path: 'assets/missions/m06/dark_brick_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm06_neon_glass_tiles', path: 'assets/missions/m06/neon_glass_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm06_neon_signs', path: 'assets/missions/m06/neon_signs.png', frameWidth: 64, frameHeight: 48, frames: 4 },
  { key: 'm06_security_camera', path: 'assets/missions/m06/security_camera.png', frameWidth: 64, frameHeight: 48, frames: 2 },
  { key: 'm06_searchlight', path: 'assets/missions/m06/searchlight.png', frameWidth: 64, frameHeight: 64, frames: 2 },
  { key: 'm06_laser_emitter', path: 'assets/missions/m06/laser_emitter.png' },
  { key: 'm06_alarm_unit', path: 'assets/missions/m06/alarm_unit.png', frameWidth: 32, frameHeight: 32, frames: 4 },
  { key: 'm06_patrol_drone', path: 'assets/missions/m06/patrol_drone.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm06_security_gate', path: 'assets/missions/m06/security_gate.png', frameWidth: 64, frameHeight: 96, frames: 2 },
  { key: 'm06_stealth_props', path: 'assets/missions/m06/stealth_props.png', frameWidth: 48, frameHeight: 48, frames: 6 },
  { key: 'm06_detection_effect', path: 'assets/missions/m06/detection_effect.png', frameWidth: 32, frameHeight: 32, frames: 2 },
] as const;

export const MISSION_CONFIGS: Record<number, MissionVisualConfig> = {
  2: {
    levelId: 2,
    previewKey: 'm02_preview',
    previewPath: 'assets/missions/m02/preview.png',
    assets: MISSION_02_ASSETS,
  },
  3: {
    levelId: 3,
    previewKey: 'm03_preview',
    previewPath: 'assets/missions/m03/preview.png',
    assets: MISSION_03_ASSETS,
  },
  4: {
    levelId: 4,
    previewKey: 'm04_preview',
    previewPath: 'assets/missions/m04/preview.png',
    assets: MISSION_04_ASSETS,
  },
  5: {
    levelId: 5,
    previewKey: 'm05_preview',
    previewPath: 'assets/missions/m05/preview.png',
    assets: MISSION_05_ASSETS,
  },
  6: {
    levelId: 6,
    previewKey: 'm06_preview',
    previewPath: 'assets/missions/m06/preview.png',
    assets: MISSION_06_ASSETS,
  },
};

export function getMissionConfig(levelId: number): MissionVisualConfig | undefined {
  return MISSION_CONFIGS[levelId];
}
