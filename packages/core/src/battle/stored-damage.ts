import { EffectKind } from "../enums/effect-kind";
import { TargetingKind } from "../enums/targeting-kind";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Patience (bide) takes blows during this turn and the next, then strikes back on the third. */
export const BIDE_WAIT_TURNS = 2;
const BIDE_MULTIPLIER = 2;

/** Whoever strikes a mon biding its time will get it back: count what a move just took off it. */
export function storeDamage(victim: PokemonInstance, attackerId: string, hpLost: number): void {
  const stored = victim.chargingMove?.stored;
  if (
    victim.chargingMove === undefined ||
    stored === undefined ||
    hpLost <= 0 ||
    attackerId === victim.id
  ) {
    return;
  }
  victim.chargingMove = {
    ...victim.chargingMove,
    stored: { ...stored, damage: stored.damage + hpLost, attackerId },
  };
}

/** The mon Patience strikes back at, or `undefined` when nothing was suffered or it is gone. */
export function lastStoredAggressor(
  pokemon: PokemonInstance,
  state: BattleState,
): PokemonInstance | undefined {
  const attackerId = pokemon.chargingMove?.stored?.attackerId;
  const aggressor = attackerId === undefined ? undefined : state.pokemon.get(attackerId);
  return aggressor !== undefined && aggressor.currentHp > 0 ? aggressor : undefined;
}

/** Patience as it stands: twice what its user took so far, for its last aggressor alone. */
export function withStoredDamage(
  pokemon: PokemonInstance,
  move: MoveDefinition,
  state: BattleState,
  canReach: (aggressor: PokemonInstance) => boolean,
): MoveDefinition {
  const { chargingMove } = pokemon;
  if (chargingMove?.stored === undefined || chargingMove.moveId !== move.id) {
    return move;
  }
  const aggressor = lastStoredAggressor(pokemon, state);
  return aggressor !== undefined && canReach(aggressor)
    ? {
        ...move,
        fixedDamage: chargingMove.stored.damage * BIDE_MULTIPLIER,
        onlyTargetId: aggressor.id,
      }
    : {
        ...move,
        targeting: { kind: TargetingKind.Self },
        effects: move.effects.filter((effect) => effect.kind !== EffectKind.Damage),
      };
}
