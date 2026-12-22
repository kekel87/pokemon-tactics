import type { AbilityHandlerRegistry } from "../../ability-handler-registry";

const WONDER_GUARD_ABILITY_ID = "wonder-guard";

/** Abilities Imitation and Échange can't move around: the unsuppressable ones, and Garde Mystik. */
export function isAbilityUntransferable(
  registry: AbilityHandlerRegistry | undefined,
  abilityId: string | undefined,
): boolean {
  return (
    abilityId !== undefined &&
    (abilityId === WONDER_GUARD_ABILITY_ID || registry?.get(abilityId)?.unsuppressable === true)
  );
}
