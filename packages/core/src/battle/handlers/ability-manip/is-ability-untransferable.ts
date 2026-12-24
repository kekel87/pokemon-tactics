import type { AbilityHandlerRegistry } from "../../ability-handler-registry";

/** Abilities Échange and Âme Vagabonde can't move around: the unsuppressable ones, and a few more. */
export function isAbilityUntransferable(
  registry: AbilityHandlerRegistry | undefined,
  abilityId: string | undefined,
): boolean {
  const ability = abilityId === undefined ? undefined : registry?.get(abilityId);
  return ability?.unsuppressable === true || ability?.unswappable === true;
}
