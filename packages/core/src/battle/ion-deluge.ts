import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";

/** How far the Déluge Plasmique spreads around whoever struck with Plasma Punch; it follows them. */
export const ION_DELUGE_RADIUS = 3;

export function isShroudedInPlasma(pokemon: PokemonInstance): boolean {
  return (
    pokemon.currentHp > 0 &&
    pokemon.volatileStatuses.some(({ type }) => type === StatusType.IonDeluge)
  );
}

/** Déluge Plasmique: a Normal move cast in the zone, by friend or foe, turns Electric. */
export function withIonDelugeType(
  state: BattleState,
  pokemon: PokemonInstance,
  move: MoveDefinition,
): MoveDefinition {
  if (move.type !== PokemonType.Normal) {
    return move;
  }
  for (const source of state.pokemon.values()) {
    if (
      isShroudedInPlasma(source) &&
      // Same id: a forecast evaluates the caster from a tile it hasn't reached yet.
      (source.id === pokemon.id ||
        manhattanDistance(source.position, pokemon.position) <= ION_DELUGE_RADIUS)
    ) {
      return { ...move, type: PokemonType.Electric };
    }
  }
  return move;
}
