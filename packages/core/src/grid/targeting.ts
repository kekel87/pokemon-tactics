import {
  getHeightRangeBonus,
  heightBlocks,
  isMeleeBlockedByHeight,
  withinHeightReach,
} from "../battle/height-modifier";
import { PokemonType } from "../enums/pokemon-type";
import { TargetingKind } from "../enums/targeting-kind";
import { TerrainType } from "../enums/terrain-type";
import type { MoveFlags } from "../types/move-flags";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import type { RangeConfig } from "../types/range-config";
import type { TargetingPattern } from "../types/targeting-pattern";
import type { TraversalContext } from "../types/traversal-context";
import { directionFromTo, getPerpendicularOffsets, stepInDirection } from "../utils/direction";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { Grid } from "./Grid";
import { bresenhamLine, hasLineOfSight } from "./line-of-sight";
import { resolveGroundTarget } from "./resolve-ground-target";
import { resolveTeleport } from "./resolve-teleport";

export interface TargetingMoveContext {
  readonly type: PokemonType;
  readonly flags?: MoveFlags;
}

export interface DashResolution {
  /** The tile the dash strikes, or its last one. Empty when it can't even start. */
  readonly positions: Position[];
  /** Where the dasher ends up, `null` if it does not move. */
  readonly destination: Position | null;
  /** Height of the wall it crashes into, 0 for none. */
  readonly wallHeightDiff: number;
  /** The barrier tile that throws it back, `null` for none. */
  readonly barrierAt: Position | null;
  readonly strikesFoe: boolean;
}

interface LosGuard {
  readonly ignoresLoS: boolean;
  readonly grid: Grid;
}

function losAllows(
  guard: LosGuard,
  from: Position,
  to: Position,
  referenceHeight: number,
): boolean {
  if (guard.ignoresLoS) {
    return true;
  }
  return hasLineOfSight(guard.grid, from, to, referenceHeight);
}

function heightReachAllows(guard: LosGuard, originHeight: number, targetHeight: number): boolean {
  if (!guard.ignoresLoS) {
    return true;
  }
  return withinHeightReach(originHeight, targetHeight);
}

export function getTileHeight(grid: Grid, position: Position): number {
  return grid.getTile(position)?.height ?? 0;
}

function computeIgnoresLoS(
  pattern: TargetingPattern,
  moveContext: TargetingMoveContext | undefined,
): boolean {
  if (moveContext === undefined) {
    return true;
  }
  if (moveContext.flags?.sound === true) {
    return true;
  }
  if (pattern.kind === TargetingKind.Zone && moveContext.type === PokemonType.Ground) {
    return true;
  }
  if (pattern.kind === TargetingKind.Teleport) {
    return true;
  }
  if (pattern.kind === TargetingKind.GroundTarget) {
    return true;
  }
  return false;
}

export function resolveTargeting(
  targetingPattern: TargetingPattern,
  caster: PokemonInstance,
  targetPosition: Position,
  grid: Grid,
  traversalContext?: TraversalContext,
  moveContext?: TargetingMoveContext,
): Position[] {
  const traversal = traversalContext ?? { allyIds: new Set<string>(), canTraverseEnemies: false };
  const ignoresLoS = computeIgnoresLoS(targetingPattern, moveContext);
  const guard: LosGuard = { ignoresLoS, grid };

  switch (targetingPattern.kind) {
    case TargetingKind.Single:
      return resolveSingle(
        caster.position,
        targetPosition,
        targetingPattern.range.min,
        targetingPattern.range.max,
        grid,
        guard,
      );
    case TargetingKind.Self:
      return [caster.position];
    case TargetingKind.Cone:
      return resolveCone(caster.position, targetPosition, targetingPattern.range, grid, guard);
    case TargetingKind.Cross:
      return resolveCross(caster.position, targetingPattern.size, grid, guard);
    case TargetingKind.Line:
      return resolveLine(caster.position, targetPosition, targetingPattern.length, grid);
    case TargetingKind.Dash:
      return resolveDash(caster, targetPosition, targetingPattern.maxDistance, grid, traversal)
        .positions;
    case TargetingKind.Zone:
      return resolveZone(caster.position, targetingPattern.radius, grid, guard);
    case TargetingKind.Slash:
      return resolveSlash(caster.position, targetPosition, grid);
    case TargetingKind.Blast:
      return resolveBlast(
        caster.position,
        targetPosition,
        targetingPattern.range,
        targetingPattern.radius,
        grid,
        guard,
      );
    case TargetingKind.Teleport:
      return resolveTeleport(
        caster.position,
        targetPosition,
        targetingPattern.range.min,
        targetingPattern.range.max,
        grid,
        targetingPattern.aoeRadius,
      );
    case TargetingKind.HitAndRun:
      return resolveSingle(
        caster.position,
        targetPosition,
        targetingPattern.hitRange.min,
        targetingPattern.hitRange.max,
        grid,
        guard,
      );
    case TargetingKind.GroundTarget:
      return resolveGroundTarget(
        caster.position,
        targetPosition,
        targetingPattern.range.min,
        targetingPattern.range.max,
        grid,
        targetingPattern.radius,
      );
  }
}

