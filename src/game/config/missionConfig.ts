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

export const MISSION_07_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm07_sky', path: 'assets/missions/m07/sky.png' },
  { key: 'm07_bg_far', path: 'assets/missions/m07/bg_far.png' },
  { key: 'm07_bg_mid', path: 'assets/missions/m07/bg_mid.png' },
  { key: 'm07_bg_near', path: 'assets/missions/m07/bg_near.png' },
  { key: 'm07_interior_bg', path: 'assets/missions/m07/interior_bg.png' },
  { key: 'm07_factory_wall_tiles', path: 'assets/missions/m07/factory_wall_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm07_factory_platform_tiles', path: 'assets/missions/m07/factory_platform_tiles.png', frameWidth: 64, frameHeight: 32, frames: 4 },
  { key: 'm07_pipe_tiles', path: 'assets/missions/m07/pipe_tiles.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm07_conveyor_belt', path: 'assets/missions/m07/conveyor_belt.png', frameWidth: 64, frameHeight: 32, frames: 4 },
  { key: 'm07_mechanical_press', path: 'assets/missions/m07/mechanical_press.png', frameWidth: 64, frameHeight: 96, frames: 2 },
  { key: 'm07_rotating_fan', path: 'assets/missions/m07/rotating_fan.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm07_steam_vent', path: 'assets/missions/m07/steam_vent.png' },
  { key: 'm07_steam_burst', path: 'assets/missions/m07/steam_burst.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm07_industrial_robot', path: 'assets/missions/m07/industrial_robot.png' },
  { key: 'm07_robot_walk', path: 'assets/missions/m07/robot_walk.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm07_electric_spark', path: 'assets/missions/m07/electric_spark.png', frameWidth: 48, frameHeight: 48, frames: 6 },
  { key: 'm07_hazard_liquid', path: 'assets/missions/m07/hazard_liquid.png', frameWidth: 64, frameHeight: 32, frames: 4 },
  { key: 'm07_factory_door', path: 'assets/missions/m07/factory_door.png', frameWidth: 64, frameHeight: 96, frames: 2 },
  { key: 'm07_industrial_props', path: 'assets/missions/m07/industrial_props.png', frameWidth: 48, frameHeight: 48, frames: 6 },
  { key: 'm07_smoke', path: 'assets/missions/m07/smoke.png', frameWidth: 32, frameHeight: 32, frames: 8 },
] as const;

export const MISSION_08_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm08_sky', path: 'assets/missions/m08/sky.png' },
  { key: 'm08_storm_cloud_far', path: 'assets/missions/m08/storm_cloud_far.png' },
  { key: 'm08_storm_cloud_near', path: 'assets/missions/m08/storm_cloud_near.png' },
  { key: 'm08_bg_far', path: 'assets/missions/m08/bg_far.png' },
  { key: 'm08_bg_mid', path: 'assets/missions/m08/bg_mid.png' },
  { key: 'm08_bg_near', path: 'assets/missions/m08/bg_near.png' },
  { key: 'm08_wet_brick_tiles', path: 'assets/missions/m08/wet_brick_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm08_wet_glass_tiles', path: 'assets/missions/m08/wet_glass_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm08_rooftop_damage', path: 'assets/missions/m08/rooftop_damage.png', frameWidth: 64, frameHeight: 48, frames: 4 },
  { key: 'm08_rain_overlay', path: 'assets/missions/m08/rain_overlay.png' },
  { key: 'm08_lightning', path: 'assets/missions/m08/lightning.png', frameWidth: 64, frameHeight: 128, frames: 6 },
  { key: 'm08_water_splash', path: 'assets/missions/m08/water_splash.png', frameWidth: 32, frameHeight: 32, frames: 6 },
  { key: 'm08_wind_streaks', path: 'assets/missions/m08/wind_streaks.png' },
  { key: 'm08_damaged_antenna', path: 'assets/missions/m08/damaged_antenna.png' },
  { key: 'm08_swinging_cable', path: 'assets/missions/m08/swinging_cable.png' },
  { key: 'm08_electrical_box', path: 'assets/missions/m08/electrical_box.png' },
  { key: 'm08_electrical_sparks', path: 'assets/missions/m08/electrical_sparks.png', frameWidth: 48, frameHeight: 48, frames: 8 },
  { key: 'm08_warning_marker', path: 'assets/missions/m08/warning_marker.png', frameWidth: 32, frameHeight: 32, frames: 2 },
  { key: 'm08_rooftop_puddle', path: 'assets/missions/m08/rooftop_puddle.png' },
] as const;

