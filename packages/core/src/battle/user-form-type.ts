import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Taurogne (raging-bull): the move takes the type its user's form gives it, a copied form included. */
export function withUserFormType(move: MoveDefinition, user: PokemonInstance): MoveDefinition {
  const type = move.typeByUserForm?.[user.transformState?.definitionId ?? user.definitionId];
  return type === undefined ? move : { ...move, type };
}
