import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { PhaseHandler } from "../turn-pipeline";
import { type WearDownDependencies, wearDown } from "../wear-down";

const SPEED_DROP = [{ stat: StatName.Speed, stages: -1 }];

/** Bombe au Sirop (syrup-bomb): the syrup slows its holder at the end of its turns, then dries up. */
export function createSyrupTickHandler(dependencies: WearDownDependencies): PhaseHandler {
  return (pokemonId, state) => {
    const events: BattleEvent[] = [];
    const pokemon = state.pokemon.get(pokemonId);
    const syrup = pokemon?.volatileStatuses.find(({ type }) => type === StatusType.SyrupCovered);
    if (pokemon !== undefined && syrup !== undefined) {
      events.push(...wearDown(pokemon, syrup.sourceId, SPEED_DROP, state, dependencies));
      syrup.remainingTurns--;
      if (syrup.remainingTurns <= 0) {
        pokemon.volatileStatuses = pokemon.volatileStatuses.filter((status) => status !== syrup);
        events.push({
          type: BattleEventType.StatusRemoved,
          targetId: pokemonId,
          status: StatusType.SyrupCovered,
        });
      }
    }
    return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
  };
}
