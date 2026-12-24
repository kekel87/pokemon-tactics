import { BattleEventType } from "../enums/battle-event-type";
import { Category } from "../enums/category";
import { DefensiveKind } from "../enums/defensive-kind";
import { EffectKind } from "../enums/effect-kind";
import { TargetingKind } from "../enums/targeting-kind";
import { Grid } from "../grid/Grid";
import { hasLineOfSight } from "../grid/line-of-sight";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { directionFromTo } from "../utils/direction";
import { manhattanDistance } from "../utils/manhattan-distance";
import { shieldOf } from "./shields";

export interface DefenseResult {
  blocked: boolean;
  reflectDamage: number;
  endureAtOne: boolean;
  events: BattleEvent[];
  consumeDefense: boolean;
}

const AOE_TARGETING_KINDS: ReadonlySet<string> = new Set([
  TargetingKind.Zone,
  TargetingKind.Cross,
  TargetingKind.Cone,
  TargetingKind.Slash,
  TargetingKind.Blast,
]);

function isAttackFromFront(attackOrigin: Position, defender: PokemonInstance): boolean {
  const attackDirection = directionFromTo(attackOrigin, defender.position);
  const facingDirection = defender.orientation;
  return attackDirection !== facingDirection;
}

/**
 * Where a hit comes from, for facing and Abri: a blast spreads from its centre, except on the mon
 * standing right there, who takes the projectile from the side of the attacker.
 */
export function getAttackOrigin(
  attacker: PokemonInstance,
  move: MoveDefinition,
  targetPosition: Position,
  defender: PokemonInstance,
): Position {
  const isAtCentre =
    defender.position.x === targetPosition.x && defender.position.y === targetPosition.y;
  return move.targeting.kind === TargetingKind.Blast && !isAtCentre
    ? targetPosition
    : attacker.position;
}

/** The defense of this kind stops the move dead. */
export function blockedBy(kind: DefensiveKind, defender: PokemonInstance): DefenseResult {
  return {
    blocked: true,
    reflectDamage: 0,
    endureAtOne: false,
    events: [
      {
        type: BattleEventType.DefenseTriggered,
        defenderId: defender.id,
        defenseKind: kind,
        blocked: true,
      },
    ],
    consumeDefense: false,
  };
}

const TEAM_DEFENSES: ReadonlySet<DefensiveKind> = new Set([
  DefensiveKind.WideGuard,
  DefensiveKind.QuickGuard,
  DefensiveKind.CraftyShield,
]);

/** Garde Large, Prévention, Vigilance: a team's defense, not a shield of one's own. */
export function isTeamDefense(kind: DefensiveKind): boolean {
  return TEAM_DEFENSES.has(kind);
}

/** Garde Large and Vigilance also cover allies standing within this many tiles of the caster. */
export const WIDE_GUARD_ALLY_RADIUS = 2;

/**
 * True when a living teammate of `defender` holds this team defense within its radius. The cover does
 * not reach through terrain: a wall (height difference) between the two breaks it, using the same
 * height-aware line of sight as single-target moves.
 */
