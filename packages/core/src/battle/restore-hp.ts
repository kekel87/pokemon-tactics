import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { isHealBlocked } from "./heal-block-system";

/**
 * Passive healing (ability, held item, terrain, end of turn): gives back up to `amount` HP, at least 1.
 * No event when nothing is restored: full HP, Anti-Soin (heal-block), or a K.O.,
 * which healing never undoes. A healing MOVE goes through its
 * own handler, which tells the player why it failed. An Aventure trainer counts hits, not HP: it gets
 * none back (plan 255).
 */
export function restoreHp(pokemon: PokemonInstance, amount: number): BattleEvent[] {
  const missing = pokemon.maxHp - pokemon.currentHp;
  if (
    missing <= 0 ||
    pokemon.currentHp <= 0 ||
    pokemon.isTrainer === true ||
    isHealBlocked(pokemon)
  ) {
    return [];
  }
  const restored = Math.min(missing, Math.max(1, Math.floor(amount)));
  pokemon.currentHp += restored;
  return [{ type: BattleEventType.HpRestored, pokemonId: pokemon.id, amount: restored }];
}