export function resolveBlastEpicenter(
  origin: Position,
  target: Position,
  grid: Grid,
  moveContext: TargetingMoveContext,
): Position {
  const ignoresLoS = computeIgnoresLoS(
    { kind: TargetingKind.Blast, range: { min: 0, max: 0 }, radius: 0 },
    moveContext,
  );
  const guard: LosGuard = { ignoresLoS, grid };
  return computeBlastEpicenter(origin, target, grid, guard);
}

export function resolveBlastImpactTile(
  origin: Position,
  target: Position,
  grid: Grid,
  moveContext: TargetingMoveContext,
): Position | null {
  const ignoresLoS = computeIgnoresLoS(
    { kind: TargetingKind.Blast, range: { min: 0, max: 0 }, radius: 0 },
    moveContext,
  );
  if (ignoresLoS) {
    return null;
  }
  return findBlastInterception(origin, target, grid);
}

function findBlastInterception(origin: Position, target: Position, grid: Grid): Position | null {
  const originHeight = getTileHeight(grid, origin);
  const targetHeight = getTileHeight(grid, target);
  const reference = Math.min(originHeight, targetHeight);
  const path = bresenhamLine(origin, target);
  let previous: Position = origin;
  for (const position of path) {
    const tileHeight = getTileHeight(grid, position);
    if (heightBlocks(tileHeight, reference)) {
      return previous;
    }
    previous = position;
  }
  return null;
}

function resolveSingle(
  origin: Position,
  target: Position,
  minRange: number,
  maxRange: number,
  grid: Grid,
  guard: LosGuard,
): Position[] {
  if (!grid.isInBounds(target)) {
    return [];
  }
  const distance = manhattanDistance(origin, target);
  const originHeight = getTileHeight(grid, origin);
  const targetHeight = getTileHeight(grid, target);

  if (maxRange === 1) {
    if (distance < minRange || distance > maxRange) {
      return [];
    }
    if (isMeleeBlockedByHeight(originHeight, targetHeight, maxRange)) {
      return [];
    }
    return [target];
  }

  // High ground extends ranged reach toward tiles below (Line/Cone/Blast share this via their own
  // resolvers). Melee (handled above) is unaffected.
  const effectiveMaxRange = maxRange + getHeightRangeBonus(originHeight, targetHeight);
  if (distance < minRange || distance > effectiveMaxRange) {
    return [];
  }

  if (!heightReachAllows(guard, originHeight, targetHeight)) {
    return [];
  }

  const reference = Math.min(originHeight, targetHeight);
  if (!losAllows(guard, origin, target, reference)) {
    return [];
  }
  return [target];
}

function resolveCone(
  origin: Position,
  target: Position,
  range: RangeConfig,
  grid: Grid,
  guard: LosGuard,
): Position[] {
  const direction = directionFromTo(origin, target);
  const originHeight = getTileHeight(grid, origin);
  const result: Position[] = [];

  // High ground lengthens the cone toward lower tiles, referenced to the tile at the base-range end.
  const baseEnd = stepInDirection(origin, direction, range.max);
  const maxDistance = range.max + getHeightRangeBonus(originHeight, getTileHeight(grid, baseEnd));

  for (let distance = range.min; distance <= maxDistance; distance++) {
    const center = stepInDirection(origin, direction, distance);
    if (grid.isInBounds(center)) {
      const centerHeight = getTileHeight(grid, center);
      if (
        heightReachAllows(guard, originHeight, centerHeight) &&
        losAllows(guard, origin, center, Math.min(originHeight, centerHeight))
      ) {
        result.push(center);
      }
    }

    const halfWidth = distance - 1;
    const perpendicularOffsets = getPerpendicularOffsets(direction);
    for (let offset = 1; offset <= halfWidth; offset++) {
      for (const perpendicular of perpendicularOffsets) {
        const position = {
          x: center.x + perpendicular.x * offset,
          y: center.y + perpendicular.y * offset,
        };
        if (grid.isInBounds(position)) {
          const height = getTileHeight(grid, position);
          if (
            heightReachAllows(guard, originHeight, height) &&
            losAllows(guard, origin, position, Math.min(originHeight, height))
          ) {
            result.push(position);
          }
        }
      }
    }
  }

  return result;
}

