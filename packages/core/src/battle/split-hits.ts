import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { manhattanDistance } from "../utils/manhattan-distance";

/**
 * Draco-Flèches (`splitsHits`): the second foe it flies to, right next to the one aimed at. Of
 * several, the closest to the user.
 */
export function splitPartner(
  state: BattleState,
  attacker: PokemonInstance,
  aim: Position,
): PokemonInstance | undefined {
  const foes = [...state.pokemon.values()].filter(
    (pokemon) => pokemon.playerId !== attacker.playerId && pokemon.currentHp > 0,
  );
  const distanceToAim = (foe: PokemonInstance) => manhattanDistance(foe.position, aim);
  if (!foes.some((foe) => distanceToAim(foe) === 0)) {
    return undefined;
  }
  const distanceToUser = (foe: PokemonInstance) =>
    manhattanDistance(foe.position, attacker.position);
  return foes
    .filter((foe) => distanceToAim(foe) === 1)
    .sort((one, other) => distanceToUser(one) - distanceToUser(other))[0];
}