export const MISSION_09_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm09_sky', path: 'assets/missions/m09/sky.png' },
  { key: 'm09_bg_far', path: 'assets/missions/m09/bg_far.png' },
  { key: 'm09_bg_mid', path: 'assets/missions/m09/bg_mid.png' },
  { key: 'm09_bg_near', path: 'assets/missions/m09/bg_near.png' },
  { key: 'm09_damaged_brick_tiles', path: 'assets/missions/m09/damaged_brick_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm09_damaged_concrete_tiles', path: 'assets/missions/m09/damaged_concrete_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm09_exposed_steel_tiles', path: 'assets/missions/m09/exposed_steel_tiles.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm09_collapse_platform', path: 'assets/missions/m09/collapse_platform.png', frameWidth: 64, frameHeight: 48, frames: 8 },
  { key: 'm09_falling_debris', path: 'assets/missions/m09/falling_debris.png', frameWidth: 32, frameHeight: 32, frames: 4 },
  { key: 'm09_debris_rotation', path: 'assets/missions/m09/debris_rotation.png', frameWidth: 32, frameHeight: 32, frames: 6 },
  { key: 'm09_broken_bridge', path: 'assets/missions/m09/broken_bridge.png', frameWidth: 64, frameHeight: 48, frames: 4 },
  { key: 'm09_hanging_beam', path: 'assets/missions/m09/hanging_beam.png' },
  { key: 'm09_damaged_drone', path: 'assets/missions/m09/damaged_drone.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm09_dust_burst', path: 'assets/missions/m09/dust_burst.png', frameWidth: 32, frameHeight: 32, frames: 8 },
  { key: 'm09_smoke_loop', path: 'assets/missions/m09/smoke_loop.png', frameWidth: 32, frameHeight: 32, frames: 8 },
  { key: 'm09_emergency_light', path: 'assets/missions/m09/emergency_light.png', frameWidth: 32, frameHeight: 32, frames: 4 },
  { key: 'm09_foreground_dust', path: 'assets/missions/m09/foreground_dust.png' },
  { key: 'm09_escape_checkpoint', path: 'assets/missions/m09/escape_checkpoint.png' },
] as const;

