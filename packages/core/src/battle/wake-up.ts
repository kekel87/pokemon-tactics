import { BattleEventType } from "../enums/battle-event-type";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Rouse a sleeper. No event when it wasn't asleep. */
export function wakeUp(pokemon: PokemonInstance): BattleEvent[] {
  const index = pokemon.statusEffects.findIndex((status) => status.type === StatusType.Asleep);
  if (index < 0) {
    return [];
  }
  pokemon.statusEffects.splice(index, 1);
  return [
    {
      type: BattleEventType.StatusRemoved,
      targetId: pokemon.id,
      status: StatusType.Asleep,
    },
  ];
}
