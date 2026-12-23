import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { manhattanDistance } from "../utils/manhattan-distance";

interface Standing {
  pokemon: PokemonInstance;
  position: Position;
}

/** The foes of `attacker` right next to a tile, where `occupantOf` places them. */
export function foesBeside(
  state: BattleState,
  occupantOf: (tile: Position) => string | null,
  attacker: PokemonInstance,
  { x, y }: Position,
): Standing[] {
  return [
    { x, y: y - 1 },
    { x: x + 1, y },
    { x, y: y + 1 },
    { x: x - 1, y },
  ].flatMap((position) => {
    const pokemon = state.pokemon.get(occupantOf(position) ?? "");
    return pokemon !== undefined && isLivingFoe(attacker, pokemon) ? [{ pokemon, position }] : [];
  });
}

/**
 * Draco-Flèches (`splitsHits`): the second foe it flies to, right next to the one aimed at. Of
 * several, the closest to the user.
 */
export function splitPartner(
  state: BattleState,
  occupantOf: (tile: Position) => string | null,
  attacker: PokemonInstance,
  aim: Position,
): Standing | undefined {
  const aimed = state.pokemon.get(occupantOf(aim) ?? "");
  if (aimed === undefined || !isLivingFoe(attacker, aimed)) {
    return undefined;
  }
  return foesBeside(state, occupantOf, attacker, aim).sort(
    (one, other) =>
      manhattanDistance(one.position, attacker.position) -
      manhattanDistance(other.position, attacker.position),
  )[0];
}

function isLivingFoe(attacker: PokemonInstance, pokemon: PokemonInstance): boolean {
  return pokemon.playerId !== attacker.playerId && pokemon.currentHp > 0;
}
