import { BattleEventType } from "../../../enums/battle-event-type";
import type { BattleEvent } from "../../../types/battle-event";
import type { PokemonInstance } from "../../../types/pokemon-instance";
import { TRANSFERABLE_STATS } from "../baton-pass-stats";
import { applyStageWrite } from "./apply-stage-write";

/** Bring every stat stage of these mons back to 0, told once for all of them. */
export function resetStatStages(pokemon: readonly PokemonInstance[]): BattleEvent[] {
  if (pokemon.length === 0) {
    return [];
  }
  return [
    { type: BattleEventType.StatStagesReset, pokemonIds: pokemon.map(({ id }) => id) },
    ...pokemon.flatMap((mon) =>
      TRANSFERABLE_STATS.flatMap((stat) => applyStageWrite(mon, stat, 0)),
    ),
  ];
}
