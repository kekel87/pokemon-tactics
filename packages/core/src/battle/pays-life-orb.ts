import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";
import { moveHasSecondaryEffect } from "./secondary-effect";

/**
 * Sans Limite on an attack it strengthens: what waits for the end of the hit stays silent (Courroupace,
 * Homochromie, Pickpocket, Baie Éka, Bouton Fuite, Carton Rouge, Orbe Vie, Grelot Coque…).
 */
export function silencesAfterEffects(attacker: PokemonInstance, move: MoveDefinition): boolean {
  return effectiveAbilityId(attacker) === "sheer-force" && moveHasSecondaryEffect(move);
}

/** Orbe Vie spares Garde Magik, and Sans Limite on the attacks it strengthens. */
export function paysLifeOrb(attacker: PokemonInstance, move: MoveDefinition): boolean {
  return effectiveAbilityId(attacker) !== "magic-guard" && !silencesAfterEffects(attacker, move);
}