export const MISSION_10_ASSETS: readonly MissionTextureSpec[] = [
  { key: 'm10_sky', path: 'assets/missions/m10/sky.png' },
  { key: 'm10_bg_far', path: 'assets/missions/m10/bg_far.png' },
  { key: 'm10_bg_mid', path: 'assets/missions/m10/bg_mid.png' },
  { key: 'm10_bg_near', path: 'assets/missions/m10/bg_near.png' },
  { key: 'm10_fortress_tiles', path: 'assets/missions/m10/fortress_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm10_laboratory_bg', path: 'assets/missions/m10/laboratory_bg.png' },
  { key: 'm10_laboratory_tiles', path: 'assets/missions/m10/laboratory_tiles.png', frameWidth: 64, frameHeight: 64, frames: 8 },
  { key: 'm10_energy_platform', path: 'assets/missions/m10/energy_platform.png' },
  { key: 'm10_laser_emitter', path: 'assets/missions/m10/laser_emitter.png', frameWidth: 64, frameHeight: 48, frames: 2 },
  { key: 'm10_shield_generator', path: 'assets/missions/m10/shield_generator.png' },
  { key: 'm10_energy_core', path: 'assets/missions/m10/energy_core.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm10_turret', path: 'assets/missions/m10/turret.png', frameWidth: 64, frameHeight: 48, frames: 2 },
  { key: 'm10_elite_drone', path: 'assets/missions/m10/elite_drone.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm10_mechanical_arm', path: 'assets/missions/m10/mechanical_arm.png', frameWidth: 64, frameHeight: 64, frames: 2 },
  { key: 'm10_security_door', path: 'assets/missions/m10/security_door.png', frameWidth: 64, frameHeight: 96, frames: 4 },
  { key: 'm10_boss_arena_floor', path: 'assets/missions/m10/boss_arena_floor.png', frameWidth: 64, frameHeight: 48, frames: 4 },
  { key: 'm10_boss_arena_platforms', path: 'assets/missions/m10/boss_arena_platforms.png', frameWidth: 64, frameHeight: 32, frames: 4 },
  { key: 'm10_boss_arena_bg', path: 'assets/missions/m10/boss_arena_bg.png' },
  { key: 'm10_energy_projectile', path: 'assets/missions/m10/energy_projectile.png' },
  { key: 'm10_shield_effect', path: 'assets/missions/m10/shield_effect.png', frameWidth: 64, frameHeight: 64, frames: 6 },
  { key: 'm10_victory_bg', path: 'assets/missions/m10/victory_bg.png' },
  { key: 'm10_boss_master', path: 'assets/missions/m10/boss_master.png' },
  { key: 'm10_boss_idle', path: 'assets/missions/m10/boss_idle.png', frameWidth: 128, frameHeight: 128, frames: 4 },
  { key: 'm10_boss_walk', path: 'assets/missions/m10/boss_walk.png', frameWidth: 128, frameHeight: 128, frames: 6 },
  { key: 'm10_boss_slam', path: 'assets/missions/m10/boss_slam.png', frameWidth: 128, frameHeight: 128, frames: 8 },
  { key: 'm10_boss_charge', path: 'assets/missions/m10/boss_charge.png', frameWidth: 128, frameHeight: 128, frames: 6 },
  { key: 'm10_boss_fire', path: 'assets/missions/m10/boss_fire.png', frameWidth: 128, frameHeight: 128, frames: 6 },
  { key: 'm10_boss_stunned', path: 'assets/missions/m10/boss_stunned.png', frameWidth: 128, frameHeight: 128, frames: 4 },
  { key: 'm10_boss_damage', path: 'assets/missions/m10/boss_damage.png', frameWidth: 128, frameHeight: 128, frames: 4 },
  { key: 'm10_boss_phase_two', path: 'assets/missions/m10/boss_phase_two.png', frameWidth: 128, frameHeight: 128, frames: 6 },
  { key: 'm10_boss_defeat', path: 'assets/missions/m10/boss_defeat.png', frameWidth: 128, frameHeight: 128, frames: 8 },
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
  7: {
    levelId: 7,
    previewKey: 'm07_preview',
    previewPath: 'assets/missions/m07/preview.png',
    assets: MISSION_07_ASSETS,
  },
  8: {
    levelId: 8,
    previewKey: 'm08_preview',
    previewPath: 'assets/missions/m08/preview.png',
    assets: MISSION_08_ASSETS,
  },
  9: {
    levelId: 9,
    previewKey: 'm09_preview',
    previewPath: 'assets/missions/m09/preview.png',
    assets: MISSION_09_ASSETS,
  },
  10: {
    levelId: 10,
    previewKey: 'm10_preview',
    previewPath: 'assets/missions/m10/preview.png',
    assets: MISSION_10_ASSETS,
  },
};

export function getMissionConfig(levelId: number): MissionVisualConfig | undefined {
  return MISSION_CONFIGS[levelId];
}
