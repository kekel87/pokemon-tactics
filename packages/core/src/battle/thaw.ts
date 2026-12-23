import { BattleEventType } from "../enums/battle-event-type";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

export function isFrozen(pokemon: PokemonInstance): boolean {
  return pokemon.statusEffects.some((status) => status.type === StatusType.Frozen);
}

export function thawsWhatItWounds(move: MoveDefinition): boolean {
  return move.type === PokemonType.Fire || move.flags?.defrost === true;
}

/** Roue de Feu, Feu Sacré, Boutefeu, Ébullition…: a frozen mon may use them, and thaws as it does. */
export function thawsItsUser(move: MoveDefinition): boolean {
  return move.flags?.defrost === true;
}

/** The mon as it strikes with `move`: the thaw comes before the hit, so the forecast reads it thawed. */
export function asThawedByItsMove(pokemon: PokemonInstance, move: MoveDefinition): PokemonInstance {
  if (!(isFrozen(pokemon) && thawsItsUser(move))) {
    return pokemon;
  }
  const statusEffects = pokemon.statusEffects.filter((status) => status.type !== StatusType.Frozen);
  return { ...pokemon, statusEffects };
}

/**
 * A Fire attack, or one of the few others that thaw (Ébullition, Sable Ardent…), frees the frozen
 * targets it wounded. Runs after the move's own effects: the burn it may inflict finds the target
 * still frozen and fails.
 */
export function thawWounded(
  move: MoveDefinition,
  targets: readonly PokemonInstance[],
  woundedPokemonIds: ReadonlySet<string> | undefined,
): BattleEvent[] {
  if (!thawsWhatItWounds(move)) {
    return [];
  }
  const events: BattleEvent[] = [];
  for (const target of targets) {
    if (!isFrozen(target) || target.currentHp <= 0 || woundedPokemonIds?.has(target.id) !== true) {
      continue;
    }
    target.statusEffects = target.statusEffects.filter(
      (status) => status.type !== StatusType.Frozen,
    );
    events.push({
      type: BattleEventType.StatusRemoved,
      targetId: target.id,
      status: StatusType.Frozen,
    });
  }
  return events;
}
