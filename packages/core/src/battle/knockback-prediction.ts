import { PokemonType } from "../enums/pokemon-type";
import { isTerrainPassable, TerrainType } from "../enums/terrain-type";
import type { Grid } from "../grid/Grid";
import { getTileHeight } from "../grid/targeting";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { isAirborneAt } from "./effective-flying";
import { calculateFallDamage } from "./fall-damage";
import { MAX_CLIMB } from "./height-traversal";
import { isTerrainImmune } from "./terrain-effects";

/** Fall-damage tier used when an ice slide slams the slider into another Pokemon. */
export const ICE_SLIDE_COLLISION_HEIGHT = 2;

export interface KnockbackDirection {
  readonly dx: number;
  readonly dy: number;
}

/** Cardinal push direction: away from the attacker, snapped to the dominant axis. */
export function getKnockbackDirection(
  attackerPosition: Position,
  targetPosition: Position,
): KnockbackDirection {
  const dx = targetPosition.x - attackerPosition.x;
  const dy = targetPosition.y - attackerPosition.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return { dx: dx >= 0 ? 1 : -1, dy: 0 };
  }
  return { dx: 0, dy: dy >= 0 ? 1 : -1 };
}

export type KnockbackBlockReason = "edge" | "occupied" | "terrain" | "wall";

export interface KnockbackDestination {
  /** Where the pushed mon lands (a lethal tile is a valid destination), or null if it does not move. */
  readonly destination: Position | null;
  /** Why the push stopped short, or null if it ran the full distance onto passable ground. */
  readonly blockedReason: KnockbackBlockReason | null;
  /** How high the wall that stopped the push rises above the mon: it takes the shock. 0 without one. */
  readonly wallHeightDiff: number;
}

/** How high `to` rises above `from` when that is too much to climb, 0 otherwise. */
function wallBetween(grid: Grid, from: Position, to: Position): number {
  const rise = getTileHeight(grid, to) - getTileHeight(grid, from);
  return rise > MAX_CLIMB ? rise : 0;
}

/**
 * Pure resolution of a knockback push (no mutation). Mirrors the step loop of `handle-knockback`:
 * accumulates the last passable tile, lands on a non-immune impassable tile (lethal), and reports why
 * the push stopped (edge / occupied / immune terrain / wall). Shared by the handler and the AI predictor.
 */
export function resolveKnockbackDestination(params: {
  targetPosition: Position;
  direction: KnockbackDirection;
  distance: number;
  grid: Grid;
  targetTypes: PokemonType[];
  targetIsFlying: boolean;
  state: BattleState;
}): KnockbackDestination {
  const { targetPosition, direction, distance, grid, targetTypes, targetIsFlying, state } = params;
  let destination: Position | null = null;
  const stopped = (blockedReason: KnockbackBlockReason, wallHeightDiff = 0) => ({
    destination,
    blockedReason,
    wallHeightDiff,
  });

  for (let step = 1; step <= distance; step++) {
    const candidate: Position = {
      x: targetPosition.x + direction.dx * step,
      y: targetPosition.y + direction.dy * step,
    };

    if (!grid.isInBounds(candidate)) {
      return stopped("edge");
    }

    const candidateTile = grid.getTile(candidate);
    if (!targetIsFlying) {
      const wallHeightDiff = wallBetween(grid, destination ?? targetPosition, candidate);
      if (wallHeightDiff > 0 || candidateTile?.terrain === TerrainType.Obstacle) {
        return stopped("wall", wallHeightDiff);
      }
    }
    if (candidateTile && !isTerrainPassable(candidateTile.terrain)) {
      if (isTerrainImmune(candidateTile.terrain, targetTypes, targetIsFlying)) {
        return stopped("terrain");
      }
      // A mon that can stand there (swimmer, flyer) stops the push; a fainted one does not.
      const occupantId = grid.getOccupant(candidate);
      if (occupantId !== null && (state.pokemon.get(occupantId)?.currentHp ?? 0) > 0) {
        return stopped("occupied");
      }
      return { destination: candidate, blockedReason: null, wallHeightDiff: 0 };
    }

    if (grid.getOccupant(candidate) !== null) {
      return stopped("occupied");
    }

    destination = candidate;
  }

  return { destination, blockedReason: null, wallHeightDiff: 0 };
}

export interface IceSlidePath {
  /** Final resting tile of the slide (equals slideStart when the slider is stopped immediately). */
  readonly slideEnd: Position;
  /** Height difference of an impassable wall the slide slammed into, or null if none. */
  readonly wallImpactHeightDiff: number | null;
  /** Id of a living mon the slide collided with, or null if none. */
  readonly collisionId: string | null;
}

/**
 * Pure resolution of an ice slide (no mutation). Mirrors `performIceSlide`: the slider keeps moving in
 * the push direction across ice until the map edge, an impassable wall (impact), a living occupant
 * (collision), or a non-ice tile. Shared by the handler and the AI predictor.
 */
