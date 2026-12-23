import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";
import { moveHasSecondaryEffect } from "./secondary-effect";

/** Orbe Vie spares Garde Magik, and Sans Limite on the attacks it strengthens. */
export function paysLifeOrb(attacker: PokemonInstance, move: MoveDefinition): boolean {
  const ability = effectiveAbilityId(attacker);
  return ability !== "magic-guard" && !(ability === "sheer-force" && moveHasSecondaryEffect(move));
}
