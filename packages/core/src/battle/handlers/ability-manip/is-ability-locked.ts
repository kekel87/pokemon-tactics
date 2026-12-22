import type { AbilityHandlerRegistry } from "../../ability-handler-registry";

const TRUANT_ABILITY_ID = "truant";

/** Abilities no move may overwrite: the official unsuppressable ones, and Absentéisme (truant). */
export function isAbilityLocked(
  registry: AbilityHandlerRegistry | undefined,
  abilityId: string | undefined,
): boolean {
  return (
    abilityId !== undefined &&
    (abilityId === TRUANT_ABILITY_ID || registry?.get(abilityId)?.unsuppressable === true)
  );
}
