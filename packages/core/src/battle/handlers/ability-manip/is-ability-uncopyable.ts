import type { AbilityHandlerRegistry } from "../../ability-handler-registry";

/** Abilities Imitation, Décalquage, Receveur, Osmose and Calque can't take: the official list. */
export function isAbilityUncopyable(
  registry: AbilityHandlerRegistry | undefined,
  abilityId: string,
): boolean {
  return registry?.get(abilityId)?.uncopyable === true;
}