export function resolveIceSlide(params: {
  slideStart: Position;
  direction: KnockbackDirection;
  grid: Grid;
  state: BattleState;
}): IceSlidePath {
  const { slideStart, direction, grid, state } = params;
  let current = slideStart;
  let slideEnd = slideStart;

  while (true) {
    const next: Position = { x: current.x + direction.dx, y: current.y + direction.dy };
    if (!grid.isInBounds(next)) {
      break;
    }
    const nextTile = grid.getTile(next);
    if (!nextTile) {
      break;
    }
    if (!isTerrainPassable(nextTile.terrain) || wallBetween(grid, current, next) > 0) {
      const wallImpactHeightDiff = Math.max(
        0,
        nextTile.height - (grid.getTile(current)?.height ?? 0),
      );
      return { slideEnd, wallImpactHeightDiff, collisionId: null };
    }
    const occupantId = grid.getOccupant(next);
    if (occupantId !== null) {
      const collidee = state.pokemon.get(occupantId);
      if (collidee && collidee.currentHp > 0) {
        return { slideEnd, wallImpactHeightDiff: null, collisionId: occupantId };
      }
    }
    slideEnd = next;
    current = next;
    if (nextTile.terrain !== TerrainType.Ice) {
      break;
    }
  }

  return { slideEnd, wallImpactHeightDiff: null, collisionId: null };
}

export interface KnockbackOutcome {
  /** Final tile the target ends on. */
  readonly finalPosition: Position;
  /** Total damage the push inflicts on the target (fall + wall impact + slide collision). */
  readonly damage: number;
  /** True when the push KOs the target (lethal terrain, or accumulated damage ≥ current HP). */
  readonly lethal: boolean;
  /** Id of a mon the target collides with mid-slide, or null. */
  readonly collisionId: string | null;
}

/**
 * Read-only prediction of a knockback's full outcome for a single target (no mutation). Composes the
 * pure resolvers above with the fall-damage formula so the AI can value a push by its actual result
 * — chiefly the ring-out on « Le Mur »: pushing a foe off the ice plateau is a fall KO. Returns null
 * when the push does not move the target at all nor hurts it.
 */
export function predictKnockbackOutcome(params: {
  attackerPosition: Position;
  target: PokemonInstance;
  distance: number;
  grid: Grid;
  targetTypes: PokemonType[];
  state: BattleState;
}): KnockbackOutcome | null {
  const { attackerPosition, target, distance, grid, targetTypes, state } = params;
  const targetIsFlying = isAirborneAt(state, target, targetTypes);
  const direction = getKnockbackDirection(attackerPosition, target.position);
  const { destination, wallHeightDiff } = resolveKnockbackDestination({
    targetPosition: target.position,
    direction,
    distance,
    grid,
    targetTypes,
    targetIsFlying,
    state,
  });
  const wallDamage = calculateFallDamage(wallHeightDiff, target.maxHp);
  if (destination === null) {
    return wallDamage === 0
      ? null
      : {
          finalPosition: target.position,
          damage: wallDamage,
          lethal: wallDamage >= target.currentHp,
          collisionId: null,
        };
  }

  const destTile = grid.getTile(destination);
  if (destTile && !isTerrainPassable(destTile.terrain)) {
    return {
      finalPosition: destination,
      damage: target.currentHp,
      lethal: true,
      collisionId: null,
    };
  }

  const isIceImmune = targetTypes.includes(PokemonType.Ice) || targetIsFlying;
  const isSliding = destTile?.terrain === TerrainType.Ice && !isIceImmune;
  // On ice, the slide runs into that wall itself.
  let damage = isSliding ? 0 : wallDamage;
  const fromHeight = grid.getTile(target.position)?.height ?? 0;
  const destHeight = destTile?.height ?? 0;
  if (fromHeight - destHeight > 0 && !targetIsFlying) {
    damage += calculateFallDamage(fromHeight - destHeight, target.maxHp);
  }

  let finalPosition = destination;
  let collisionId: string | null = null;
  if (isSliding) {
    const slide = resolveIceSlide({ slideStart: destination, direction, grid, state });
    finalPosition = slide.slideEnd;
    if (slide.wallImpactHeightDiff !== null) {
      damage += calculateFallDamage(slide.wallImpactHeightDiff, target.maxHp);
    }
    if (slide.collisionId !== null) {
      damage += calculateFallDamage(ICE_SLIDE_COLLISION_HEIGHT, target.maxHp);
      collisionId = slide.collisionId;
    }
    const slideStartHeight = grid.getTile(destination)?.height ?? 0;
    const slideEndHeight = grid.getTile(slide.slideEnd)?.height ?? 0;
    if (slideStartHeight - slideEndHeight > 0) {
      damage += calculateFallDamage(slideStartHeight - slideEndHeight, target.maxHp);
    }
  }

  return { finalPosition, damage, lethal: damage >= target.currentHp, collisionId };
}
