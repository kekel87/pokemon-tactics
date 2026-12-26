import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { BattleState } from "../../types/battle-state";
import { boostDrainedHp } from "../drained-hp";
import type { HeldItemHandlerRegistry } from "../held-item-handler-registry";
import { restoreHp } from "../restore-hp";
import type { PhaseHandler, PhaseResult } from "../turn-pipeline";

const AQUA_RING_FRACTION = 16;
const INGRAIN_FRACTION = 8;

/**
 * Heal-over-time end-turn tick (B2 healing): Aqua Ring heals 1/16 unconditionally. Ingrain heals
 * 1/8 while the mon stays put — any displacement (own movement, knockback, ice slide) since the
 * last tick UPROOTS it: the Ingrain volatile is removed and no heal occurs that turn.
 * Anti-Soin (heal-block) suspends both heals, the volatiles stay.
 * Runs after Leech Seed (200), before traps (300).
 */
export function createHotTickHandler(itemRegistry?: HeldItemHandlerRegistry): PhaseHandler {
  return (pokemonId, state) => hotTickHandler(pokemonId, state, itemRegistry);
}

function hotTickHandler(
  pokemonId: string,
  state: BattleState,
  itemRegistry?: HeldItemHandlerRegistry,
): PhaseResult {
  const events: BattleEvent[] = [];
  const pokemon = state.pokemon.get(pokemonId);
  if (!pokemon || pokemon.currentHp <= 0) {
    return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
  }

  const heal = (fraction: number) =>
    restoreHp(pokemon, boostDrainedHp(state, pokemon, itemRegistry, pokemon.maxHp / fraction));
  const hasAquaRing = pokemon.volatileStatuses.some((v) => v.type === StatusType.AquaRing);
  const ingrainIndex = pokemon.volatileStatuses.findIndex((v) => v.type === StatusType.Ingrain);

  if (hasAquaRing) {
    events.push(...heal(AQUA_RING_FRACTION));
  }

  if (ingrainIndex !== -1) {
    if (pokemon.movedThisTurn === true) {
      // Moved since the last tick → the roots are torn out (Racines ends).
      pokemon.volatileStatuses.splice(ingrainIndex, 1);
      events.push({
        type: BattleEventType.StatusRemoved,
        targetId: pokemon.id,
        status: StatusType.Ingrain,
      });
    } else {
      events.push(...heal(INGRAIN_FRACTION));
    }
  }

  // Consume the movement flag for the next window.
  pokemon.movedThisTurn = false;

  return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
}
