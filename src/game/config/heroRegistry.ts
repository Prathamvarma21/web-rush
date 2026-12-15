export type HeroId =
  | 'crimson'
  | 'luffy'
  | 'yuji'
  | 'merry'
  | 'zenitsu'
  | 'naruto'
  | 'goku'
  | 'ironman'
  | 'hulk'
  | 'superman';

export type HeroRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';

export type HeroMovementType =
  | 'web_swing'
  | 'elastic_swing'
  | 'cursed_dash'
  | 'sky_sail'
  | 'lightning_dash'
  | 'chakra_dash'
  | 'ki_flight'
  | 'jet_flight'
  | 'super_jump'
  | 'super_flight';

export type HeroAnimAction =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'power'
  | 'attack'
  | 'special'
  | 'hurt'
  | 'defeat'
  | 'victory';

export interface HeroSheetSpec {
  action: HeroAnimAction;
  file: string;
  frames: number;
  frameRate: number;
  repeat: number;
}

export interface HeroDef {
  id: HeroId;
  name: string;
  description: string;
  rarity: HeroRarity;
  rarityColor: number;
  unlockCost: number;
  movementType: HeroMovementType;
  maxSpeed: number;
  acceleration: number;
  jumpForce: number;
  maxHealth: number;
  attackDamage: number;
  energyMax: number;
  energyRegen: number;
  specialCooldownMs: number;
  bodyWidth: number;
  bodyHeight: number;
  frameW: number;
  frameH: number;
  visualScale: number;
  stats: {
    speed: number;
    attack: number;
    mobility: number;
    durability: number;
  };
  particleColor: number;
  accentColor: number;
  abilityName: string;
  attackName: string;
  specialName: string;
  sfx: {
    ability: 'shoot' | 'jump' | 'land' | 'coin';
    attack: 'shoot' | 'jump' | 'hurt' | 'land';
    special: 'win' | 'attach' | 'jump' | 'land' | 'hurt';
  };
}

export const HERO_SHEET_SPECS: readonly HeroSheetSpec[] = [
  { action: 'idle', file: 'idle.png', frames: 6, frameRate: 7, repeat: -1 },
  { action: 'run', file: 'run.png', frames: 8, frameRate: 13, repeat: -1 },
  { action: 'jump', file: 'jump.png', frames: 6, frameRate: 10, repeat: 0 },
  { action: 'fall', file: 'fall.png', frames: 4, frameRate: 8, repeat: -1 },
  { action: 'power', file: 'power.png', frames: 8, frameRate: 12, repeat: -1 },
  { action: 'attack', file: 'attack.png', frames: 8, frameRate: 16, repeat: 0 },
  { action: 'special', file: 'special.png', frames: 6, frameRate: 12, repeat: 0 },
  { action: 'hurt', file: 'hurt.png', frames: 4, frameRate: 12, repeat: 0 },
  { action: 'defeat', file: 'defeat.png', frames: 6, frameRate: 8, repeat: 0 },
  { action: 'victory', file: 'victory.png', frames: 6, frameRate: 9, repeat: -1 },
] as const;

export const EFFECT_TEXTURES = [
  'fx_luffy_arm',
  'fx_cursed_flash',
  'fx_cannonball',
  'fx_lightning_bolt',
  'fx_rasengan',
  'fx_ki_blast',
  'fx_kamehameha',
  'fx_repulsor',
  'fx_unibeam',
  'fx_shockwave',
  'fx_heat_vision',
  'fx_shield_bubble',
] as const;

