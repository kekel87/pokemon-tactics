import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Take HP off the user of a move and report it, K.O. included; nothing left to take from a user already down. Immunities are the caller's job. */
export function inflictRecoil(pokemon: PokemonInstance, amount: number): BattleEvent[] {
  if (pokemon.currentHp <= 0) {
    return [];
  }
  pokemon.currentHp = Math.max(0, pokemon.currentHp - amount);
  const events: BattleEvent[] = [
    {
      type: BattleEventType.DamageDealt,
      targetId: pokemon.id,
      amount,
      effectiveness: 1,
      recoil: true,
    },
  ];
  if (pokemon.currentHp <= 0) {
    events.push({ type: BattleEventType.PokemonKo, pokemonId: pokemon.id, countdownStart: 0 });
  }
  return events;
}
