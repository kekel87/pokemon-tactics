import type { AbilityHandlerRegistry } from "../../ability-handler-registry";
import { isAbilityUntransferable } from "./is-ability-untransferable";

/** Météo, Don Floral, Imposteur, Calque: tied to their holder, or copying already. */
const COPY_ONLY_BANS: ReadonlySet<string> = new Set([
  "forecast",
  "flower-gift",
  "imposter",
  "trace",
]);

/** Abilities Imitation (role-play) can't take: the official list. */
export function isAbilityUncopyable(
  registry: AbilityHandlerRegistry | undefined,
  abilityId: string,
): boolean {
  return COPY_ONLY_BANS.has(abilityId) || isAbilityUntransferable(registry, abilityId);
}
