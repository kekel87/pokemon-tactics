import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";
import { effectiveHeldItem } from "./effective-held-item";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";

/**
 * True if `target` shrugs off the fear Roche Royale, Croc Rasoir or Puanteur adds to a blow: Attention
 * never flinches, Écran Poudre and Cape Obscure take no added effect.
 */
export function shrugsOffAddedFlinch(
  state: BattleState,
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  abilityRegistry: AbilityHandlerRegistry | undefined,
  itemRegistry: HeldItemHandlerRegistry | undefined,
): boolean {
  const abilityId = resolveDefensiveAbility(abilityRegistry, target, attacker, move)?.id;
  return (
    abilityId === "inner-focus" ||
    abilityId === "shield-dust" ||
    effectiveHeldItem(state, target, itemRegistry)?.suppressesIncomingSecondary === true
  );
}