export const HEROES: readonly HeroDef[] = [
  {
    id: 'crimson',
    name: 'CRIMSON RUSH',
    description: 'Web-swinging city protector with wall climb and web boost.',
    rarity: 'COMMON',
    rarityColor: 0x9ae8f6,
    unlockCost: 0,
    movementType: 'web_swing',
    maxSpeed: 5.5,
    acceleration: 0.55,
    jumpForce: 10.6,
    maxHealth: 100,
    attackDamage: 25,
    energyMax: 100,
    energyRegen: 22,
    specialCooldownMs: 4500,
    bodyWidth: 20,
    bodyHeight: 36,
    frameW: 64,
    frameH: 64,
    visualScale: 1.0,
    stats: { speed: 7, attack: 6, mobility: 9, durability: 6 },
    particleColor: 0xe43b43,
    accentColor: 0x56d9f5,
    abilityName: 'WEB SWING',
    attackName: 'WEB STRIKE',
    specialName: 'WEB BOOST',
    sfx: { ability: 'shoot', attack: 'shoot', special: 'attach' },
  },
  {
    id: 'luffy',
    name: 'GEAR 5 LUFFY',
    description: 'Elastic arm swinging, rubber bounce and giant punch.',
    rarity: 'RARE',
    rarityColor: 0x56d9f5,
    unlockCost: 500,
    movementType: 'elastic_swing',
    maxSpeed: 5.8,
    acceleration: 0.6,
    jumpForce: 11.2,
    maxHealth: 115,
    attackDamage: 34,
    energyMax: 100,
    energyRegen: 24,
    specialCooldownMs: 5000,
    bodyWidth: 20,
    bodyHeight: 36,
    frameW: 64,
    frameH: 64,
    visualScale: 1.0,
    stats: { speed: 8, attack: 8, mobility: 9, durability: 8 },
    particleColor: 0xf6f8ff,
    accentColor: 0x9a58d8,
    abilityName: 'RUBBER ARM',
    attackName: 'GIANT PUNCH',
    specialName: 'RUBBER BOUNCE',
    sfx: { ability: 'shoot', attack: 'land', special: 'jump' },
  },
  {
    id: 'yuji',
    name: 'YUJI ITADORI',
    description: 'Cursed-energy dash, 3-hit melee combo and Black Flash.',
    rarity: 'RARE',
    rarityColor: 0x56d9f5,
    unlockCost: 750,
    movementType: 'cursed_dash',
    maxSpeed: 6.2,
    acceleration: 0.65,
    jumpForce: 10.8,
    maxHealth: 110,
    attackDamage: 36,
    energyMax: 100,
    energyRegen: 26,
    specialCooldownMs: 5500,
    bodyWidth: 20,
    bodyHeight: 36,
    frameW: 64,
    frameH: 64,
    visualScale: 1.0,
    stats: { speed: 8, attack: 9, mobility: 8, durability: 7 },
    particleColor: 0x38e8ff,
    accentColor: 0xff2e4c,
    abilityName: 'CURSED DASH',
    attackName: 'DIVERGENT FIST',
    specialName: 'BLACK FLASH',
    sfx: { ability: 'jump', attack: 'land', special: 'hurt' },
  },
  {
    id: 'merry',
    name: 'GOING MERRY',
    description: 'Sky sailing pirate ship with wind propulsion and cannons.',
    rarity: 'EPIC',
    rarityColor: 0xc084fc,
    unlockCost: 1000,
    movementType: 'sky_sail',
    maxSpeed: 5.9,
    acceleration: 0.48,
    jumpForce: 9.8,
    maxHealth: 130,
    attackDamage: 32,
    energyMax: 100,
    energyRegen: 25,
    specialCooldownMs: 6000,
    bodyWidth: 38,
    bodyHeight: 32,
    frameW: 80,
    frameH: 64,
    visualScale: 0.95,
    stats: { speed: 7, attack: 8, mobility: 8, durability: 9 },
    particleColor: 0xffffff,
    accentColor: 0x4ae0ff,
    abilityName: 'SKY SAIL',
    attackName: 'CANNON BARRAGE',
    specialName: 'WIND SHIELD',
    sfx: { ability: 'jump', attack: 'land', special: 'attach' },
  },
  {
    id: 'zenitsu',
    name: 'ZENITSU',
    description: 'Lightning dash with yellow afterimages and thunder slash.',
    rarity: 'EPIC',
    rarityColor: 0xc084fc,
    unlockCost: 1250,
    movementType: 'lightning_dash',
    maxSpeed: 6.8,
    acceleration: 0.72,
    jumpForce: 11.0,
    maxHealth: 95,
    attackDamage: 38,
    energyMax: 100,
    energyRegen: 28,
    specialCooldownMs: 5000,
    bodyWidth: 20,
    bodyHeight: 36,
    frameW: 64,
    frameH: 64,
    visualScale: 1.0,
    stats: { speed: 10, attack: 9, mobility: 9, durability: 5 },
    particleColor: 0xffe448,
    accentColor: 0xff9c24,
    abilityName: 'THUNDER DASH',
    attackName: 'THUNDER SLASH',
    specialName: 'GODSPEED',
    sfx: { ability: 'shoot', attack: 'shoot', special: 'jump' },
  },
  {
    id: 'naruto',
    name: 'NARUTO',
    description: 'Chakra wall run, double jump, Rasengan and shadow clones.',
    rarity: 'EPIC',
    rarityColor: 0xc084fc,
    unlockCost: 1500,
    movementType: 'chakra_dash',
    maxSpeed: 6.3,
    acceleration: 0.65,
    jumpForce: 11.4,
    maxHealth: 110,
    attackDamage: 35,
    energyMax: 100,
    energyRegen: 26,
    specialCooldownMs: 6000,
    bodyWidth: 20,
    bodyHeight: 36,
    frameW: 64,
    frameH: 64,
    visualScale: 1.0,
    stats: { speed: 9, attack: 8, mobility: 9, durability: 7 },
    particleColor: 0x56d9f5,
    accentColor: 0xff781e,
    abilityName: 'CHAKRA DASH',
    attackName: 'RASENGAN',
    specialName: 'SHADOW CLONES',
    sfx: { ability: 'jump', attack: 'shoot', special: 'win' },
  },
  {
    id: 'goku',
    name: 'GOKU',
    description: 'Energy-limited ki flight, ki blasts, Kamehameha & SSJ.',
    rarity: 'LEGENDARY',
    rarityColor: 0xffd044,
    unlockCost: 2000,
    movementType: 'ki_flight',
    maxSpeed: 6.6,
    acceleration: 0.68,
    jumpForce: 11.2,
    maxHealth: 125,
    attackDamage: 40,
    energyMax: 110,
    energyRegen: 24,
    specialCooldownMs: 7000,
    bodyWidth: 20,
    bodyHeight: 36,
    frameW: 64,
    frameH: 64,
    visualScale: 1.0,
    stats: { speed: 9, attack: 10, mobility: 9, durability: 8 },
    particleColor: 0xffe848,
    accentColor: 0x56d9f5,
    abilityName: 'KI FLIGHT',
    attackName: 'KI BLAST',
    specialName: 'KAMEHAMEHA',
    sfx: { ability: 'jump', attack: 'shoot', special: 'win' },
  },
  {
    id: 'ironman',
    name: 'IRON MAN',
    description: 'Jet propulsion, hovering, repulsor blasts and Unibeam.',
    rarity: 'LEGENDARY',
    rarityColor: 0xffd044,
    unlockCost: 2500,
    movementType: 'jet_flight',
    maxSpeed: 6.5,
    acceleration: 0.65,
    jumpForce: 10.6,
    maxHealth: 120,
    attackDamage: 38,
    energyMax: 110,
    energyRegen: 25,
    specialCooldownMs: 6500,
    bodyWidth: 20,
    bodyHeight: 36,
    frameW: 64,
    frameH: 64,
    visualScale: 1.0,
    stats: { speed: 9, attack: 9, mobility: 10, durability: 8 },
    particleColor: 0x78f8ff,
    accentColor: 0xd8242c,
    abilityName: 'JET THRUST',
    attackName: 'REPULSOR',
    specialName: 'UNIBEAM',
    sfx: { ability: 'jump', attack: 'shoot', special: 'win' },
  },
  {
    id: 'hulk',
    name: 'HULK',
    description: '1.3x size, charged super leaps, ground smash & rage mode.',
    rarity: 'LEGENDARY',
    rarityColor: 0xffd044,
    unlockCost: 3000,
    movementType: 'super_jump',
    maxSpeed: 5.4,
    acceleration: 0.52,
    jumpForce: 13.4,
    maxHealth: 160,
    attackDamage: 50,
    energyMax: 100,
    energyRegen: 20,
    specialCooldownMs: 7000,
    bodyWidth: 28,
    bodyHeight: 46,
    frameW: 84,
    frameH: 84,
    visualScale: 1.0,
    stats: { speed: 6, attack: 10, mobility: 7, durability: 10 },
    particleColor: 0x52e05c,
    accentColor: 0x7c38a8,
    abilityName: 'SUPER LEAP',
    attackName: 'GROUND SMASH',
    specialName: 'RAGE MODE',
    sfx: { ability: 'jump', attack: 'land', special: 'hurt' },
  },
  {
    id: 'superman',
    name: 'SUPERMAN',
    description: 'Directional flight, heat vision, supersonic dash & shield.',
    rarity: 'MYTHIC',
    rarityColor: 0xff5a6a,
    unlockCost: 5000,
    movementType: 'super_flight',
    maxSpeed: 7.0,
    acceleration: 0.72,
    jumpForce: 11.5,
    maxHealth: 150,
    attackDamage: 46,
    energyMax: 120,
    energyRegen: 28,
    specialCooldownMs: 7500,
    bodyWidth: 20,
    bodyHeight: 36,
    frameW: 64,
    frameH: 64,
    visualScale: 1.0,
    stats: { speed: 10, attack: 10, mobility: 10, durability: 10 },
    particleColor: 0xff4848,
    accentColor: 0x58c8ff,
    abilityName: 'SUPER FLIGHT',
    attackName: 'HEAT VISION',
    specialName: 'INVULNERABLE',
    sfx: { ability: 'jump', attack: 'shoot', special: 'win' },
  },
];

export const DEFAULT_HERO: HeroId = 'crimson';

export function getHeroDef(id: string): HeroDef {
  return HEROES.find((h) => h.id === id) ?? HEROES[0];
}
