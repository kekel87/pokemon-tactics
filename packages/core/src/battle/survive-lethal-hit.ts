import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { HeldItemId } from "../enums/held-item-id";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { resolveDefensiveAbility } from "./ability-suppression";
import type { EffectContext } from "./effect-handler-registry";
import { effectiveHeldItem } from "./effective-held-item";
import { consumeHeldItem } from "./held-item-transfer";

/**
 * For Tout ou Rien and Croc Fatal, which write HP themselves: what keeps `target` at 1 HP when `damage` would knock it
 * out, in the order of `handle-damage.ts` (Ténacité, Fermeté, Ceinture Force, Bandeau). Null when
 * nothing does.
 */
export function surviveLethalHit(
  { attacker, move, state, random, abilityRegistry, itemRegistry }: EffectContext,
  target: PokemonInstance,
  damage: number,
): BattleEvent[] | null {
  if (damage < target.currentHp) {
    return null;
  }
  if (target.activeDefense?.kind === DefensiveKind.Endure) {
    return [
      {
        type: BattleEventType.DefenseTriggered,
        defenderId: target.id,
        defenseKind: DefensiveKind.Endure,
        blocked: false,
      },
    ];
  }
  const isAtFullHp = target.currentHp === target.maxHp;
  if (
    isAtFullHp &&
    resolveDefensiveAbility(abilityRegistry, target, attacker, move)?.id === "sturdy"
  ) {
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: target.id,
        abilityId: "sturdy",
        targetIds: [target.id],
      },
    ];
  }
  const item = effectiveHeldItem(state, target, itemRegistry);
  if (isAtFullHp && item?.id === HeldItemId.FocusSash) {
    consumeHeldItem(target);
    return [
      {
        type: BattleEventType.HeldItemActivated,
        pokemonId: target.id,
        itemId: item.id,
        targetIds: [target.id],
      },
      { type: BattleEventType.HeldItemConsumed, pokemonId: target.id, itemId: item.id },
    ];
  }
  if (item?.survivesLethalHitChance !== undefined && random() < item.survivesLethalHitChance) {
    return [
      {
        type: BattleEventType.HeldItemActivated,
        pokemonId: target.id,
        itemId: item.id,
        targetIds: [target.id],
      },
    ];
  }
  return null;
}