function isCoveredByAlly(
  kind: DefensiveKind,
  defender: PokemonInstance,
  candidates: Iterable<PokemonInstance>,
  grid: Grid,
): boolean {
  for (const ally of candidates) {
    if (
      ally.id !== defender.id &&
      ally.playerId === defender.playerId &&
      ally.currentHp > 0 &&
      ally.activeDefense?.kind === kind &&
      manhattanDistance(ally.position, defender.position) <= WIDE_GUARD_ALLY_RADIUS &&
      hasLineOfSight(
        grid,
        ally.position,
        defender.position,
        Math.min(
          grid.getTile(ally.position)?.height ?? 0,
          grid.getTile(defender.position)?.height ?? 0,
        ),
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Garde Large: an AoE move hitting `defender` is blocked when a living ally (not `defender` itself,
 * whose own defense goes through `checkDefense`) holds an active Wide Guard within its radius.
 * Like Abri, it only stops hits that do not come from behind the protected mon (its own facing).
 */
export function checkWideGuardCover(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  targetPosition: Position,
  candidates: Iterable<PokemonInstance>,
  grid: Grid,
): DefenseResult | null {
  if (move.targetsAlly === true || move.targetsAllyOrSelf === true || move.bypassProtect) {
    return null;
  }
  if (!AOE_TARGETING_KINDS.has(move.targeting.kind)) {
    return null;
  }
  return isCoveredByAlly(DefensiveKind.WideGuard, defender, candidates, grid) &&
    isAttackFromFront(getAttackOrigin(attacker, move, targetPosition, defender), defender)
    ? blockedBy(DefensiveKind.WideGuard, defender)
    : null;
}

/**
 * Vigilance (crafty-shield), its caster's or an ally's: the status moves of the other camp stop there,
 * even those Abri lets through (Regard Noir, Hurlement), but from behind. What falls on the whole
 * field goes on: weather, terrains, zones, traps, Requiem.
 */
export function isUnderCraftyShield(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  targetPosition: Position,
  state: BattleState,
): boolean {
  if (
    move.category !== Category.Status ||
    move.hitsWholeField === true ||
    attacker.playerId === defender.playerId ||
    !isAttackFromFront(getAttackOrigin(attacker, move, targetPosition, defender), defender)
  ) {
    return false;
  }
  return (
    defender.activeDefense?.kind === DefensiveKind.CraftyShield ||
    isCoveredByAlly(
      DefensiveKind.CraftyShield,
      defender,
      state.pokemon.values(),
      new Grid(state.grid[0]?.length ?? 0, state.grid.length, state.grid),
    )
  );
}

function breaksProtection(move: MoveDefinition): boolean {
  return move.effects.some((effect) => effect.kind === EffectKind.BreakProtection);
}

export function checkDefense(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  damage: number,
  targetPosition: Position,
): DefenseResult {
  const noEffect: DefenseResult = {
    blocked: false,
    reflectDamage: 0,
    endureAtOne: false,
    events: [],
    consumeDefense: false,
  };

  if (!defender.activeDefense) {
    return noEffect;
  }

  if (move.targetsAlly === true || move.targetsAllyOrSelf === true) {
    return noEffect;
  }

  const defense = defender.activeDefense;
  // TrouDimensionnel brings it down before it strikes.
  if (isTeamDefense(defense.kind) && breaksProtection(move)) {
    return noEffect;
  }
  const attackOrigin = getAttackOrigin(attacker, move, targetPosition, defender);

  switch (defense.kind) {
    case DefensiveKind.Protect:
    case DefensiveKind.Detect:
    case DefensiveKind.SpikyShield:
    case DefensiveKind.KingsShield:
    case DefensiveKind.BanefulBunker:
    case DefensiveKind.Obstruct:
    case DefensiveKind.SilkTrap:
    case DefensiveKind.BurningBulwark: {
      if (
        move.bypassProtect ||
        (move.category === Category.Status && shieldOf(defense.kind)?.stopsStatusMoves !== true) ||
        !isAttackFromFront(attackOrigin, defender)
      ) {
        return noEffect;
      }
      return blockedBy(defense.kind, defender);
    }

    case DefensiveKind.WideGuard: {
      const isAoe = AOE_TARGETING_KINDS.has(move.targeting.kind);
      if (!isAoe || move.bypassProtect || !isAttackFromFront(attackOrigin, defender)) {
        return noEffect;
      }
      return blockedBy(DefensiveKind.WideGuard, defender);
    }

    case DefensiveKind.QuickGuard:
      return { ...blockedBy(defense.kind, defender), consumeDefense: true };

    case DefensiveKind.Counter: {
      if (move.category !== Category.Physical) {
        return noEffect;
      }
      const distance = manhattanDistance(attacker.position, defender.position);
      if (distance > 1) {
        return noEffect;
      }
      return {
        blocked: false,
        reflectDamage: damage * 2,
        endureAtOne: false,
        events: [
          {
            type: BattleEventType.DefenseTriggered,
            defenderId: defender.id,
            defenseKind: defense.kind,
            blocked: false,
          },
        ],
        consumeDefense: false,
      };
    }

    case DefensiveKind.MirrorCoat: {
      if (move.category !== Category.Special) {
        return noEffect;
      }
      return {
        blocked: false,
        reflectDamage: damage * 2,
        endureAtOne: false,
        events: [
          {
            type: BattleEventType.DefenseTriggered,
            defenderId: defender.id,
            defenseKind: defense.kind,
            blocked: false,
          },
        ],
        consumeDefense: false,
      };
    }

    case DefensiveKind.MetalBurst: {
      if (move.category === Category.Status) {
        return noEffect;
      }
      return {
        blocked: false,
        reflectDamage: Math.floor(damage * 1.5),
        endureAtOne: false,
        events: [
          {
            type: BattleEventType.DefenseTriggered,
            defenderId: defender.id,
            defenseKind: defense.kind,
            blocked: false,
          },
        ],
        consumeDefense: false,
      };
    }

    case DefensiveKind.Endure: {
      if (defender.currentHp - damage > 0) {
        return noEffect;
      }
      return {
        blocked: false,
        reflectDamage: 0,
        endureAtOne: true,
        events: [
          {
            type: BattleEventType.DefenseTriggered,
            defenderId: defender.id,
            defenseKind: defense.kind,
            blocked: false,
          },
        ],
        consumeDefense: false,
      };
    }

    default:
      return noEffect;
  }
}

/**
 * Share of its damage `move` keeps on `defender`: all of it, unless a talent only half gets it through
 * the protection it stands behind (Transperceuse).
 */
export function shareThroughGuard(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  targetPosition: Position,
  candidates: Iterable<PokemonInstance>,
  grid: Grid,
): number {
  if (move.guardedDamageShare === undefined) {
    return 1;
  }
  const stoppable = { ...move, bypassProtect: false };
  const guard =
    checkWideGuardCover(attacker, defender, stoppable, targetPosition, candidates, grid) ??
    checkDefense(attacker, defender, stoppable, 0, targetPosition);
  return guard.blocked ? move.guardedDamageShare : 1;
}

/** Prévention wears out on the first blow: it stops an attack whole only when there is no second one. */
function isSingleBlow(move: MoveDefinition): boolean {
  const damage = move.effects.find((effect) => effect.kind === EffectKind.Damage);
  return (
    move.category !== Category.Status &&
    damage?.teamBeatUp !== true &&
    (damage?.hits === undefined || damage.hits === 1)
  );
}

/** What kind of defense stops this move whole, damage and added effects alike. */
function isWholeShield(kind: DefensiveKind, move: MoveDefinition): boolean {
  switch (kind) {
    case DefensiveKind.WideGuard:
      return move.flags?.protect === true || move.category !== Category.Status;
    case DefensiveKind.QuickGuard:
      return isSingleBlow(move);
    default:
      return move.flags?.protect === true && shieldOf(kind) !== undefined;
  }
}

/**
 * Abri, Détection, Pico-Défense, Bouclier Royal, Blockhaus, Prévention against a single blow, and
 * Garde Large against a zone: what stops the whole move there, its ailments, pushes and stat drops
 * with it, or `null`. From behind it goes through, and
 * so do the moves Abri never stopped (Hurlement, Regard Noir, Prescience…), and an ally's healing.
 */
export function shieldAgainst(
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  targetPosition: Position,
  state: BattleState,
): DefenseResult | null {
  const isHealingAlly =
    attacker.playerId === defender.playerId &&
    move.effects.some((effect) => effect.kind === EffectKind.HealTarget);
  if (attacker.id === defender.id || isHealingAlly) {
    return null;
  }
  if (isWholeShield(DefensiveKind.WideGuard, move)) {
    const cover = checkWideGuardCover(
      attacker,
      defender,
      move,
      targetPosition,
      state.pokemon.values(),
      new Grid(state.grid[0]?.length ?? 0, state.grid.length, state.grid),
    );
    if (cover !== null) {
      return cover;
    }
  }
  const kind = defender.activeDefense?.kind;
  if (kind === undefined || !isWholeShield(kind, move)) {
    return null;
  }
  const defense = checkDefense(attacker, defender, move, 0, targetPosition);
  return defense.blocked ? defense : null;
}
