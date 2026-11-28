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
  description: string;
}

export const STORY_LEVELS: readonly StoryLevelDef[] = [
  { id: 1, name: 'Rooftop Training', theme: 'day', targetDistance: 250, hasEnemies: false, hasMovingHazards: false, gapScale: 0.75, enemyRate: 0, description: 'Master running, jumping and first web swings.' },
  { id: 2, name: 'Downtown Escape', theme: 'day', targetDistance: 350, hasEnemies: true, hasMovingHazards: false, gapScale: 0.85, enemyRate: 0.25, description: 'Cross wider gaps while dodging patrol bots.' },
  { id: 3, name: 'Skyline Chase', theme: 'sunset', targetDistance: 450, hasEnemies: true, hasMovingHazards: false, gapScale: 0.95, enemyRate: 0.35, description: 'Chain rooftop swings across golden skyscrapers.' },
  { id: 4, name: 'Construction Zone', theme: 'industrial', targetDistance: 520, hasEnemies: true, hasMovingHazards: true, gapScale: 1.0, enemyRate: 0.45, description: 'Climb unfinished steel towers and moving rigs.' },
  { id: 5, name: 'High Rise', theme: 'dawn', targetDistance: 620, hasEnemies: true, hasMovingHazards: true, gapScale: 1.08, enemyRate: 0.55, description: 'Scale towering facades high above the streets.' },
  { id: 6, name: 'Midnight City', theme: 'night', targetDistance: 720, hasEnemies: true, hasMovingHazards: true, gapScale: 1.12, enemyRate: 0.62, description: 'Swing beneath neon windows and drone searchlights.' },
  { id: 7, name: 'Industrial District', theme: 'industrial', targetDistance: 820, hasEnemies: true, hasMovingHazards: true, gapScale: 1.18, enemyRate: 0.68, description: 'Navigate factories, vents and heavy security.' },
  { id: 8, name: 'Stormy Skyline', theme: 'storm', targetDistance: 920, hasEnemies: true, hasMovingHazards: true, gapScale: 1.24, enemyRate: 0.75, description: 'Race across wet rooftops in fierce crosswinds.' },
  { id: 9, name: 'The Final Swing', theme: 'sunset', targetDistance: 1050, hasEnemies: true, hasMovingHazards: true, gapScale: 1.3, enemyRate: 0.85, description: 'Wide canyons demand pure web momentum.' },
  { id: 10, name: 'City Guardian', theme: 'night', targetDistance: 1200, hasEnemies: true, hasMovingHazards: true, gapScale: 1.36, enemyRate: 0.95, description: 'Conquer the skyline to earn the Golden Guardian suit.' },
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
