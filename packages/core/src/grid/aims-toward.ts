import { TargetingKind } from "../enums/targeting-kind";
import type { Position } from "../types/position";
import type { TargetingPattern } from "../types/targeting-pattern";

/**
 * The tiles worth aiming at from `from` to touch `target`. One shot is left out: a blast aimed further
 * away that a wall stops close enough to splash the target.
 */
export function aimsToward(
  targeting: TargetingPattern,
  from: Position,
  target: Position,
): Position[] {
  switch (targeting.kind) {
    case TargetingKind.Single:
    case TargetingKind.HitAndRun:
      return [target];
    case TargetingKind.Self:
    case TargetingKind.Cross:
    case TargetingKind.Zone:
      return [from];
    case TargetingKind.Line:
    case TargetingKind.Cone:
    case TargetingKind.Dash:
    case TargetingKind.Slash:
      return tilesAround(from, 1).slice(1);
    case TargetingKind.Blast:
      return tilesAround(target, targeting.radius);
    case TargetingKind.GroundTarget:
      return tilesAround(target, targeting.radius ?? 0);
    case TargetingKind.Teleport:
      return tilesAround(target, targeting.aoeRadius ?? 0);
  }
}

/** `center` first, then every tile within `radius` steps of it. */
function tilesAround(center: Position, radius: number): Position[] {
  const tiles = [center];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const distance = Math.abs(dx) + Math.abs(dy);
      if (distance > 0 && distance <= radius) {
        tiles.push({ x: center.x + dx, y: center.y + dy });
      }
    }
  }
  return tiles;
}
