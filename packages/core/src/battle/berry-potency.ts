import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";

/** Mûrissement (ripen): the eater gets twice the effect of a berry (heal, stat stages, damage, CT refund). */
export function berryPotency(eater: PokemonInstance): number {
  return effectiveAbilityId(eater) === "ripen" ? 2 : 1;
}
