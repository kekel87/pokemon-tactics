import { BattleEventType } from "../../enums/battle-event-type";
import type { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { AbilityHandlerRegistry } from "../ability-handler-registry";
import { resolveBaseTypes } from "../effective-flying";
import { saltShare } from "../salt-share";
import type { PhaseHandler } from "../turn-pipeline";

/** Salaison (salt-cure): the salt gnaws at the end of each turn, by the types held at that moment. */
export function createSaltedTickHandler(
  pokemonTypesMap: Map<string, PokemonType[]>,
  abilityRegistry?: AbilityHandlerRegistry,
): PhaseHandler {
  return (pokemonId, state) => {
    const events: BattleEvent[] = [];
    const pokemon = state.pokemon.get(pokemonId);
    if (
      !pokemon?.volatileStatuses.some(({ type }) => type === StatusType.Salted) ||
      abilityRegistry?.getForPokemon(pokemon)?.blocksIndirectDamage === true
    ) {
      return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
    }

    const share = saltShare(resolveBaseTypes(pokemon, pokemonTypesMap));
    const amount = Math.max(1, Math.floor(pokemon.maxHp * share));
    pokemon.currentHp = Math.max(0, pokemon.currentHp - amount);
    events.push({ type: BattleEventType.SaltDamage, targetId: pokemonId, amount });

    const pokemonFainted = pokemon.currentHp <= 0;
    if (pokemonFainted) {
      events.push({ type: BattleEventType.PokemonKo, pokemonId, countdownStart: 0 });
    }
    return { events, skipAction: false, restrictActions: false, pokemonFainted };
  };
}
