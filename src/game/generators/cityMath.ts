import { PHYSICS } from '../config/gameConfig';

export type BuildingBlueprintKind =
  | 'apartment'
  | 'skyscraper'
  | 'commercial'
  | 'sandstone'
  | 'warehouse'
  | 'construction'
  | 'tiled';

export interface BuildingPlan {
  id: number;
  kind: BuildingBlueprintKind;
  x: number;
  roofY: number;
  width: number;
  height: number;
  gapBefore: number;
  hasBridge: boolean;
  /** Y coordinates of extra horizontal platforms (e.g. construction slabs). */
  extraPlatformYs: number[];
}

export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates reachable building placements where every canyon either fits a jump,
 * includes a mid-gap construction/concrete platform, or supplies an elevated
 * skyscraper anchor within PHYSICS.webMaxRange.
 */
export function planNextBuilding(
  id: number,
  prevXEnd: number,
  prevRoofY: number,
  difficulty: number,
  gapScale: number,
  rng: () => number,
): BuildingPlan {
  const kinds: BuildingBlueprintKind[] = [
    'apartment',
    'tiled',
    'commercial',
    'skyscraper',
    'sandstone',
    'warehouse',
    'construction',
    'tiled',
  ];
  const kind = id === 1 ? 'commercial' : kinds[Math.floor(rng() * kinds.length)];

  let width = 256;
  let height = 512;
  if (kind === 'apartment') {
    width = 256;
    height = 512;
  } else if (kind === 'skyscraper') {
    width = 192;
    height = 768;
  } else if (kind === 'commercial') {
    width = 384;
    height = 384;
  } else if (kind === 'sandstone') {
    width = 256;
    height = 640;
  } else if (kind === 'warehouse') {
    width = 384;
    height = 320;
  } else if (kind === 'construction') {
    width = 256;
    height = 512;
  } else {
    // Tiled modular building: 3..5 window columns (192..320px wide)
    const cols = 3 + Math.floor(rng() * 3);
    width = cols * 64;
    height = (6 + Math.floor(rng() * 5)) * 64;
  }

  // Clamp gap so every crossing is always reachable via jump or web-swing
  const minGap = id <= 2 ? 64 : 84;
  const maxGap = Math.min(PHYSICS.webMaxRange - 55, (150 + difficulty * 95) * gapScale);
  const gapBefore = id === 1 ? 0 : Math.round(minGap + rng() * Math.max(24, maxGap - minGap));

  // Roof elevation stays in playable vertical band [260..540] with bounded delta
  const deltaY = Math.round((rng() - 0.5) * 140);
  const rawRoofY = id === 1 ? 450 : prevRoofY + deltaY;
  const roofY = Math.max(255, Math.min(540, rawRoofY));

  const extraPlatformYs: number[] = [];
  if (kind === 'construction') {
    extraPlatformYs.push(roofY + 128, roofY + 256, roofY + 384);
  }

  // Add suspended platform catwalk on very wide gaps early on
  const hasBridge = gapBefore > 190 && (difficulty < 0.35 || rng() < 0.35);

  return {
    id,
    kind,
    x: prevXEnd + gapBefore,
    roofY,
    width,
    height,
    gapBefore,
    hasBridge,
    extraPlatformYs,
  };
}
