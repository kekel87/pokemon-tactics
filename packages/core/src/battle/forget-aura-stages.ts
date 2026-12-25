import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import type { PokemonInstance } from "../types/pokemon-instance";

/**
 * Once the stages of `stat` are rewritten (Buée Noire, Morphing, Herbe Blanche…), what Intimidation took
 * from it, or woke in answer to it (Acharné), is gone: the aura has nothing left to give back or undo.
 */
export function forgetAuraStages(pokemon: PokemonInstance, stat: StatName): void {
  for (const status of pokemon.volatileStatuses) {
    if (status.type !== StatusType.Intimidated) {
      continue;
    }
    if (stat === StatName.Attack) {
      status.appliedStages = 0;
    }
    status.retaliation = status.retaliation?.filter((boost) => boost.stat !== stat);
  }
}