function resolveCross(center: Position, size: number, grid: Grid, guard: LosGuard): Position[] {
  const result: Position[] = [];
  const halfSize = Math.floor(size / 2);
  const centerHeight = getTileHeight(grid, center);

  for (let dx = -halfSize; dx <= halfSize; dx++) {
    const position = { x: center.x + dx, y: center.y };
    if (grid.isInBounds(position)) {
      const height = getTileHeight(grid, position);
      if (
        heightReachAllows(guard, centerHeight, height) &&
        losAllows(guard, center, position, Math.min(centerHeight, height))
      ) {
        result.push(position);
      }
    }
  }
  for (let dy = -halfSize; dy <= halfSize; dy++) {
    if (dy === 0) {
      continue;
    }
    const position = { x: center.x, y: center.y + dy };
    if (grid.isInBounds(position)) {
      const height = getTileHeight(grid, position);
      if (
        heightReachAllows(guard, centerHeight, height) &&
        losAllows(guard, center, position, Math.min(centerHeight, height))
      ) {
        result.push(position);
      }
    }
  }

  return result;
}

function resolveLine(origin: Position, target: Position, length: number, grid: Grid): Position[] {
  const direction = directionFromTo(origin, target);
  const originHeight = getTileHeight(grid, origin);
  const result: Position[] = [];

  // High ground lengthens the line toward lower tiles, referenced to the tile at the base-length end.
  const baseEnd = stepInDirection(origin, direction, length);
  const effectiveLength = length + getHeightRangeBonus(originHeight, getTileHeight(grid, baseEnd));

  for (let step = 1; step <= effectiveLength; step++) {
    const position = stepInDirection(origin, direction, step);
    if (!grid.isInBounds(position)) {
      break;
    }
    const tileHeight = getTileHeight(grid, position);
    if (heightBlocks(tileHeight, originHeight)) {
      break;
    }
    result.push(position);
  }

  return result;
}

/**
 * The run of a dash toward `target`: up to the first foe within `maxDistance`, or to the aimed tile
 * when nobody is in the way.
 */
export function resolveDash(
  caster: PokemonInstance,
  target: Position,
  maxDistance: number,
  grid: Grid,
  traversal: TraversalContext,
): DashResolution {
  const run = runDash(caster, target, maxDistance, grid, traversal);
  const aimed = manhattanDistance(caster.position, target);
  return run.strikesFoe || aimed === 0 || aimed >= maxDistance
    ? run
    : runDash(caster, target, aimed, grid, traversal);
}

/**
 * As far as a dash can go in `maxDistance` tiles: past allies without ever stopping on one,
 * up to the first foe, wall or barrier. An ally on its very last tile is struck, and shields the
 * dasher from what lies behind.
 */
