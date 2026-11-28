import type { ThemeId } from './themes';

export const GAME_W = 360;
export const GAME_H = 640;

export type GameMode = 'endless' | 'story' | 'timeattack';
export type ControlMode = 'buttons' | 'onetouch';
export type GraphicsQuality = 'high' | 'perf';

export const PHYSICS = {
  gravityY: 1.55,
  playerWidth: 20,
  playerHeight: 34,
  runAccel: 0.00185,
  airAccel: 0.0011,
  maxRunSpeed: 5.2,
  maxSwingSpeed: 12.2,
  jumpVel: -8.6,
  doubleJumpVel: -7.8,
  wallJumpX: 5.4,
  wallJumpY: -8.2,
  climbSpeed: 3.1,
  slideMaxVy: 2.3,
  webMinRange: 42,
  webMaxRange: 310,
  webMinLength: 52,
  webMaxLength: 245,
  webPumpForce: 0.00115,
  webReelSpeed: 1.6,
  groundYKill: 1120,
} as const;

export interface StoryLevelDef {
  id: number;
  name: string;
  theme: ThemeId;
  targetDistance: number; // meters
  hasEnemies: boolean;
  hasMovingHazards: boolean;
  gapScale: number;
  enemyRate: number;
  requiredRank: number;
  previewBuilding: string;
  previewEnemy?: string;
  description: string;
}

export const STORY_LEVELS: readonly StoryLevelDef[] = [
  { id: 1, name: 'Rooftop Training', theme: 'day', targetDistance: 250, hasEnemies: false, hasMovingHazards: false, gapScale: 0.75, enemyRate: 0, requiredRank: 0, previewBuilding: 'building_apartment', description: 'Master running, jumping and first web swings.' },
  { id: 2, name: 'Downtown Escape', theme: 'sunset', targetDistance: 450, hasEnemies: true, hasMovingHazards: true, gapScale: 0.88, enemyRate: 0.28, requiredRank: 400, previewBuilding: 'building_commercial', previewEnemy: 'enemy_robot', description: 'Cross commercial rooftops, street traffic & patrol bots.' },
  { id: 3, name: 'Skyline Chase', theme: 'day', targetDistance: 650, hasEnemies: true, hasMovingHazards: true, gapScale: 0.96, enemyRate: 0.36, requiredRank: 900, previewBuilding: 'building_skyscraper', previewEnemy: 'enemy_drone', description: 'Chain aerial swings high above cloud-ringed glass towers.' },
  { id: 4, name: 'Construction Zone', theme: 'industrial', targetDistance: 850, hasEnemies: true, hasMovingHazards: true, gapScale: 1.02, enemyRate: 0.45, requiredRank: 1600, previewBuilding: 'building_construction', previewEnemy: 'enemy_robot', description: 'Swing from moving cranes across unfinished steel rigs.' },
  { id: 5, name: 'High Rise', theme: 'dawn', targetDistance: 1000, hasEnemies: true, hasMovingHazards: true, gapScale: 1.08, enemyRate: 0.52, requiredRank: 2500, previewBuilding: 'building_sandstone', previewEnemy: 'enemy_winged', description: 'Climb 1000m up a luxury skyscraper into the sunset.' },
  { id: 6, name: 'Midnight City', theme: 'night', targetDistance: 1200, hasEnemies: true, hasMovingHazards: true, gapScale: 1.12, enemyRate: 0.6, requiredRank: 3600, previewBuilding: 'building_skyscraper', previewEnemy: 'enemy_drone', description: 'Evade sweeping searchlights and cameras in neon night.' },
  { id: 7, name: 'Industrial District', theme: 'industrial', targetDistance: 1400, hasEnemies: true, hasMovingHazards: true, gapScale: 1.18, enemyRate: 0.68, requiredRank: 5000, previewBuilding: 'building_warehouse', previewEnemy: 'enemy_robot', description: 'Cross factory rooftops, conveyors and steam presses.' },
  { id: 8, name: 'Stormy Skyline', theme: 'storm', targetDistance: 1600, hasEnemies: true, hasMovingHazards: true, gapScale: 1.24, enemyRate: 0.75, requiredRank: 6800, previewBuilding: 'building_commercial', previewEnemy: 'enemy_winged', description: 'Brave fierce crosswinds, rain and lightning strikes.' },
  { id: 9, name: 'The Final Swing', theme: 'sunset', targetDistance: 2000, hasEnemies: true, hasMovingHazards: true, gapScale: 1.3, enemyRate: 0.85, requiredRank: 9000, previewBuilding: 'building_skyscraper', previewEnemy: 'enemy_drone', description: 'Outrun the collapsing skyline across massive gaps.' },
  { id: 10, name: 'City Guardian', theme: 'night', targetDistance: 2200, hasEnemies: true, hasMovingHazards: true, gapScale: 1.36, enemyRate: 0.95, requiredRank: 12000, previewBuilding: 'building_apartment', previewEnemy: 'enemy_winged', description: 'Infiltrate the fortress and defeat the Giant Guardian.' },
] as const;

export interface TimeAttackRouteDef {
  id: string;
  name: string;
  theme: ThemeId;
  targetDistance: number;
  timeLimitSec: number;
  goldSec: number;
  silverSec: number;
}

export const TIME_ATTACK_ROUTES: readonly TimeAttackRouteDef[] = [
  { id: 'ta_sprint', name: 'Midtown Sprint', theme: 'day', targetDistance: 400, timeLimitSec: 65, goldSec: 34, silverSec: 46 },
  { id: 'ta_sunset', name: 'Sunset Expressway', theme: 'sunset', targetDistance: 600, timeLimitSec: 90, goldSec: 48, silverSec: 64 },
  { id: 'ta_midnight', name: 'Midnight Gauntlet', theme: 'night', targetDistance: 800, timeLimitSec: 115, goldSec: 62, silverSec: 84 },
] as const;

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'first_swing', title: 'First Web', description: 'Attach and swing from a building.' },
  { id: 'combo_5', title: 'Momentum Master', description: 'Reach a x5 swing combo without touching down.' },
  { id: 'coins_100', title: 'Street Collector', description: 'Collect 100 total coins.' },
  { id: 'story_5', title: 'Skyline Climber', description: 'Complete Story Level 5 (unlocks Frost).' },
  { id: 'story_10', title: 'City Guardian', description: 'Complete Story Level 10 (unlocks Golden Guardian).' },
  { id: 'endless_1000', title: 'Marathon Swinger', description: 'Reach 1000 m in Endless Mode (unlocks Shadow).' },
  { id: 'ta_gold', title: 'Speed Demon', description: 'Earn a Gold medal in Time Attack (unlocks Neon).' },
] as const;
