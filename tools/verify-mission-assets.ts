/**
 * Validates mission-specific pixel-art assets:
 * - File presence
 * - Exact expected dimensions
 * - Transparent backgrounds on sprites/props/tiles where required
 * - Sprite-sheet frame divisibility
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { decodePNG } from './lib/png';

interface ExpectedAsset {
  file: string;
  w: number;
  h: number;
  requireAlpha?: boolean;
  frameW?: number;
  frameH?: number;
}

const ROOT = resolve(import.meta.dirname, '..');

const EXPECTED_M02: ExpectedAsset[] = [
  { file: 'm02/concept_portrait.png', w: 1080, h: 1920 },
  { file: 'm02/preview.png', w: 1280, h: 720 },
  { file: 'm02/sky.png', w: 512, h: 1024 },
  { file: 'm02/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm02/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm02/bg_near.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm02/commercial_buildings.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm02/apartment_buildings.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm02/street_tiles.png', w: 192, h: 32, frameW: 32, frameH: 32 },
  { file: 'm02/taxi.png', w: 128, h: 64, requireAlpha: true },
  { file: 'm02/bus.png', w: 224, h: 80, requireAlpha: true },
  { file: 'm02/truck.png', w: 176, h: 80, requireAlpha: true },
  { file: 'm02/fire_escape.png', w: 256, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm02/billboard.png', w: 160, h: 96, requireAlpha: true },
  { file: 'm02/street_props.png', w: 288, h: 64, requireAlpha: true, frameW: 48, frameH: 64 },
  { file: 'm02/rooftop_enemy.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
];

const EXPECTED_M03: ExpectedAsset[] = [
  { file: 'm03/concept_portrait.png', w: 1080, h: 1920 },
  { file: 'm03/preview.png', w: 1280, h: 720 },
  { file: 'm03/sky.png', w: 512, h: 1024 },
  { file: 'm03/cloud_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm03/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm03/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm03/bg_near.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm03/glass_buildings.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm03/silver_buildings.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm03/helipad.png', w: 256, h: 64, requireAlpha: true },
  { file: 'm03/antenna_pack.png', w: 256, h: 96, requireAlpha: true, frameW: 64, frameH: 96 },
  { file: 'm03/drone_idle.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm03/drone_attack.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm03/drone_projectile.png', w: 32, h: 32, requireAlpha: true },
  { file: 'm03/wind_effect.png', w: 256, h: 32, requireAlpha: true, frameW: 64, frameH: 32 },
  { file: 'm03/rooftop_platforms.png', w: 256, h: 32, requireAlpha: true, frameW: 64, frameH: 32 },
  { file: 'm03/cloud_near.png', w: 512, h: 256, requireAlpha: true },
];

const EXPECTED_M04: ExpectedAsset[] = [
  { file: 'm04/concept_portrait.png', w: 1080, h: 1920 },
  { file: 'm04/preview.png', w: 1280, h: 720 },
  { file: 'm04/sky.png', w: 512, h: 1024 },
  { file: 'm04/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm04/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm04/bg_near.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm04/steel_tiles.png', w: 512, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm04/concrete_tiles.png', w: 512, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm04/scaffold_tiles.png', w: 256, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm04/crane_base.png', w: 64, h: 256, requireAlpha: true },
  { file: 'm04/crane_arm.png', w: 256, h: 64, requireAlpha: true },
  { file: 'm04/crane_hook.png', w: 48, h: 64, requireAlpha: true },
  { file: 'm04/suspended_platform.png', w: 128, h: 48, requireAlpha: true },
  { file: 'm04/construction_lift.png', w: 96, h: 96, requireAlpha: true },
  { file: 'm04/steel_load.png', w: 128, h: 48, requireAlpha: true },
  { file: 'm04/debris_pack.png', w: 128, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm04/collapse_platform.png', w: 512, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm04/dust_effect.png', w: 256, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm04/construction_props.png', w: 288, h: 48, requireAlpha: true, frameW: 48, frameH: 48 },
];

const EXPECTED_M05: ExpectedAsset[] = [
  { file: 'm05/concept_portrait.png', w: 1080, h: 1920 },
  { file: 'm05/preview.png', w: 1280, h: 720 },
  { file: 'm05/sky.png', w: 512, h: 1024 },
  { file: 'm05/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm05/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm05/cloud_layer.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm05/tower_wall.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm05/tower_glass.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm05/tower_corners.png', w: 256, h: 64, frameW: 64, frameH: 64 },
  { file: 'm05/climbing_ledges.png', w: 256, h: 32, requireAlpha: true, frameW: 64, frameH: 32 },
  { file: 'm05/window_cleaner.png', w: 128, h: 48, requireAlpha: true },
  { file: 'm05/elevator_platform.png', w: 96, h: 64, requireAlpha: true },
  { file: 'm05/retractable_platform.png', w: 384, h: 32, requireAlpha: true, frameW: 64, frameH: 32 },
  { file: 'm05/cracked_ledge.png', w: 384, h: 32, requireAlpha: true, frameW: 64, frameH: 32 },
  { file: 'm05/falling_panel.png', w: 128, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm05/ventilation_pack.png', w: 192, h: 48, requireAlpha: true, frameW: 48, frameH: 48 },
  { file: 'm05/tower_crown.png', w: 256, h: 128, requireAlpha: true },
  { file: 'm05/finish_beacon.png', w: 64, h: 64, requireAlpha: true },
];

const EXPECTED_M06: ExpectedAsset[] = [
  { file: 'm06/concept_portrait.png', w: 1080, h: 1920 },
  { file: 'm06/preview.png', w: 1280, h: 720 },
  { file: 'm06/sky.png', w: 512, h: 1024 },
  { file: 'm06/moon.png', w: 128, h: 128, requireAlpha: true },
  { file: 'm06/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm06/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm06/bg_near.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm06/dark_brick_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm06/neon_glass_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm06/neon_signs.png', w: 256, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm06/security_camera.png', w: 128, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm06/searchlight.png', w: 128, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm06/laser_emitter.png', w: 64, h: 48, requireAlpha: true },
  { file: 'm06/alarm_unit.png', w: 128, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm06/patrol_drone.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm06/security_gate.png', w: 128, h: 96, requireAlpha: true, frameW: 64, frameH: 96 },
  { file: 'm06/stealth_props.png', w: 288, h: 48, requireAlpha: true, frameW: 48, frameH: 48 },
  { file: 'm06/detection_effect.png', w: 64, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
];

const EXPECTED_M07: ExpectedAsset[] = [
  { file: 'm07/concept_exterior.png', w: 1080, h: 1920 },
  { file: 'm07/concept_interior.png', w: 1080, h: 1920 },
  { file: 'm07/preview.png', w: 1280, h: 720 },
  { file: 'm07/sky.png', w: 512, h: 1024 },
  { file: 'm07/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm07/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm07/bg_near.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm07/interior_bg.png', w: 512, h: 512 },
  { file: 'm07/factory_wall_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm07/factory_platform_tiles.png', w: 256, h: 32, requireAlpha: true, frameW: 64, frameH: 32 },
  { file: 'm07/pipe_tiles.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm07/conveyor_belt.png', w: 256, h: 32, requireAlpha: true, frameW: 64, frameH: 32 },
  { file: 'm07/mechanical_press.png', w: 128, h: 96, requireAlpha: true, frameW: 64, frameH: 96 },
  { file: 'm07/rotating_fan.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm07/steam_vent.png', w: 48, h: 48, requireAlpha: true },
  { file: 'm07/steam_burst.png', w: 512, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm07/industrial_robot.png', w: 64, h: 64, requireAlpha: true },
  { file: 'm07/robot_walk.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm07/electric_spark.png', w: 288, h: 48, requireAlpha: true, frameW: 48, frameH: 48 },
  { file: 'm07/hazard_liquid.png', w: 256, h: 32, frameW: 64, frameH: 32 },
  { file: 'm07/factory_door.png', w: 128, h: 96, requireAlpha: true, frameW: 64, frameH: 96 },
  { file: 'm07/industrial_props.png', w: 288, h: 48, requireAlpha: true, frameW: 48, frameH: 48 },
  { file: 'm07/smoke.png', w: 256, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
];

const EXPECTED_M08: ExpectedAsset[] = [
  { file: 'm08/concept_portrait.png', w: 1080, h: 1920 },
  { file: 'm08/preview.png', w: 1280, h: 720 },
  { file: 'm08/sky.png', w: 512, h: 1024 },
  { file: 'm08/storm_cloud_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm08/storm_cloud_near.png', w: 512, h: 256, requireAlpha: true },
  { file: 'm08/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm08/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm08/bg_near.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm08/wet_brick_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm08/wet_glass_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm08/rooftop_damage.png', w: 256, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm08/rain_overlay.png', w: 256, h: 256, requireAlpha: true },
  { file: 'm08/lightning.png', w: 384, h: 128, requireAlpha: true, frameW: 64, frameH: 128 },
  { file: 'm08/water_splash.png', w: 192, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm08/wind_streaks.png', w: 256, h: 32, requireAlpha: true },
  { file: 'm08/damaged_antenna.png', w: 64, h: 96, requireAlpha: true },
  { file: 'm08/swinging_cable.png', w: 48, h: 48, requireAlpha: true },
  { file: 'm08/electrical_box.png', w: 48, h: 48, requireAlpha: true },
  { file: 'm08/electrical_sparks.png', w: 384, h: 48, requireAlpha: true, frameW: 48, frameH: 48 },
  { file: 'm08/warning_marker.png', w: 64, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm08/rooftop_puddle.png', w: 64, h: 16, requireAlpha: true },
];

const EXPECTED_M09: ExpectedAsset[] = [
  { file: 'm09/concept_portrait.png', w: 1080, h: 1920 },
  { file: 'm09/preview.png', w: 1280, h: 720 },
  { file: 'm09/sky.png', w: 512, h: 1024 },
  { file: 'm09/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm09/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm09/bg_near.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm09/damaged_brick_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm09/damaged_concrete_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm09/exposed_steel_tiles.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm09/collapse_platform.png', w: 512, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm09/falling_debris.png', w: 128, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm09/debris_rotation.png', w: 192, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm09/broken_bridge.png', w: 256, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm09/hanging_beam.png', w: 128, h: 32, requireAlpha: true },
  { file: 'm09/damaged_drone.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm09/dust_burst.png', w: 256, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm09/smoke_loop.png', w: 256, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm09/emergency_light.png', w: 128, h: 32, requireAlpha: true, frameW: 32, frameH: 32 },
  { file: 'm09/foreground_dust.png', w: 256, h: 256, requireAlpha: true },
  { file: 'm09/escape_checkpoint.png', w: 128, h: 64, requireAlpha: true },
];

const EXPECTED_M10: ExpectedAsset[] = [
  { file: 'm10/concept_exterior.png', w: 1080, h: 1920 },
  { file: 'm10/concept_laboratory.png', w: 1080, h: 1920 },
  { file: 'm10/concept_boss_arena.png', w: 1080, h: 1920 },
  { file: 'm10/preview.png', w: 1280, h: 720 },
  { file: 'm10/sky.png', w: 512, h: 1024 },
  { file: 'm10/bg_far.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm10/bg_mid.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm10/bg_near.png', w: 512, h: 512, requireAlpha: true },
  { file: 'm10/fortress_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm10/laboratory_bg.png', w: 512, h: 512 },
  { file: 'm10/laboratory_tiles.png', w: 512, h: 64, frameW: 64, frameH: 64 },
  { file: 'm10/energy_platform.png', w: 128, h: 32, requireAlpha: true },
  { file: 'm10/laser_emitter.png', w: 128, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm10/shield_generator.png', w: 64, h: 64, requireAlpha: true },
  { file: 'm10/energy_core.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm10/turret.png', w: 128, h: 48, requireAlpha: true, frameW: 64, frameH: 48 },
  { file: 'm10/elite_drone.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm10/mechanical_arm.png', w: 128, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm10/security_door.png', w: 256, h: 96, requireAlpha: true, frameW: 64, frameH: 96 },
  { file: 'm10/boss_arena_floor.png', w: 256, h: 48, frameW: 64, frameH: 48 },
  { file: 'm10/boss_arena_platforms.png', w: 256, h: 32, requireAlpha: true, frameW: 64, frameH: 32 },
  { file: 'm10/boss_arena_bg.png', w: 512, h: 512 },
  { file: 'm10/energy_projectile.png', w: 32, h: 32, requireAlpha: true },
  { file: 'm10/shield_effect.png', w: 384, h: 64, requireAlpha: true, frameW: 64, frameH: 64 },
  { file: 'm10/victory_bg.png', w: 512, h: 512 },
  { file: 'm10/boss_master.png', w: 128, h: 128, requireAlpha: true },
  { file: 'm10/boss_idle.png', w: 512, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
  { file: 'm10/boss_walk.png', w: 768, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
  { file: 'm10/boss_slam.png', w: 1024, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
  { file: 'm10/boss_charge.png', w: 768, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
  { file: 'm10/boss_fire.png', w: 768, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
  { file: 'm10/boss_stunned.png', w: 512, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
  { file: 'm10/boss_damage.png', w: 512, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
  { file: 'm10/boss_phase_two.png', w: 768, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
  { file: 'm10/boss_defeat.png', w: 1024, h: 128, requireAlpha: true, frameW: 128, frameH: 128 },
];

const ALL_EXPECTED = [...EXPECTED_M02, ...EXPECTED_M03, ...EXPECTED_M04, ...EXPECTED_M05, ...EXPECTED_M06, ...EXPECTED_M07, ...EXPECTED_M08, ...EXPECTED_M09, ...EXPECTED_M10];

function hasTransparency(rgba: Uint8Array): boolean {
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] === 0) return true;
  }
  return false;
}

for (const item of ALL_EXPECTED) {
  const full = resolve(ROOT, 'public/assets/missions', item.file);
  if (!existsSync(full)) {
    throw new Error(`Missing mission asset: ${full}`);
  }
  const png = decodePNG(readFileSync(full));
  if (png.width !== item.w || png.height !== item.h) {
    throw new Error(`${item.file}: expected ${item.w}x${item.h}, got ${png.width}x${png.height}`);
  }
  if (item.frameW && png.width % item.frameW !== 0) {
    throw new Error(`${item.file}: width ${png.width} not divisible by frameW ${item.frameW}`);
  }
  if (item.frameH && png.height % item.frameH !== 0) {
    throw new Error(`${item.file}: height ${png.height} not divisible by frameH ${item.frameH}`);
  }
  if (item.requireAlpha && !hasTransparency(png.rgba)) {
    throw new Error(`${item.file}: expected transparent background pixels`);
  }
}

console.log(`Verified ${EXPECTED_M02.length} M02, ${EXPECTED_M03.length} M03, ${EXPECTED_M04.length} M04, ${EXPECTED_M05.length} M05, ${EXPECTED_M06.length} M06, ${EXPECTED_M07.length} M07, ${EXPECTED_M08.length} M08, ${EXPECTED_M09.length} M09, and ${EXPECTED_M10.length} M10 pixel-art assets.`);
