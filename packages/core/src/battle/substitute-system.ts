import type { BattleState } from "../types/battle-state";
import type { DamageBounds, DamageEstimate } from "../types/damage-estimate";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";

export function hasSubstitute(pokemon: PokemonInstance): boolean {
  return pokemon.substituteHp !== undefined && pokemon.substituteHp > 0;
}

/** Infiltration, Nerfs d'Acier: all the moves of the holder go past a Clone. */
const ABILITIES_PAST_SUBSTITUTE: ReadonlySet<string | undefined> = new Set([
  "infiltrator",
  "stalwart",
]);

function bypassesSubstitute(move: MoveDefinition): boolean {
  return move.flags?.sound === true || move.flags?.bypasssub === true;
}

export function computeSubstituteHp(maxHp: number): number {
  return Math.floor(maxHp / 4);
}

export interface SubstituteAbsorptionResult {
  absorbed: number;
  broken: boolean;
}

export function applySubstituteAbsorption(
  target: PokemonInstance,
  incomingDamage: number,
): SubstituteAbsorptionResult {
  if (target.substituteHp === undefined) {
    return { absorbed: 0, broken: false };
  }
  const absorbed = Math.min(incomingDamage, target.substituteHp);
  target.substituteHp -= absorbed;
  const broken = target.substituteHp <= 0;
  if (broken) {
    target.substituteHp = undefined;
  }
  return { absorbed, broken };
}

/** What the estimate takes from the HP of the target itself, its Clone apart. */
export function ownLossOf(
  estimate: DamageBounds & Pick<DamageEstimate, "pastClone">,
): DamageBounds {
  return estimate.pastClone ?? estimate;
}

/** The most HP a Clone of `target` can stand on: a teammate may have given it (Queulonage). */
export function freshCloneHp(state: BattleState, target: PokemonInstance): number {
  const team = [...state.pokemon.values()].filter(({ playerId }) => playerId === target.playerId);
  return Math.max(...team.map(({ maxHp }) => computeSubstituteHp(maxHp)));
}

/**
 * The estimate against a Clone whose wear isn't known: from the one on a fresh Clone to the one on a
 * Clone about to break.
 */
export function acrossCloneWear(
  fresh: DamageEstimate,
  worn: DamageEstimate | null,
): DamageEstimate {
  const least = fresh.pastClone;
  const most = worn?.pastClone;
  if (least === undefined || most === undefined) {
    return fresh;
  }
  const likely = Math.floor((least.likely + most.likely) / 2);
  return { ...fresh, pastClone: { min: least.min, max: most.max, likely } };
}

/**
 * Clone gate for the stat-manip family (plan 146, decision #598): the target's Substitute blocks the
 * manipulation (reset / copy / invert / swap) whatever the move's `bypasssub` flag says — a
 * deliberate tactical override of canon (these moves are `bypasssub` in the reference), mirroring the
 * Dépit (spite) precedent. Used by Bain de Smog's reset too (skipped when a Clone survives the hit).
 */
export function statManipBlockedBySubstitute(
  attacker: PokemonInstance,
  target: PokemonInstance,
): boolean {
  return hasSubstitute(target) && attacker.id !== target.id;
}

export function shouldSubstituteBlock(
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
): boolean {
  if (!hasSubstitute(target)) {
    return false;
  }
  if (attacker.id === target.id) {
    return false;
  }
  return !bypassesSubstitute(move) && !ABILITIES_PAST_SUBSTITUTE.has(effectiveAbilityId(attacker));
}
