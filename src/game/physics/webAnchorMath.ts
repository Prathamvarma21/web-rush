import { PHYSICS } from '../config/gameConfig';

export interface WebAnchor {
  x: number;
  y: number;
  buildingId: number;
}

/**
 * Pure directional scoring function for choosing a valid building web anchor.
 * Only considers anchors attached to real building structures above the hero
 * and within [webMinRange, webMaxRange]. Never attaches to empty sky.
 */
export function selectBestAnchor(
  playerX: number,
  playerY: number,
  facing: 1 | -1,
  vx: number,
  vy: number,
  candidates: readonly WebAnchor[],
  maxRange = PHYSICS.webMaxRange,
  minRange = PHYSICS.webMinRange,
): WebAnchor | null {
  const dirBias = Math.abs(vx) > 0.8 ? (vx > 0 ? 1 : -1) : facing;
  let best: WebAnchor | null = null;
  let bestScore = -Infinity;

  for (const a of candidates) {
    const dx = a.x - playerX;
    const dy = a.y - playerY;
    // Must be meaningfully above the hero (negative dy) to form a downward pendulum arc
    if (dy > -18) continue;

    const dist = Math.hypot(dx, dy);
    if (dist < minRange || dist > maxRange) continue;

    // Prefer anchors in front of movement/facing direction (avoid backward empty-air snaps)
    const forward = dx * dirBias;
    if (forward < -8 && vy < 4.5) continue;
    if (forward < -40) continue;

    // Ideal diagonal angle is ~35..70 degrees up-forward
    const angle = Math.atan2(-dy, Math.max(1, Math.abs(dx)));
    const angleScore = 1 - Math.abs(angle - 0.85) * 0.85;
    const distScore = 1 - Math.abs(dist - 155) / maxRange;
    const forwardBonus = forward > 20 ? 1.2 : forward >= 0 ? 0.6 : -0.6;
    // When falling fast, favour closer / higher rescue anchors
    const rescueBonus = vy > 3.5 && dist < 210 ? 0.35 : 0;

    const score = forwardBonus + angleScore * 1.1 + distScore * 0.7 + rescueBonus;
    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  }

  return best;
}

/**
 * Clamp and initialize a Matter rope length without teleporting the player.
 */
export function computeInitialRopeLength(
  playerX: number,
  playerY: number,
  anchorX: number,
  anchorY: number,
): number {
  const actual = Math.hypot(anchorX - playerX, anchorY - playerY);
  return Math.max(PHYSICS.webMinLength, Math.min(PHYSICS.webMaxLength, actual * 0.96));
}
