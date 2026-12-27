import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { EffectContext } from "./effect-handler-registry";
import { storeDamage } from "./stored-damage";

/**
 * For the moves that write HP themselves (Croc Fatal, Effort, Tout ou Rien): what every hit leaves on
 * its target, for Vengeance, Poing de Colère, Lien du Destin and Patience to read.
 */
export function recordSetLoss(
  { attacker, move, state }: EffectContext,
  target: PokemonInstance,
  hpLost: number,
): void {
  storeDamage(target, attacker.id, hpLost);
  const clock = state.actionCounter ?? 0;
  target.lastDamagedAtAction = clock;
  target.timesHit = (target.timesHit ?? 0) + 1;
  if (attacker.playerId !== target.playerId) {
    target.lastDamagedByEnemyAtAction = clock;
  }
  target.lastHitBy = { attackerId: attacker.id, moveId: move.id };
}

/** Its K.O., if the move took its last HP. */
export function faintEvents(target: PokemonInstance): BattleEvent[] {
  return target.currentHp > 0
    ? []
    : [{ type: BattleEventType.PokemonKo, pokemonId: target.id, countdownStart: 0 }];
}
