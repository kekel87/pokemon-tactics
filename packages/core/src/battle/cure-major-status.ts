import { BattleEventType } from "../enums/battle-event-type";
import type { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { isMajorStatus } from "./stat-modifier";

/** Rid a mon of its major status, or of `only` that one. No event when there was nothing to cure. */
export function cureMajorStatus(pokemon: PokemonInstance, only?: StatusType): BattleEvent[] {
  const isCured = (status: StatusType) =>
    only === undefined ? isMajorStatus(status) : status === only;
  const cured = pokemon.statusEffects.filter(({ type }) => isCured(type));
  if (cured.length === 0) {
    return [];
  }
  pokemon.statusEffects = pokemon.statusEffects.filter(({ type }) => !isCured(type));
  pokemon.toxicCounter = 0;
  return cured.map(({ type }) => ({
    type: BattleEventType.StatusRemoved,
    targetId: pokemon.id,
    status: type,
  }));
}