function runDash(
  caster: PokemonInstance,
  target: Position,
  maxDistance: number,
  grid: Grid,
  traversal: TraversalContext,
): DashResolution {
  const direction = directionFromTo(caster.position, target);
  const isBarrier = (position: Position): boolean => traversal.isBarrier?.(position) === true;
  const isFoe = (position: Position): boolean => {
    const occupant = grid.getOccupant(position);
    return (
      occupant !== null &&
      occupant !== caster.id &&
      !traversal.allyIds.has(occupant) &&
      traversal.bodyIds?.has(occupant) !== true
    );
  };
  let last: Position | null = null;
  let isBehindAlly = false;
  let destination: Position | null = null;
  let wallHeightDiff = 0;
  let barrierAt: Position | null = null;
  let previous = caster.position;
  let strikesFoe = false;

  for (let step = 1; step <= maxDistance; step++) {
    const position = stepInDirection(caster.position, direction, step);
    if (!grid.isInBounds(position)) {
      break;
    }
    const heightDiff = getTileHeight(grid, position) - getTileHeight(grid, previous);
    const isObstacle = grid.getTile(position)?.terrain === TerrainType.Obstacle;
    if ((heightDiff > 0.5 || (isObstacle && !isFoe(position))) && traversal.isFlying !== true) {
      // An obstacle no higher than the ground stops the dash without hurting; a flyer resting on it is struck.
      wallHeightDiff = isBehindAlly || heightDiff <= 0.5 ? 0 : heightDiff;
      break;
    }
    if (isBarrier(position) && !isBarrier(previous)) {
      barrierAt = isBehindAlly ? null : position;
      break;
    }
    last = position;
    previous = position;
    const occupant = grid.getOccupant(position);
    if (occupant === null || occupant === caster.id) {
      destination = position;
      isBehindAlly = false;
    } else if (traversal.allyIds.has(occupant)) {
      isBehindAlly = true;
    } else if (isFoe(position) && !traversal.canTraverseEnemies) {
      strikesFoe = true;
      break;
    }
  }

  if (last === null) {
    // Thrown back at once: the dash is spent on the spot.
    return {
      positions: barrierAt === null ? [] : [{ ...caster.position }],
      destination,
      wallHeightDiff,
      barrierAt,
      strikesFoe,
    };
  }
  return { positions: [last], destination, wallHeightDiff, barrierAt, strikesFoe };
}

function resolveZone(center: Position, radius: number, grid: Grid, guard: LosGuard): Position[] {
  return getTilesInRadius(center, radius, grid, guard);
}

function resolveSlash(origin: Position, target: Position, grid: Grid): Position[] {
  const direction = directionFromTo(origin, target);
  const center = stepInDirection(origin, direction, 1);
  const originHeight = getTileHeight(grid, origin);
  const result: Position[] = [];

  if (grid.isInBounds(center)) {
    if (!isMeleeBlockedByHeight(originHeight, getTileHeight(grid, center), 1)) {
      result.push(center);
    }
  }

  const perpendicularOffsets = getPerpendicularOffsets(direction);
  for (const perpendicular of perpendicularOffsets) {
    const position = { x: center.x + perpendicular.x, y: center.y + perpendicular.y };
    if (grid.isInBounds(position)) {
      if (!isMeleeBlockedByHeight(originHeight, getTileHeight(grid, position), 1)) {
        result.push(position);
      }
    }
  }

  return result;
}

function resolveBlast(
  origin: Position,
  target: Position,
  range: RangeConfig,
  radius: number,
  grid: Grid,
  guard: LosGuard,
): Position[] {
  if (!grid.isInBounds(target)) {
    return [];
  }
  const distance = manhattanDistance(origin, target);
  // High ground lets the blast's aimed centre be lobbed farther onto lower tiles (radius unchanged).
  const effectiveMaxRange =
    range.max + getHeightRangeBonus(getTileHeight(grid, origin), getTileHeight(grid, target));
  if (distance < range.min || distance > effectiveMaxRange) {
    return [];
  }

  const epicenter = computeBlastEpicenter(origin, target, grid, guard);
  return getTilesInRadius(epicenter, radius, grid, guard);
}

function computeBlastEpicenter(
  origin: Position,
  target: Position,
  grid: Grid,
  guard: LosGuard,
): Position {
  if (guard.ignoresLoS) {
    return target;
  }
  const interception = findBlastInterception(origin, target, grid);
  return interception ?? target;
}

function getTilesInRadius(
  center: Position,
  radius: number,
  grid: Grid,
  guard: LosGuard,
): Position[] {
  const result: Position[] = [];
  const centerHeight = getTileHeight(grid, center);
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const position = { x: center.x + dx, y: center.y + dy };
      if (manhattanDistance(center, position) > radius) {
        continue;
      }
      if (!grid.isInBounds(position)) {
        continue;
      }
      const tileHeight = getTileHeight(grid, position);
      if (guard.ignoresLoS) {
        if (!withinHeightReach(centerHeight, tileHeight)) {
          continue;
        }
      } else {
        if (heightBlocks(tileHeight, centerHeight)) {
          continue;
        }
        const reference = Math.min(centerHeight, tileHeight);
        if (!hasLineOfSight(grid, center, position, reference)) {
          continue;
        }
      }
      result.push(position);
    }
  }
  return result;
}
