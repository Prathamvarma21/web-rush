import { describe, expect, it } from 'vitest';
import { PHYSICS, STORY_LEVELS, TIME_ATTACK_ROUTES } from '../../src/game/config/gameConfig';
import { computeLogicalSize } from '../../src/game/config/viewport';
import { computeInitialRopeLength, selectBestAnchor, type WebAnchor } from '../../src/game/physics/webAnchorMath';
import { planNextBuilding, seededRng } from '../../src/game/generators/cityMath';

describe('Web-swinging anchor selection & rope physics math', () => {
  it('never attaches to empty sky when no anchors exist', () => {
    const chosen = selectBestAnchor(100, 300, 1, 3, 0, []);
    expect(chosen).toBeNull();
  });

  it('rejects anchors below the hero or beyond max web range', () => {
    const candidates: WebAnchor[] = [
      { x: 220, y: 310, buildingId: 1 }, // below player
      { x: 600, y: 120, buildingId: 2 }, // too far (>310)
      { x: 110, y: 295, buildingId: 3 }, // too close (<42)
    ];
    expect(selectBestAnchor(100, 300, 1, 2, 0, candidates)).toBeNull();
  });

  it('selects forward elevated building anchors and clamps rope length without teleporting', () => {
    const candidates: WebAnchor[] = [
      { x: 20, y: 180, buildingId: 1 }, // behind
      { x: 220, y: 160, buildingId: 2 }, // ideal forward diagonal
    ];
    const chosen = selectBestAnchor(100, 300, 1, 3.5, 1.0, candidates);
    expect(chosen?.buildingId).toBe(2);

    const len = computeInitialRopeLength(100, 300, chosen!.x, chosen!.y);
    expect(len).toBeGreaterThanOrEqual(PHYSICS.webMinLength);
    expect(len).toBeLessThanOrEqual(PHYSICS.webMaxLength);
  });
});

describe('Procedural city route reachability & mode definitions', () => {
  it('generates reachable gaps and valid heights across 50 consecutive buildings', () => {
    const rng = seededRng(2026);
    let xEnd = 0;
    let roofY = 450;
    for (let id = 1; id <= 50; id++) {
      const plan = planNextBuilding(id, xEnd, roofY, Math.min(1, id / 35), 1.15, rng);
      expect(plan.gapBefore).toBeLessThanOrEqual(PHYSICS.webMaxRange - 50);
      expect(plan.roofY).toBeGreaterThanOrEqual(250);
      expect(plan.roofY).toBeLessThanOrEqual(540);
      expect(plan.width).toBeGreaterThanOrEqual(192);
      xEnd = plan.x + plan.width;
      roofY = plan.roofY;
    }
  });

  it('defines all 10 named Story levels and 3 Time Attack routes', () => {
    expect(STORY_LEVELS).toHaveLength(10);
    expect(STORY_LEVELS[0].name).toBe('Rooftop Training');
    expect(STORY_LEVELS[9].name).toBe('City Guardian');
    expect(TIME_ATTACK_ROUTES).toHaveLength(3);
  });

  it('adapts logical portrait viewport height to tall Android screens without bars', () => {
    expect(computeLogicalSize(1080, 1920)).toEqual({ width: 360, height: 640 });
    expect(computeLogicalSize(1080, 2400)).toEqual({ width: 360, height: 800 });
    expect(computeLogicalSize(1280, 720)).toEqual({ width: 960, height: 540 });
    expect(computeLogicalSize(844, 390)).toEqual({ width: 952, height: 440 });
  });
});
